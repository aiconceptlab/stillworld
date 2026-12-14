import { z } from "zod";
export const Genre = z.enum(["fantasy", "horror", "comedy"]);
export type Genre = z.infer<typeof Genre>;
export const Difficulty = z.enum(["relaxed", "standard"]);
export const Id = z
  .string()
  .regex(/^[a-z][a-z0-9_-]{0,80}$/)
  .refine((v) => !["constructor", "prototype"].includes(v));
export const txt = z.string().trim().min(1).max(900);
const names = z.array(Id).max(100);
const unit = z.number().min(0).max(1);
export const Rect = z
  .tuple([unit, unit, unit, unit])
  .refine(([x, y, r, b]) => x < r && y < b, "Inverted or empty bounds");
export type Rect = z.infer<typeof Rect>;
export const Asset = z.object({
  id: Id,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  hash: z.string().regex(/^[0-9a-f]{64}$/),
  uri: z.string().regex(/^(?:\.\/art\/|\/api\/assets\/)[a-z0-9-]+\.webp$/),
  model: txt,
  prompt: z.string().max(8000),
  references: names,
});
export type Asset = z.infer<typeof Asset>;
export const condition = z.object({
  op: z.enum([
    "hasItem",
    "notHasItem",
    "flagEquals",
    "clueDiscovered",
    "objectiveCompleted",
    "currentScene",
    "eventFired",
  ]),
  id: Id,
  value: z.boolean().optional(),
});
export const effect = z.object({
  op: z.enum([
    "addItem",
    "removeItem",
    "setFlag",
    "revealClue",
    "moveScene",
    "showText",
    "completeObjective",
    "endGame",
  ]),
  id: Id,
  value: z.boolean().optional(),
});
const conds = z.array(condition).max(12);
export type Cond = z.infer<typeof condition>;
export type Effect = z.infer<typeof effect>;
export const Hotspot = z.object({
  id: Id,
  sceneId: Id,
  assetId: Id,
  label: txt,
  accessibleLabel: txt,
  region: z.object({ rect: Rect }).strict(),
  priority: z.number().int(),
  visibilityConditions: conds,
  interactionEventIds: names,
  confidence: unit,
  confirmed: z.boolean(),
});
export type Hotspot = z.infer<typeof Hotspot>;
const Event = z.object({
  id: Id,
  trigger: z.object({
    sceneId: Id,
    hotspotId: Id,
    verb: z.enum(["inspect", "take", "use", "move", "choose"]),
    itemId: Id.optional(),
  }),
  caption: txt,
  conditions: conds,
  effects: z.array(effect).max(10),
  successText: txt,
  failureText: txt,
  once: z.boolean(),
  priority: z.number().int(),
});
export type Event = z.infer<typeof Event>;
export const Adventure = z.object({
  schemaVersion: z.literal(1),
  id: Id,
  version: z.number().int().positive(),
  genre: Genre,
  title: txt,
  premise: txt,
  opening: txt,
  bonus: txt,
  bible: z.object({
    setting: txt,
    protagonist: txt,
    obstacle: txt,
    timeline: txt,
    rules: txt,
    tone: txt,
    stakes: txt,
    reveal: txt,
    motifs: txt,
  }),
  startSceneId: Id,
  scenes: z
    .array(
      z.object({
        id: Id,
        title: txt,
        description: txt,
        assetId: Id,
        hotspotIds: names,
      }),
    )
    .min(3)
    .max(5),
  assets: z.array(Asset).max(5),
  hotspots: z.array(Hotspot).min(12).max(25),
  items: z
    .array(
      z.object({
        id: Id,
        name: txt,
        description: txt,
        icon: z.enum([
          "key",
          "star",
          "flame",
          "disc",
          "feather",
          "spoon",
          "bell",
          "gem",
          "crown",
        ]),
      }),
    )
    .min(3)
    .max(6),
  flags: names,
  clues: z.array(z.object({ id: Id, title: txt, text: txt })).max(12),
  objectives: z
    .array(
      z.object({
        id: Id,
        title: txt,
        description: txt,
        prerequisiteIds: names,
        completionConditions: conds,
        required: z.boolean(),
      }),
    )
    .min(2)
    .max(3),
  events: z.array(Event).min(1).max(75),
  endings: z
    .array(z.object({ id: Id, conditions: conds, text: txt }))
    .min(1)
    .max(4),
});
export type Adventure = z.infer<typeof Adventure>;
export const State = z.object({
  adventureId: Id,
  version: z.number().int().positive(),
  sceneId: Id,
  inventory: names,
  flags: names,
  discoveredClues: names,
  completedObjectives: names,
  firedEventIds: names,
  ended: Id.nullable(),
  revision: z.number().int().nonnegative(),
});
export type State = z.infer<typeof State>;
export type Action = { eventId: string; itemId?: string };
export const JobInput = z
  .object({
    genre: Genre,
    premise: z.string().trim().max(360).default(""),
    difficulty: Difficulty,
    budgetUsd: z.number().min(0).max(1.5),
    idempotencyKey: z.string().uuid(),
    mode: z.enum(["sample", "live"]),
    confirm: z.literal(true),
  })
  .strict();
export type JobInput = z.infer<typeof JobInput>;
