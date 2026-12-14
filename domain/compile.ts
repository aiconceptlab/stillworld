import { z } from "zod";
import {
  Adventure,
  type Asset,
  type Cond,
  type Effect,
  type Event,
  type Genre,
  type Rect,
  txt,
} from "./schema.ts";
export const rooms = [
  ["source", "key", "souvenir", "detail", "onward"],
  ["back", "lock", "code", "cache", "up"],
  ["down", "device", "final", "secret"],
] as const;
export const roles = rooms.flat();
export type Role = (typeof roles)[number];
const object = z.object({
  label: txt.max(48),
  look: txt,
  action: txt.max(55),
  response: txt,
});
const named = z.object({ name: txt.max(44), description: txt });
export const Plan = z.object({
  title: txt.max(62),
  premise: txt.max(240),
  opening: txt,
  ending: txt,
  bonus: txt,
  bible: Adventure.shape.bible,
  rooms: z
    .array(z.object({ title: txt.max(55), description: txt, art: txt }))
    .length(3),
  objects: z.object(
    Object.fromEntries(roles.map((k) => [k, object])) as Record<
      Role,
      typeof object
    >,
  ),
  key: named,
  prize: named,
  souvenir: named,
  goals: z.array(named).length(3),
  right: txt.max(50),
  wrong: txt.max(50),
  wrongReply: txt,
  lockHint: txt,
  cacheHint: txt,
  finishHint: txt,
});
export type Plan = z.infer<typeof Plan>;
export type Bounds = { rect: Rect; confidence: number; confirmed: boolean };
export function compile(
  id: string,
  genre: Genre,
  plan: Plan,
  assets: Asset[],
  bounds: Record<string, Bounds>,
  version = 1,
): Adventure {
  const events: Event[] = [];
  const scenes = rooms.map((keys, i) => ({
    id: "s" + i,
    title: plan.rooms[i].title,
    description: plan.rooms[i].description,
    assetId: assets[i].id,
    hotspotIds: [...keys],
  }));
  const sceneOf = (k: Role) => scenes.find((s) => s.hotspotIds.includes(k))!;
  const clue = (id: string): Cond => ({ op: "clueDiscovered", id });
  const flag = (id: string): Cond => ({ op: "flagEquals", id });
  const done = (id: string): Cond => ({ op: "objectiveCompleted", id });
  const reveal = (id: string): Effect => ({ op: "revealClue", id });
  function event(
    k: Role,
    verb: Event["trigger"]["verb"],
    effects: Effect[] = [],
    conditions: Cond[] = [],
    options: {
      itemId?: string;
      caption?: string;
      success?: string;
      failure?: string;
    } = {},
  ) {
    const obj = plan.objects[k],
      tag = k + "-" + verb;
    events.push({
      id:
        "ev-" + tag + (events.some((e) => e.id === "ev-" + tag) ? "-alt" : ""),
      trigger: {
        verb,
        sceneId: sceneOf(k).id,
        hotspotId: k,
        ...(options.itemId ? { itemId: options.itemId } : {}),
      },
      caption: options.caption ?? obj.action,
      conditions,
      effects,
      once: effects.some((f) => !["moveScene", "showText"].includes(f.op)),
      successText: options.success ?? obj.response,
      failureText: options.failure ?? "There is something missing.",
      priority: verb === "inspect" ? 0 : 1,
    });
  }
  for (const k of roles) {
    const o = plan.objects[k];
    if (k === "source" || k === "code" || k === "secret" || k === "detail") {
      event(k, "inspect", [reveal("note-" + k)], [], {
        caption: "Examine",
        success: o.look + " " + o.response,
      });
    } else if (["onward", "up", "down", "back"].includes(k)) {
      const dest = k === "back" ? 0 : k === "up" ? 2 : 1;
      event(k, "move", [{ op: "moveScene", id: "s" + dest }], [], {
        caption: "Go to " + scenes[dest].title,
        success: o.look,
      });
    } else event(k, "inspect", [], [], { caption: "Examine", success: o.look });
  }
  event("key", "take", [{ op: "addItem", id: "pass" }]);
  event("souvenir", "take", [{ op: "addItem", id: "token" }]);
  event("lock", "use", [{ op: "setFlag", id: "opened" }], [], {
    itemId: "pass",
    failure: plan.lockHint,
  });
  event(
    "cache",
    "take",
    [{ op: "addItem", id: "relic" }],
    [done("task"), flag("opened")],
    { failure: plan.cacheHint },
  );
  // Two spoken responses or settings, each with a scripted consequence.
  const correct = () =>
    event(
      "device",
      "choose",
      [{ op: "setFlag", id: "aligned" }],
      [
        clue("note-code"),
        ...(genre === "horror"
          ? [clue("note-detail")]
          : genre === "comedy"
            ? [clue("note-secret"), done("recover")]
            : []),
      ],
      { caption: plan.right, failure: plan.finishHint },
    );
  const incorrect = () =>
    event(
      "device",
      "choose",
      [],
      [{ op: "flagEquals", id: "aligned", value: false }],
      {
        caption: plan.wrong,
        success: plan.wrongReply,
        failure: "The answer has already been accepted.",
      },
    );
  if (
    id.startsWith("w-")
      ? parseInt(id.slice(-1), 16) % 2 === 0
      : genre === "horror"
  ) {
    correct();
    incorrect();
  } else {
    incorrect();
    correct();
  }
  event(
    "final",
    "use",
    [
      { op: "removeItem", id: "relic" },
      { op: "setFlag", id: "restored" },
      { op: "endGame", id: "resolution" },
    ],
    [done("recover"), flag("aligned"), clue("note-code")],
    { itemId: "relic", failure: plan.finishHint },
  );
  const hotspots = roles.map((k) => ({
    id: k,
    sceneId: sceneOf(k).id,
    assetId: sceneOf(k).assetId,
    label: plan.objects[k].label,
    accessibleLabel: plan.objects[k].label,
    region: { rect: bounds[k].rect },
    priority: 1,
    visibilityConditions: [],
    interactionEventIds: events
      .filter((e) => e.trigger.hotspotId === k)
      .map((e) => e.id),
    confirmed: bounds[k].confirmed,
    confidence: bounds[k].confidence,
  }));
  const objectives = plan.goals.map(({ name, description }, i) => ({
    id: ["task", "recover", "restore"][i],
    title: name,
    description,
    required: true,
    prerequisiteIds: [[], ["task"], ["recover"]][i],
    completionConditions: [
      [clue("note-source")],
      [{ op: "eventFired" as const, id: "ev-cache-take" }],
      [flag("restored")],
    ][i],
  }));
  return Adventure.parse({
    schemaVersion: 1,
    id,
    version,
    genre,
    title: plan.title,
    premise: plan.premise,
    opening: plan.opening,
    bible: plan.bible,
    scenes,
    hotspots,
    assets,
    events,
    objectives,
    startSceneId: "s0",
    flags: ["opened", "aligned", "restored"],
    clues: (["source", "detail", "code", "secret"] as const).map((k) => ({
      id: "note-" + k,
      title: plan.objects[k].label,
      text: plan.objects[k].response,
    })),
    items: [
      { id: "pass", ...plan.key, icon: genre === "fantasy" ? "star" : "key" },
      {
        id: "relic",
        ...plan.prize,
        icon:
          genre === "comedy" ? "spoon" : genre === "horror" ? "disc" : "flame",
      },
      {
        id: "token",
        ...plan.souvenir,
        icon: genre === "comedy" ? "feather" : "gem",
      },
    ],
    endings: [
      { id: "resolution", conditions: [done("restore")], text: plan.ending },
    ],
    bonus: plan.bonus,
  });
}
export function fromBox(box: number[]): Rect {
  const [y, x, b, r] = z
    .array(z.number().min(0).max(1000))
    .length(4)
    .parse(box);
  if (x >= r || y >= b) throw Error("Invalid object bounds");
  return [x / 1000, y / 1000, r / 1000, b / 1000];
}
