import {
  Adventure,
  State,
  type Event,
  type Action,
  type Cond,
} from "./schema.ts";
export function start(a: Adventure): State {
  return {
    adventureId: a.id,
    version: a.version,
    sceneId: a.startSceneId,
    inventory: [],
    flags: [],
    discoveredClues: [],
    completedObjectives: [],
    firedEventIds: [],
    ended: null,
    revision: 0,
  };
}
export function meets(s: State, cs: Cond[]) {
  return cs.every(({ op, id, value }) => {
    switch (op) {
      case "hasItem":
        return s.inventory.includes(id);
      case "notHasItem":
        return !s.inventory.includes(id);
      case "flagEquals":
        return s.flags.includes(id) === (value ?? true);
      case "clueDiscovered":
        return s.discoveredClues.includes(id);
      case "objectiveCompleted":
        return s.completedObjectives.includes(id);
      case "currentScene":
        return s.sceneId === id;
      case "eventFired":
        return s.firedEventIds.includes(id);
    }
  });
}
export function visible(a: Adventure, s: State) {
  return a.hotspots
    .filter((h) => h.sceneId === s.sceneId && meets(s, h.visibilityConditions))
    .sort((a, b) => {
      const area = ({
        region: {
          rect: [x, y, r, d],
        },
      }: typeof a) => (r - x) * (d - y);
      return area(a) - area(b) || b.priority - a.priority;
    });
}
export function eventsAt(a: Adventure, h: string) {
  return a.events
    .filter((e) => e.trigger.hotspotId === h)
    .sort((a, b) => b.priority - a.priority);
}
const add = (a: string[], id: string) => {
  if (!a.includes(id)) a.push(id);
};
export function dispatch(a: Adventure, s: State, action: Action) {
  const fail = (text: string) => ({ ok: false, state: s, text });
  const e = a.events.find((x) => x.id === action.eventId);
  if (
    !e ||
    s.adventureId !== a.id ||
    s.version !== a.version ||
    s.ended ||
    e.trigger.sceneId !== s.sceneId ||
    !visible(a, s).some(
      (h) =>
        h.id === e.trigger.hotspotId && h.interactionEventIds.includes(e.id),
    )
  )
    return fail("There is nothing to do here.");
  if (e.once && s.firedEventIds.includes(e.id))
    return fail("Already done. There is nothing more to take.");
  if (
    e.trigger.itemId !== action.itemId ||
    (action.itemId && !s.inventory.includes(action.itemId))
  )
    return fail("That combination doesn’t work. Your belongings are safe.");
  if (!meets(s, e.conditions)) return fail(e.failureText);
  const n: State = {
    ...s,
    revision: s.revision + 1,
    inventory: [...s.inventory],
    flags: [...s.flags],
    discoveredClues: [...s.discoveredClues],
    completedObjectives: [...s.completedObjectives],
    firedEventIds: [...s.firedEventIds],
  };
  if (e.once) add(n.firedEventIds, e.id);
  let text = e.successText;
  for (const { op, id, value } of e.effects) {
    switch (op) {
      case "addItem":
        add(n.inventory, id);
        break;
      case "removeItem":
        if (!n.inventory.includes(id)) return fail(e.failureText);
        n.inventory = n.inventory.filter((x) => x !== id);
        break;
      case "setFlag":
        if (value === false) n.flags = n.flags.filter((x) => x !== id);
        else add(n.flags, id);
        break;
      case "revealClue":
        add(n.discoveredClues, id);
        break;
      case "moveScene":
        n.sceneId = id;
        break;
      case "showText":
        text += " " + a.clues.find((c) => c.id === id)!.text;
        break;
      case "endGame":
        n.ended = id;
        break;
      case "completeObjective": {
        const objective = a.objectives.find((o) => o.id === id);
        if (
          !objective ||
          !objective.prerequisiteIds.every((i) =>
            n.completedObjectives.includes(i),
          ) ||
          !meets(n, objective.completionConditions)
        )
          return fail(e.failureText);
        add(n.completedObjectives, id);
        break;
      }
    }
  }
  for (let k = 0; k < a.objectives.length; k++)
    for (const o of a.objectives)
      if (
        o.prerequisiteIds.every((i) => n.completedObjectives.includes(i)) &&
        meets(n, o.completionConditions)
      )
        add(n.completedObjectives, o.id);
  if (
    n.ended &&
    (!a.endings.some((end) => end.id === n.ended && meets(n, end.conditions)) ||
      a.objectives.some(
        (o) => o.required && !n.completedObjectives.includes(o.id),
      ))
  )
    return fail(e.failureText);
  return { ok: true, state: n, text };
}
export function stateKey(s: State) {
  return JSON.stringify([
    s.sceneId,
    ...[
      s.inventory,
      s.flags,
      s.discoveredClues,
      s.completedObjectives,
      s.firedEventIds,
    ].map((l) => [...l].sort()),
    s.ended,
  ]);
}
export type Issue = {
  code: string;
  entityId: string;
  message: string;
  suggestedRepair: string;
};
export type Proof = {
  ok: boolean;
  states: number;
  trace: Action[];
  errors: Issue[];
};
export function check(input: unknown, review = false): Issue[] {
  const parsed = Adventure.safeParse(input);
  if (!parsed.success)
    return parsed.error.issues.map((i) => ({
      code: "SCHEMA",
      entityId: i.path.join("."),
      message: i.message,
      suggestedRepair: "Check the structure and coordinates.",
    }));
  const a = parsed.data,
    errors: Issue[] = [];
  function issue(id: string, message: string, code = "REFERENCE") {
    errors.push({
      code,
      entityId: id,
      message,
      suggestedRepair: "Correct the indicated link or property and revalidate.",
    });
  }
  const groups = {
    scene: a.scenes,
    item: a.items,
    event: a.events,
    objective: a.objectives,
    hotspot: a.hotspots,
    asset: a.assets,
    clue: a.clues,
    ending: a.endings,
    flag: a.flags.map((id) => ({ id })),
  };
  const ids = new Set<string>();
  for (const list of Object.values(groups))
    for (const { id } of list) {
      if (ids.has(id)) issue(id, "Duplicate ID");
      ids.add(id);
    }
  const refs = (
    kind: keyof typeof groups,
    src: string,
    ...targets: string[]
  ) => {
    for (const t of targets)
      if (!groups[kind].some((o) => o.id === t))
        issue(src, "Unknown " + kind + " " + t);
  };
  const kinds = {
    hasItem: "item",
    notHasItem: "item",
    flagEquals: "flag",
    clueDiscovered: "clue",
    objectiveCompleted: "objective",
    eventFired: "event",
    currentScene: "scene",
    addItem: "item",
    removeItem: "item",
    setFlag: "flag",
    revealClue: "clue",
    moveScene: "scene",
    showText: "clue",
    completeObjective: "objective",
    endGame: "ending",
  } as const;
  const conditions = (id: string, cs: Cond[]) =>
    cs.forEach((c) => refs(kinds[c.op], id, c.id));
  refs("scene", a.id, a.startSceneId);
  for (const s of a.scenes) {
    refs("asset", s.id, s.assetId);
    refs("hotspot", s.id, ...s.hotspotIds);
    if (
      !s.hotspotIds.length ||
      s.hotspotIds.some(
        (id) => !a.hotspots.some((h) => h.id === id && h.sceneId === s.id),
      )
    )
      issue(s.id, "Broken scene links");
  }
  for (const h of a.hotspots) {
    if (
      !a.scenes.some(
        (s) =>
          s.id === h.sceneId &&
          s.assetId === h.assetId &&
          s.hotspotIds.includes(h.id),
      )
    )
      issue(h.id, "Wrong scene or artwork version");
    if (
      !h.interactionEventIds.length ||
      h.interactionEventIds.some(
        (id) =>
          !a.events.some((e) => e.id === id && e.trigger.hotspotId === h.id),
      )
    )
      issue(h.id, "Broken event link");
    if (review && !h.confirmed)
      issue(h.id, "Confirm the object on the final image.", "REVIEW");
    conditions(h.id, h.visibilityConditions);
  }
  for (const e of a.events) {
    const t = e.trigger;
    if (
      !a.hotspots.some(
        (h) =>
          h.id === t.hotspotId &&
          h.sceneId === t.sceneId &&
          h.interactionEventIds.includes(e.id),
      )
    )
      issue(e.id, "Broken hotspot link");
    if ((t.verb === "use") !== !!t.itemId)
      issue(e.id, "Use requires exactly one item");
    if (t.itemId) refs("item", e.id, t.itemId);
    conditions(e.id, e.conditions);
    for (const f of e.effects) {
      refs(kinds[f.op], e.id, f.id);
      if (f.op === "addItem" && !e.once)
        issue(e.id, "Rewards must be one-time");
    }
  }
  for (const o of a.objectives) {
    conditions(o.id, o.completionConditions);
    refs("objective", o.id, ...o.prerequisiteIds);
    if (!o.completionConditions.length)
      issue(o.id, "Missing objective condition");
  }
  for (const end of a.endings) conditions(end.id, end.conditions);
  return errors;
}
// Explore with exactly the same reducer as the player. A winning path alone is insufficient.
export function solve(
  a: Adventure,
  initial = start(a),
  limit = 20000,
  depth = 100,
): Proof {
  const errors = check(a);
  if (errors.length) return { ok: false, states: 0, errors, trace: [] };
  const states = [initial],
    seen = new Map([[stateKey(initial), 0]]),
    prev: number[][] = [[]],
    path: Action[][] = [[]],
    good = new Set<number>(),
    queue: number[] = [];
  const fail = (code: string, message: string, id = a.id): Proof => ({
    ok: false,
    states: states.length,
    trace: [],
    errors: [
      {
        code,
        message,
        entityId: id,
        suggestedRepair:
          "Check prerequisite order and item consumption. Keep exits reversible.",
      },
    ],
  });
  for (let i = 0; i < states.length; i++) {
    const s = states[i];
    if (s.ended) {
      good.add(i);
      queue.push(i);
      continue;
    }
    // Hint ties follow the author's room ordering, independent of the hit area.
    const order = a.scenes.find((c) => c.id === s.sceneId)!.hotspotIds;
    for (const h of visible(a, s).sort(
      (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
    ))
      for (const e of eventsAt(a, h.id)) {
        const action = {
          eventId: e.id,
          ...(e.trigger.itemId ? { itemId: e.trigger.itemId } : {}),
        };
        const r = dispatch(a, s, action);
        if (!r.ok) continue;
        const key = stateKey(r.state);
        let j = seen.get(key);
        if (j === undefined) {
          if (states.length >= limit || path[i].length >= depth)
            return fail("INCONCLUSIVE", "Search limit reached.");
          j = states.length;
          seen.set(key, j);
          states.push(r.state);
          prev.push([]);
          path.push([...path[i], action]);
        }
        if (i !== j) prev[j].push(i);
      }
  }
  if (!queue.length) return fail("UNREACHABLE", "No acceptable ending.");
  const trace = path[queue[0]];
  for (const j of queue)
    for (const p of prev[j])
      if (!good.has(p)) {
        good.add(p);
        queue.push(p);
      }
  if (good.size !== states.length) {
    const k = states.findIndex((_, i) => !good.has(i));
    return fail(
      "SOFTLOCK",
      "A reachable path has no return to a winning state.",
      path[k].at(-1)?.eventId,
    );
  }
  return { ok: true, states: states.length, trace, errors: [] };
}
export function restore(a: Adventure, raw: unknown) {
  const r = State.safeParse(raw);
  if (!r.success) return null;
  const s = r.data;
  if (
    s.adventureId !== a.id ||
    s.version !== a.version ||
    !a.scenes.some((c) => c.id === s.sceneId) ||
    (s.ended && !a.endings.some((x) => x.id === s.ended))
  )
    return null;
  for (const [keys, ids] of [
    [s.inventory, a.items.map((i) => i.id)],
    [s.flags, a.flags],
    [s.discoveredClues, a.clues.map((c) => c.id)],
    [s.completedObjectives, a.objectives.map((o) => o.id)],
    [s.firedEventIds, a.events.map((e) => e.id)],
  ])
    if (
      new Set(keys).size !== keys.length ||
      keys.some((k) => !ids.includes(k))
    )
      return null;
  return s;
}
