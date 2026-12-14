import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { z } from "zod";
import { JobInput, Adventure, Rect, txt, Id } from "../domain/schema.ts";
import { Store, type Job } from "./store.ts";
import { createJob, Runner, remaining, enough } from "./worker.ts";
import { Problem, preflight } from "./providers.ts";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const port = z.coerce
  .number()
  .int()
  .min(1024)
  .max(65535)
  .parse(process.env.PORT || 3217);
const store = new Store(resolve(process.env.STILLWORLD_DATA || ".data")),
  runner = new Runner(store);
const version = z.object({ expectedVersion: z.number().int().nonnegative() });
const patch = version
  .extend({
    title: txt.max(70),
    premise: txt.max(260),
    opening: txt,
    ending: txt,
    hotspots: z
      .array(
        z.object({
          id: Id,
          label: txt.max(60),
          rect: Rect,
          confirmed: z.boolean(),
        }),
      )
      .max(25),
    events: z
      .array(
        z.object({
          id: Id,
          successText: txt,
          failureText: txt,
          caption: txt.max(70),
        }),
      )
      .max(75),
  })
  .strict();
const mime: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript",
  css: "text/css",
  woff: "font/woff",
  woff2: "font/woff2",
  webp: "image/webp",
};
function publicJob(j: Job) {
  return {
    id: j.id,
    jobId: j.id,
    adventureId: j.id,
    title: j.draft?.title ?? j.plan?.title ?? j.input.genre,
    genre: j.input.genre,
    mode: j.input.mode,
    difficulty: j.input.difficulty,
    stage: j.stage,
    status: j.status,
    completedTasks: j.completedTasks,
    totalTasks: j.totalTasks,
    reservedCost: j.reservedCost,
    estimatedCost: j.estimatedCost,
    budget: j.input.budgetUsd,
    error: j.error,
    revision: j.revision,
    proof: j.proof,
    cancelRequested: j.cancelRequested,
    uncertain: j.uncertain,
    outstanding: remaining(j),
    canResume:
      !j.uncertain &&
      enough(j) &&
      (j.retries[j.stage] ?? 0) < 2 &&
      j.stage !== "Compiling",
    redo:
      j.status === "awaiting_review" ||
      (j.status === "failed" && j.stage === "Compiling"),
    calls: j.calls,
  };
}
async function json(req: IncomingMessage) {
  let total = 0;
  const chunks: Buffer[] = [];
  for await (const b of req) {
    total += b.length;
    if (total > 100000) throw new Problem("Body too large.");
    chunks.push(b);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}
const writes: number[] = [];
async function handle(req: IncomingMessage, res: ServerResponse) {
  const send = (status: number, body: unknown) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  };
  const method = req.method,
    host = req.headers.host;
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  );
  if (!["127.0.0.1:" + port, "localhost:" + port].includes(host || ""))
    return send(403, { error: "Local browser only." });
  const path = new URL(req.url!, "http://" + host).pathname;
  if (
    method === "GET" &&
    (path === "/" ||
      /^\/(?:assets|art)\/[a-zA-Z0-9._-]+\.(?:webp|css|js|woff2?)$/.test(
        path,
      ) ||
      /^\/api\/assets\/[a-f0-9]{64}\.webp$/.test(path))
  ) {
    const file = path.startsWith("/api/")
      ? join(store.dir, path.slice(5))
      : join("dist", path === "/" ? "index.html" : path);
    if (!existsSync(file)) return send(404, { error: "Asset unavailable." });
    res.setHeader("Content-Type", mime[file.split(".").at(-1)!]);
    res.end(readFileSync(file));
    return;
  }
  if (
    req.headers["x-stillworld"] !== "studio" ||
    (req.headers.origin && req.headers.origin !== "http://" + host) ||
    req.headers["sec-fetch-site"] === "cross-site"
  )
    return send(403, { error: "Open the local studio to continue." });
  if (method !== "GET") {
    if (!req.headers["content-type"]?.startsWith("application/json"))
      return send(415, { error: "JSON expected." });
    while (writes.length && Date.now() - writes[0] > 60000) writes.shift();
    if (writes.length >= 45)
      return send(429, { error: "Too many changes. Wait one minute." });
    writes.push(Date.now());
  }
  if (path === "/api/library" && method === "GET")
    return send(200, store.library());
  if (path === "/api/studio" && method === "GET")
    return send(200, { ...runner.cfg, jobs: store.list().map(publicJob) });
  if (path === "/api/check-connections" && method === "POST")
    return send(200, await preflight(runner.cfg));
  const data = method === "GET" ? {} : await json(req);
  if (method === "POST" && path === "/api/adventures") {
    const input = JobInput.parse(data),
      prior = store.get(input.idempotencyKey);
    if (prior) {
      if (JSON.stringify(prior.input) !== JSON.stringify(input))
        return send(409, {
          error:
            "This job key belongs to another request. Reload to create a different job.",
        });
      return send(202, publicJob(prior));
    }
    if (input.mode === "live" && runner.active.size)
      return send(409, { error: "Finish the current job first." });
    const job = createJob(input, runner.cfg);
    if (input.mode === "live") {
      const checks = await preflight(runner.cfg);
      if (!checks.ok)
        throw new Problem(
          checks.checks
            .filter((r) => !r.ok)
            .map((r) => r.message)
            .join(" ") + " Generation did not start.",
        );
      const duplicate = store.get(input.idempotencyKey);
      if (duplicate) return send(202, publicJob(duplicate));
      if (runner.active.size)
        return send(409, { error: "Finish the current job first." });
    }
    store.save(job);
    void runner.run(job);
    return send(202, publicJob(job));
  }
  const [, prefix, kind, id, op] = path.split("/");
  const j =
    prefix === "api" && id && Id.safeParse(id).success
      ? store.get(id)
      : undefined;
  if (!j) return send(404, { error: "Unknown adventure." });
  if (kind === "jobs") {
    if (method === "GET") return send(200, publicJob(j));
    if (method === "POST" && op === "cancel") {
      await runner.cancel(j.id);
      return send(200, publicJob(store.get(j.id)!));
    }
    if (
      method === "POST" &&
      op === "resume" &&
      j.status === "failed" &&
      !j.uncertain &&
      !runner.active.size
    ) {
      const n = j.retries[j.stage] ?? 0;
      if (!enough(j))
        throw new Problem(
          "Insufficient remaining budget. No new call was made.",
        );
      if (
        j.input.mode === "live" &&
        !version.extend({ confirm: z.literal(true) }).safeParse(data).success
      )
        throw new Problem("Confirm this retry before continuing.");
      if (n >= 2) throw new Problem("Retry limit reached.");
      j.retries[j.stage] = n + 1;
      void runner.run(j);
      return send(202, publicJob(j));
    }
  }
  if (
    method === "GET" &&
    kind === "adventures" &&
    j.draft &&
    ["published", "awaiting_review"].includes(j.status)
  )
    return send(200, j.draft);
  if (kind !== "drafts" || method === "GET")
    return send(404, { error: "Unknown route." });
  const current = () => store.get(id)!;
  const conflict = () =>
    send(409, { error: "This draft changed. Reopen it from the studio." });
  if (version.parse(data).expectedVersion !== j.revision) return conflict();
  if (
    method === "POST" &&
    op === "regenerate" &&
    j.input.mode === "live" &&
    !runner.active.size &&
    publicJob(j).redo &&
    !j.uncertain
  ) {
    const { scene } = version
      .extend({
        scene: z.number().int().min(0).max(2),
        confirm: z.literal(true),
      })
      .parse(data);
    if (
      j.reservedCost + runner.cfg.image + runner.cfg.gemini >
      j.input.budgetUsd + 1e-8
    )
      throw new Problem("Insufficient remaining budget.");
    if ((j.retries["redo" + scene] ?? 0) >= 2)
      throw new Problem("Regeneration limit reached.");
    j.retries["redo" + scene] = (j.retries["redo" + scene] ?? 0) + 1;
    j.redo = scene;
    delete j.assets[scene];
    delete j.ground[scene];
    delete j.proof;
    j.revision++;
    void runner.run(j);
    return send(202, publicJob(j));
  }
  if (j.status !== "awaiting_review" || !j.draft) return conflict();
  const a = j.draft;
  if (method === "PATCH" && !op) {
    const p = patch.parse(data);
    a.title = p.title;
    a.premise = p.premise;
    a.opening = p.opening;
    a.endings[0].text = p.ending;
    for (const h of a.hotspots) {
      const u = p.hotspots.find((x) => x.id === h.id);
      if (!u) throw new Problem("Incomplete object list.");
      h.region.rect = u.rect;
      h.label = h.accessibleLabel = u.label;
      h.confirmed = u.confirmed;
    }
    for (const e of a.events) {
      const u = p.events.find((x) => x.id === e.id);
      if (!u) throw new Problem("Incomplete action list.");
      const changed = e.successText !== u.successText;
      Object.assign(e, u);
      const c = a.clues.find((c) => c.id === "note-" + e.trigger.hotspotId);
      if (c && e.trigger.verb === "inspect") {
        c.title = a.hotspots.find((h) => h.id === e.trigger.hotspotId)!.label;
        if (changed) c.text = e.successText;
      }
    }
    j.draft = Adventure.parse(a);
    j.revision++;
    delete j.proof;
    store.save(j);
    return send(200, publicJob(j));
  }
  if (method === "POST" && (op === "validate" || op === "publish")) {
    if (op === "publish") {
      version.extend({ approve: z.literal(true) }).parse(data);
      if (!j.proof?.ok) throw new Problem("Validate this revision first.");
    }
    j.proof = await store.validate(a);
    const latest = current();
    if (latest.revision !== j.revision || latest.status !== j.status)
      return conflict();
    if (op === "publish" && j.proof.ok) store.publish(j);
    else store.save(j);
    return send(200, publicJob(j));
  }
  return send(404, { error: "Unsupported command." });
}
if (!existsSync("dist/index.html")) throw Error("Run npm run build first.");
createServer((req, res) => {
  handle(req, res).catch((e) => {
    const error =
      e instanceof Problem
        ? e.message
        : e instanceof z.ZodError
          ? "Invalid field: " +
            e.issues[0].path.join(".") +
            " — " +
            e.issues[0].message
          : e instanceof SyntaxError
            ? "Invalid JSON."
            : "Studio error. Check disk and configuration.";
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error }));
  });
}).listen(port, "127.0.0.1", () => {
  console.log("Stillworld: http://127.0.0.1:" + port);
  runner.recover();
});
