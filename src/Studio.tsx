import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Feather,
  Play,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { z } from "zod";
import { Adventure, Rect, type Genre } from "../domain/schema";
import { genres } from "../fixtures";
import { Player } from "./Player";
import { api, art, GenreTag, Modal } from "./common";
import "./studio.css";
const job = z.object({
  id: z.string(),
  title: z.string(),
  mode: z.string(),
  genre: z.enum(["fantasy", "horror", "comedy"]),
  outstanding: z.number(),
  canResume: z.boolean(),
  calls: z.array(
    z.object({
      step: z.string(),
      model: z.string(),
      ms: z.number().optional(),
      reserve: z.number(),
      done: z.boolean().optional(),
    }),
  ),
  status: z.string(),
  stage: z.string(),
  completedTasks: z.number(),
  totalTasks: z.number(),
  reservedCost: z.number(),
  estimatedCost: z.number(),
  budget: z.number(),
  error: z.string().optional(),
  revision: z.number(),
  uncertain: z.boolean().optional(),
  redo: z.boolean(),
  cancelRequested: z.boolean().optional(),
  difficulty: z.string(),
  proof: z
    .object({
      ok: z.boolean(),
      states: z.number(),
      trace: z.array(z.object({ eventId: z.string() })),
      errors: z.array(z.object({ entityId: z.string(), message: z.string() })),
    })
    .optional(),
});
type Job = z.infer<typeof job>;
const config = z.object({
  configured: z.boolean(),
  estimate: z.number().nullable(),
  model: z.string(),
  image: z.number(),
  gemini: z.number(),
  jobs: z.array(job),
});
type Config = z.infer<typeof config>;
type Props = {
  fallback: (g: Genre) => void;
  guard: (v: boolean) => void;
  leave: () => void;
  refresh: () => Promise<void>;
  enter: (a: Adventure, relaxed: boolean) => void;
  relaxed: boolean;
  initial?: Genre;
};
const cost = (n: number) => "$" + n.toFixed(4).replace(/0{1,2}$/, "");
const active = (j: Job) => ["queued", "running"].includes(j.status);
export default function Studio({
  fallback,
  guard,
  leave,
  refresh,
  enter,
  relaxed,
  initial,
}: Props) {
  const [cfg, configure] = useState<Config>(),
    [selected, pick] = useState(""),
    [g, genre] = useState<Genre>(initial || "fantasy"),
    [live, mode] = useState(!!initial),
    [premise, setPrompt] = useState(""),
    [spent, budget] = useState(1.5),
    [allow, consent] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [a, set] = useState<Adventure>(),
    [preview, show] = useState(false),
    [dirty, change] = useState(false),
    [nonce, renew] = useState(() => crypto.randomUUID());
  useEffect(() => {
    guard(dirty);
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      guard(false);
    };
  }, [dirty, guard]);
  const [checks, checked] = useState<{ ok: boolean; message: string }[]>([]);
  const current = cfg?.jobs.find((j) => j.id === selected);
  async function reload() {
    const result = config.parse(await api("studio"));
    configure(result);
    return result;
  }
  useEffect(() => {
    reload().catch(() => fail("Studio requires the local Stillworld server."));
  }, []);
  useEffect(() => {
    if (!cfg?.jobs.some(active)) return;
    const t = setInterval(
      () =>
        reload().catch(() =>
          fail("Lost connection to the studio. Reopen to resume."),
        ),
      2100,
    );
    return () => clearInterval(t);
  }, [cfg]);
  async function perform(task: () => Promise<void>) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      await task();
    } catch (e: any) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  function select(id: string) {
    set(undefined);
    change(false);
    pick(id);
    fail("");
    reload().catch(() => fail("Could not reload."));
  }
  useEffect(() => {
    let stale = false;
    if (
      current &&
      ["awaiting_review", "published"].includes(current.status) &&
      !a
    )
      api("adventures/" + current.id)
        .then((r) => {
          if (!stale) set(Adventure.parse(r));
        })
        .catch((e) => {
          if (!stale) fail(e.message);
        });
    return () => {
      stale = true;
    };
  }, [current?.status, selected]);
  async function create() {
    const input = {
      genre: g,
      premise: live ? premise : "",
      mode: live ? "live" : "sample",
      difficulty: relaxed ? "relaxed" : "standard",
      budgetUsd: live ? spent : 0,
      confirm: true,
      idempotencyKey: nonce,
    };
    const j = job.parse(await api("adventures", input));
    renew(crypto.randomUUID());
    pick(j.id);
    consent(false);
    await reload();
  }
  async function command(op: string, body: object = {}) {
    if (!current) return;
    const path = op === "cancel" || op === "resume" ? "jobs/" : "drafts/";
    const r = job.parse(
      await api(
        path + selected + (op ? "/" + op : ""),
        { expectedVersion: current.revision, ...body },
        op ? "POST" : "PATCH",
      ),
    );
    if (op === "regenerate" || op === "resume") set(undefined);
    const updated = await reload();
    if (op === "") {
      set(Adventure.parse(await api("adventures/" + selected)));
      change(false);
    }
    if (r.status === "published") await refresh();
    if (!updated.jobs.some((x) => x.id === selected)) pick("");
  }
  function exit() {
    if (!dirty || window.confirm("Discard your unsaved edits?")) {
      if (selected) select("");
      else leave();
    }
  }
  if (preview && a)
    return (
      <Player
        a={a}
        preview
        relaxed={current?.difficulty === "relaxed"}
        leave={() => show(false)}
      />
    );
  return (
    <main className="studio">
      <div className="row">
        <button className="plain" onClick={exit}>
          <ArrowLeft />
          {selected ? "All drafts" : "Library"}
        </button>
        <span className="eyebrow">Private studio · This device</span>
      </div>
      {error && <p role="alert">{error}</p>}
      {!current ? (
        <div className="editorGrid">
          <section className="pane">
            <span className="eyebrow">
              <Feather /> Story workshop
            </span>
            <h2>{live ? "A world from scratch" : "Create a draft"}</h2>
            <div className="line">
              <button
                className={!live ? "lit" : ""}
                onClick={() => mode(false)}
              >
                Prepared copy
              </button>
              <button className={live ? "lit" : ""} onClick={() => mode(true)}>
                Generate with AI
              </button>
            </div>
            <div className="genres">
              {genres.map((x) => (
                <button
                  key={x}
                  className={g === x ? "lit" : ""}
                  onClick={() => {
                    genre(x);
                    consent(false);
                  }}
                >
                  <GenreTag genre={x} />
                </button>
              ))}
            </div>
            {live ? (
              <>
                <Field
                  label="Optional premise"
                  value={premise}
                  onChange={(s) => {
                    setPrompt(s);
                    consent(false);
                  }}
                  max={360}
                />
                <p>
                  Gemini creates the story and checks the images. fal.ai
                  illustrates three rooms. Allow several minutes. Aim for a
                  10–20 minute adventure. You’ll review each object before play.
                </p>
                <button
                  disabled={busy}
                  onClick={() =>
                    perform(async () => {
                      checked([]);
                      checked((await api("check-connections", {})).checks);
                    })
                  }
                >
                  Check connections · No generation
                </button>
                <div aria-live="polite">
                  {checks.map((c) => (
                    <p className={c.ok ? "" : "alert"} key={c.message}>
                      {c.message}
                    </p>
                  ))}
                </div>
                {!cfg?.configured ? (
                  <p className="alert">
                    Live generation is off. Add Gemini and fal.ai keys and
                    conservative call prices to .env.local, then restart. New
                    Game is available from the library for free.
                  </p>
                ) : (
                  <>
                    <p>
                      Planned reservation {cost(cfg.estimate!)} for 5 Gemini
                      calls and 3 images. Retries and repairs also count toward
                      your cap. Provider charges can differ.
                    </p>
                    <p>
                      Use your own keys. Keep personal details out of the story.
                      Drafts and images stay on this computer until you delete
                      them. The providers apply their own retention policies.
                    </p>
                    <label>
                      Maximum reserved spend in USD
                      <input
                        type="number"
                        step=".01"
                        min={cfg.estimate!}
                        max="1.50"
                        value={spent}
                        onChange={(e) => {
                          budget(+e.target.value);
                          consent(false);
                        }}
                      />
                    </label>
                    <label className="consent">
                      <input
                        type="checkbox"
                        checked={allow}
                        onChange={(e) => consent(e.target.checked)}
                      />
                      I approve sending the premise and artwork to the providers
                      and reserving up to {cost(spent)} for this job.
                    </label>
                  </>
                )}
              </>
            ) : (
              <p>
                Make an editable copy of a prepared story. Review its original
                illustrations and puzzles without calling any external services.
              </p>
            )}
            <button
              className="gold"
              disabled={
                !cfg ||
                busy ||
                (live &&
                  (!cfg.configured ||
                    checks.some((c) => !c.ok) ||
                    !allow ||
                    spent > 1.5 ||
                    spent < (cfg.estimate ?? 0)))
              }
              onClick={() => perform(create)}
            >
              <Plus />
              {live ? "Generate adventure" : "Create local draft · $0"}
            </button>
          </section>
          <section className="pane">
            <h3>Your projects</h3>
            {!cfg?.jobs.length && (
              <p>
                Drafts and published copies will appear here. Your progress in
                the library stays separate.
              </p>
            )}
            {cfg?.jobs.map((j) => (
              <button key={j.id} className="entry" onClick={() => select(j.id)}>
                <span>
                  {j.title}
                  <small>
                    {j.mode === "live" ? "AI" : "Local copy"} ·{" "}
                    {j.status.replaceAll("_", " ")}
                  </small>
                </span>
                <ArrowRight />
              </button>
            ))}
          </section>
        </div>
      ) : (
        <>
          <div className="row jobhead">
            <div>
              <span className="eyebrow">
                {current.status.replaceAll("_", " ")} ·{" "}
                {current.mode === "sample"
                  ? "Prepared copy"
                  : "Live generation"}
              </span>
              <h2>{current.title}</h2>
            </div>
            <div className="line">
              {current.status === "published" && a && (
                <button
                  className="gold"
                  onClick={() => enter(a, current.difficulty === "relaxed")}
                >
                  Open in library <Play />
                </button>
              )}
              {active(current) && (
                <button
                  disabled={busy || current.cancelRequested}
                  onClick={() => perform(() => command("cancel"))}
                >
                  Cancel job
                </button>
              )}
            </div>
          </div>
          {current.status !== "published" && (
            <div className="job">
              <span>
                {current.stage} · {current.completedTasks}/{current.totalTasks}{" "}
                tasks
              </span>
              <progress
                max={current.totalTasks}
                value={current.completedTasks}
              />
              <span>
                Reserved {cost(current.reservedCost)} of {cost(current.budget)}
              </span>
            </div>
          )}
          {current.calls.length > 0 && (
            <details>
              <summary>
                Generation activity · {current.calls.length} requests
              </summary>
              {current.calls.map((c, i) => (
                <div key={i} className="edge">
                  {c.step} · {c.model}
                  <small>
                    {c.ms !== undefined
                      ? (c.ms / 1000).toFixed(1) + "s"
                      : "Pending"}{" "}
                    · {cost(c.reserve)} reserved ·{" "}
                    {c.done ? "Response received" : "Unconfirmed"}
                  </small>
                </div>
              ))}
            </details>
          )}
          {current.error && <p role="alert">{current.error}</p>}
          {["failed", "cancelled"].includes(current.status) && (
            <>
              <p>
                This job stays in the studio. You can start a separate game with
                the included artwork for free.
              </p>
              <button onClick={() => fallback(current.genre)}>
                New Game · Free
              </button>
            </>
          )}
          {current.status === "failed" && !current.uncertain && (
            <div className="line">
              {current.canResume ? (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      current.mode === "sample" ||
                      confirm(
                        "Resume from the last saved stage? Remaining reservations start at " +
                          cost(current.outstanding) +
                          ". This keeps the original spending cap.",
                      )
                    )
                      perform(() => command("resume", { confirm: true }));
                  }}
                >
                  Resume failed stage
                </button>
              ) : (
                <p>
                  {current.reservedCost + current.outstanding >
                  current.budget + 1e-8
                    ? "The remaining work exceeds the approved cap. Further spending is blocked."
                    : "This stage needs a new scene or a different premise."}
                </p>
              )}
              {current.redo &&
                [0, 1, 2].map((n) => (
                  <button
                    key={n}
                    disabled={
                      busy ||
                      current.reservedCost +
                        (cfg?.image || 0) +
                        (cfg?.gemini || 0) >
                        current.budget + 1e-8
                    }
                    onClick={() => {
                      if (
                        confirm(
                          "Reserve a new image and grounding call within the approved cap?",
                        )
                      )
                        perform(() =>
                          command("regenerate", { scene: n, confirm: true }),
                        );
                    }}
                  >
                    Retry scene {n + 1}
                  </button>
                ))}
            </div>
          )}
          {a && current.status === "awaiting_review" && (
            <Editor
              a={a}
              update={(n) => {
                set(n);
                change(true);
              }}
              dirty={dirty}
              busy={busy}
              job={current}
              cmd={(op, b) => perform(() => command(op, b))}
              preview={() => show(true)}
            />
          )}
          {a && current.status === "published" && (
            <p>
              This version is locked and available in your local library. No
              data has been published to the internet.
            </p>
          )}
        </>
      )}
    </main>
  );
}
function Field({
  label,
  value,
  onChange,
  max = 900,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  max?: number;
}) {
  return (
    <label>
      {label}
      <textarea
        rows={value.length > 85 ? 4 : 2}
        value={value}
        maxLength={max}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
function Editor({
  a,
  update,
  job: j,
  dirty,
  busy,
  cmd,
  preview,
}: {
  a: Adventure;
  update: (n: Adventure) => void;
  job: Job;
  dirty: boolean;
  busy: boolean;
  cmd: (op: string, b?: object) => void;
  preview: () => void;
}) {
  const [i, scene] = useState(0),
    [key, focus] = useState(a.hotspots[0].id),
    [approve, agree] = useState(false),
    [drawing, draw] = useState(false),
    [warning, warn] = useState("");
  const board = useRef<HTMLDivElement>(null),
    anchor = useRef<number[]>([]);
  const h = a.hotspots.find((x) => x.id === key)!,
    spots = a.hotspots.filter((x) => x.sceneId === a.scenes[i].id);
  function edit(cb: (n: Adventure) => void) {
    const n = structuredClone(a);
    cb(n);
    update(n);
    agree(false);
    warn("");
  }
  function hot(p: Partial<typeof h>) {
    edit((n) =>
      Object.assign(
        n.hotspots.find((x) => x.id === key)!,
        p,
      ),
    );
  }
  function point(e: React.PointerEvent) {
    const r = board.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(
      (x) => Math.max(0, Math.min(1, +x.toFixed(4))),
    );
  }
  function move(e: React.PointerEvent) {
    if (!drawing || !anchor.current.length) return;
    const [x, y] = anchor.current,
      [r, b] = point(e);
    const rect = Rect.safeParse([
      Math.min(x, r),
      Math.min(y, b),
      Math.max(x, r),
      Math.max(y, b),
    ]);
    if (rect.success) hot({ region: { rect: rect.data }, confirmed: false });
  }
  const events = a.events.filter((e) => e.trigger.hotspotId === key);
  function save() {
    const parsed = Adventure.safeParse(a);
    if (!parsed.success) {
      warn("Please complete every field.");
      return;
    }
    cmd("", {
      title: a.title,
      premise: a.premise,
      opening: a.opening,
      ending: a.endings[0].text,
      hotspots: a.hotspots.map(({ id, label, region, confirmed }) => ({
        id,
        label,
        rect: region.rect,
        confirmed,
      })),
      events: a.events.map(({ id, caption, successText, failureText }) => ({
        id,
        caption,
        successText,
        failureText,
      })),
    });
  }
  return (
    <>
      <div className="line actions">
        <button disabled={busy || !dirty} onClick={save}>
          <Save />
          Save changes
        </button>
        <button disabled={busy || dirty} onClick={preview}>
          <Play />
          Preview
        </button>
        <button disabled={busy || dirty} onClick={() => cmd("validate")}>
          <ShieldCheck />
          Validate
        </button>
        <span>
          {dirty ? "Unsaved edits" : "Revision " + j.revision} ·{" "}
          {a.hotspots.filter((h) => h.confirmed).length}/{a.hotspots.length}{" "}
          objects reviewed
        </span>
      </div>
      {warning && <p role="alert">{warning}</p>}
      <div className="editorGrid details">
        <section>
          <div className="line roomtabs">
            {a.scenes.map((room, k) => (
              <button
                key={room.id}
                className={i === k ? "lit" : ""}
                onClick={() => {
                  scene(k);
                  focus(room.hotspotIds[0]);
                  draw(false);
                }}
              >
                {room.title}
              </button>
            ))}
          </div>
          <div
            className={"frame board " + (drawing ? "drawing" : "")}
            ref={board}
            onPointerDown={(e) => {
              if (drawing) {
                anchor.current = point(e);
                e.currentTarget.setPointerCapture(e.pointerId);
              }
            }}
            onPointerMove={move}
            onPointerUp={(e) => {
              move(e);
              anchor.current = [];
              draw(false);
            }}
            onPointerCancel={() => {
              anchor.current = [];
              draw(false);
            }}
          >
            <img src={art(a, i)} alt={a.scenes[i].title} draggable={false} />
            {spots.map((s, k) => {
              const [l, t, r, b] = s.region.rect;
              return (
                <button
                  key={s.id}
                  aria-label={s.label}
                  className={"box " + (key === s.id ? "on" : "")}
                  style={{
                    left: l * 100 + "%",
                    top: t * 100 + "%",
                    width: (r - l) * 100 + "%",
                    height: (b - t) * 100 + "%",
                  }}
                  onClick={() => focus(s.id)}
                >
                  <b>{k + 1}</b>
                </button>
              );
            })}
          </div>
          <div className="line roomtabs">
            {spots.map((s, k) => (
              <button
                key={s.id}
                className={key === s.id ? "lit" : ""}
                onClick={() => focus(s.id)}
              >
                {k + 1}. {s.label}
                {s.confirmed && <Check />}
              </button>
            ))}
          </div>
          <details>
            <summary>Story and ending</summary>
            {(["title", "premise", "opening"] as const).map((field) => (
              <Field
                key={field}
                label={field}
                value={a[field]}
                max={field === "title" ? 70 : field === "premise" ? 260 : 900}
                onChange={(s) => edit((n) => (n[field] = s))}
              />
            ))}
            <Field
              label="Ending"
              value={a.endings[0].text}
              onChange={(s) => edit((n) => (n.endings[0].text = s))}
            />
          </details>
          <details>
            <summary>Event graph and world rules</summary>
            <p>{a.bible.rules}</p>
            {a.events.map((e) => (
              <section key={e.id} className="edge">
                <b>
                  {e.trigger.hotspotId} / {e.caption}
                </b>
                <small>
                  {[e.trigger.itemId, ...e.conditions.map((c) => c.id)]
                    .filter(Boolean)
                    .join(" + ") || "Any time"}{" "}
                  →{" "}
                  {e.effects.map((f) => f.op + " " + f.id).join(", ") ||
                    "Description"}
                </small>
              </section>
            ))}
          </details>
          {j.mode === "live" && (
            <button
              disabled={dirty || busy}
              onClick={() => {
                if (
                  confirm(
                    "Replace this room and its object boxes? This reserves another image and image analysis within the cap.",
                  )
                )
                  cmd("regenerate", { scene: i, confirm: true });
              }}
            >
              <RefreshCw />
              Regenerate this room
            </button>
          )}
        </section>
        <section className="pane">
          <span className="eyebrow">
            Object review ·{" "}
            {j.mode === "sample"
              ? "Prepared"
              : Math.round(h.confidence * 100) + "% confidence"}
          </span>
          <h3>{h.label}</h3>
          <button onClick={() => draw(!drawing)}>
            {drawing ? "Drag a new box on the picture" : "Redraw bounds"}
          </button>
          <label className="consent">
            <input
              type="checkbox"
              checked={h.confirmed}
              onChange={(e) => hot({ confirmed: e.target.checked })}
            />
            Visible and accurately outlined
          </label>
          <Field
            label="Object name"
            value={h.label}
            max={60}
            onChange={(s) =>
              hot({ label: s, accessibleLabel: s, confirmed: false })
            }
          />
          {events.map((e) => (
            <details key={e.id} open={events.length === 1 || undefined}>
              <summary>
                {e.trigger.verb} · {e.caption}
              </summary>
              {(["caption", "successText", "failureText"] as const).map(
                (field) => (
                  <Field
                    key={field}
                    label={
                      {
                        caption: "Action label",
                        successText: "On success",
                        failureText: "If blocked",
                      }[field]
                    }
                    value={e[field]}
                    max={field === "caption" ? 70 : 900}
                    onChange={(s) =>
                      edit(
                        (n) =>
                          (n.events.find((x) => x.id === e.id)![field] = s),
                      )
                    }
                  />
                ),
              )}
            </details>
          ))}
        </section>
      </div>
      {j.proof && !dirty && (
        <section className="pane report">
          <h3>{j.proof.ok ? "Ready for final review" : "Review needed"}</h3>
          <p>
            {j.proof.states} states examined · {j.proof.trace.length} steps in
            the shortest solution
          </p>
          {j.proof.errors.map((e, k) => (
            <div key={k}>
              {e.entityId} · {e.message}
            </div>
          ))}
          <details>
            <summary>Winning route</summary>
            {j.proof.trace.map((t, k) => {
              const e = a.events.find((e) => e.id === t.eventId)!;
              return (
                <div key={k}>
                  {k + 1}.{" "}
                  {a.hotspots.find((h) => h.id === e.trigger.hotspotId)?.label}{" "}
                  · {e.caption}
                </div>
              );
            })}
          </details>
          {j.proof.ok && (
            <>
              <label className="consent">
                <input
                  type="checkbox"
                  checked={approve}
                  onChange={(e) => agree(e.target.checked)}
                />
                I reviewed the story, clues and every hotspot. This version will
                be locked.
              </label>
              <button
                disabled={!approve || busy}
                className="gold"
                onClick={() => cmd("publish", { approve: true })}
              >
                Publish to local library
              </button>
            </>
          )}
        </section>
      )}
    </>
  );
}
