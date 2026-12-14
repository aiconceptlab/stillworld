import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { Adventure, Asset, JobInput } from "../domain/schema.ts";
import type { Plan } from "../domain/compile.ts";
import { solve, check, type Proof } from "../domain/game.ts";
import { Problem, type Mapping, type Settings } from "./providers.ts";
export const digest = (data: Buffer) =>
  createHash("sha256").update(data).digest("hex");
export type Job = {
  id: string;
  input: JobInput;
  stage: string;
  status: string;
  created: number;
  heartbeat: number;
  revision: number;
  completedTasks: number;
  totalTasks: number;
  reservedCost: number;
  estimatedCost: number;
  error?: string;
  calls: {
    step: string;
    model: string;
    at: number;
    reserve: number;
    request?: string;
    done?: boolean;
    ms?: number;
  }[];
  pending?: number;
  config: Settings;
  plan?: Plan;
  critique?: { safe: boolean; consistent: boolean; reason: string };
  assets: Record<number, Asset>;
  ground: Record<number, Mapping>;
  draft?: Adventure;
  proof?: Proof;
  retries: Record<string, number>;
  redo?: number;
  cancelRequested?: boolean;
  uncertain?: boolean;
  repair?: boolean;
};
export class Store {
  db: DatabaseSync;
  constructor(public dir: string) {
    mkdirSync(join(dir, "assets"), { recursive: true });
    this.db = new DatabaseSync(join(dir, "studio.sqlite"));
    this.db.exec(
      "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, idem TEXT UNIQUE, body TEXT NOT NULL); CREATE TABLE IF NOT EXISTS editions(id TEXT PRIMARY KEY, manifest TEXT NOT NULL, proof TEXT NOT NULL); PRAGMA user_version=1;",
    );
  }
  get(id: string) {
    const row = this.db
      .prepare("select body from jobs where id=? or idem=?")
      .get(id, id);
    return row ? (JSON.parse(String(row.body)) as Job) : undefined;
  }
  list() {
    return this.db
      .prepare("select body from jobs order by rowid desc")
      .all()
      .map((row) => JSON.parse(String(row.body)) as Job);
  }
  save(j: Job) {
    j.heartbeat = Date.now();
    this.db
      .prepare(
        "insert into jobs values(?,?,?) on conflict(id) do update set body=excluded.body",
      )
      .run(j.id, j.input.idempotencyKey, JSON.stringify(j));
  }
  library() {
    return this.db
      .prepare("select manifest from editions order by rowid desc")
      .all()
      .map((row) => Adventure.parse(JSON.parse(String(row.manifest))));
  }
  publish(j: Job) {
    this.db.exec("begin immediate");
    try {
      this.db
        .prepare("insert into editions values(?,?,?)")
        .run(j.id, JSON.stringify(j.draft), JSON.stringify(j.proof));
      j.status = "published";
      this.save(j);
      this.db.exec("commit");
    } catch (e) {
      this.db.exec("rollback");
      throw e;
    }
  }
  bytes(asset: Asset) {
    return readFileSync(
      asset.uri.startsWith("./art/")
        ? join("public", asset.uri)
        : join(this.dir, "assets", asset.hash + ".webp"),
    );
  }
  async put(
    raw: Buffer,
    model: string,
    prompt: string,
    ref?: Asset,
  ): Promise<Asset> {
    const img = sharp(raw, { limitInputPixels: 14000000 });
    const metadata = await img.metadata();
    if (
      !["png", "jpeg", "webp"].includes(metadata.format) ||
      (metadata.pages && metadata.pages > 1)
    )
      throw new Problem("Expected a single PNG, JPEG or WebP.");
    const { data, info } = await img
      .webp({ quality: 91 })
      .toBuffer({ resolveWithObject: true });
    if (info.width < 900 || Math.abs(info.width / info.height - 16 / 9) > 0.055)
      throw new Problem(
        "Unexpected image dimensions. Regenerate in widescreen.",
      );
    const hash = digest(data),
      file = join(this.dir, "assets", hash + ".webp");
    if (!existsSync(file)) writeFileSync(file, data, { flag: "wx" });
    return Asset.parse({
      id: "img-" + hash.slice(0, 20),
      hash,
      uri: "/api/assets/" + hash + ".webp",
      model,
      prompt,
      width: info.width,
      height: info.height,
      references: ref ? [ref.id] : [],
    });
  }
  async validate(a: Adventure, review = true): Promise<Proof> {
    const errors = check(a, review);
    for (const asset of a.assets)
      try {
        const bytes = this.bytes(asset),
          m = await sharp(bytes).metadata();
        if (
          digest(bytes) !== asset.hash ||
          asset.id !== "img-" + asset.hash.slice(0, 20) ||
          m.width !== asset.width ||
          m.height !== asset.height
        )
          throw new Problem("Bad hash");
      } catch {
        errors.push({
          code: "ASSET",
          entityId: asset.id,
          message: "Image missing or altered.",
          suggestedRepair: "Restore exact image or regenerate and rebind.",
        });
      }
    const proof = solve(a);
    return errors.length
      ? {
          ...proof,
          ok: false,
          errors: [
            ...errors,
            ...proof.errors.filter(
              (x) => !errors.some((y) => y.entityId === x.entityId),
            ),
          ],
        }
      : proof;
  }
}
