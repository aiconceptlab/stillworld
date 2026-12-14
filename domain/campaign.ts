import {
  Adventure,
  type Cond,
  type Effect,
  type Event,
  type Genre,
} from "./schema.ts";
import { sample } from "../fixtures/index.ts";
import { solve } from "./game.ts";

// Hand-written mysteries are combined with a fresh dependency graph over an illustrated atlas.
// These are thematic building blocks, never saved routes or completed adventures.
const motifs = {
  fantasy: {
    names: ["Iven", "Lyra", "Ori", "Sella", "Tarin", "Nim", "Aster", "Rowan"],
    origins: [
      "a mapmaker who never leaves the tower",
      "the last apprentice of the glassmakers",
      "the keeper of a bridge that vanished",
      "a shepherd from the clouds",
    ],
    stories: [
      [
        "The Borrowed Sky",
        "The stars have been falling into wells. At the next bell there will be none left to guide the ships.",
        "a handful of stars",
        "The stars wheel overhead again. One stays in the well, where the children lower a bucket each night to tell it their secrets.",
      ],
      [
        "The Unwritten River",
        "The river has disappeared from every map. Now its bridges hang over dry air.",
        "the river’s true name",
        "A silver line crosses the valley. You hear it before you see it. At each bend the river calls back the names of people who once lived there.",
      ],
      [
        "A Season of Glass",
        "A clear frost has stopped the valley halfway through a festival. Even the fiddler’s bow is fixed in the air.",
        "a living minute",
        "The fiddler plays the next note. You alone hear the year of silence between the two. A child presses a warm apple into your hand.",
      ],
      [
        "The Weight of Rain",
        "A mountain has started to float away. The villagers are still asleep on its slopes.",
        "the weight of rain",
        "A cloud opens. Slowly, almost shyly, the mountain settles back into its roots. The only casualty is an astonished scarecrow.",
      ],
    ],
    tools: [
      "Moonstone",
      "Firefly lantern",
      "Mirror of salt",
      "Silver leaf",
      "Echo stone",
      "Wax sun",
    ],
    cipher: ["Dawn", "Winter", "The moon", "Silence", "Fire", "The river"],
    details: [
      "There is a second reflection, just a breath behind yours.",
      "You hear bees in the stone. No one has kept a hive here for centuries.",
      "A small constellation forms in the dust where your sleeve brushed it.",
    ],
    marks: ["a crescent", "a white stag", "a blue spiral", "a heron"],
    ask: "A voice like wind in a hollow tree asks for the watchword.",
    action: "Trace the mark",
    take: "Gather the gift",
    unlock: "Gold light runs along the seams.",
    false: "The light curls back into itself. The valley is still waiting.",
    bonus: "A small light follows you all the way home.",
  },
  horror: {
    names: ["Agnes", "Ida", "Moss", "Eli", "Ruth", "Joan", "Kit", "Ada"],
    origins: [
      "a night porter with no shadow",
      "the last guest to sign out",
      "a passenger on the lost ferry",
      "the lighthouse keeper’s child",
    ],
    stories: [
      [
        "The Fourth Knock",
        "Every guest remembers three knocks in the night. Anyone who hears the fourth returns to the lobby a year older.",
        "the fourth knock",
        "You send the knock back. Every clock in the hotel sheds a year. Outside, a child in an old porter’s uniform runs down the strand.",
      ],
      [
        "A Room Below the Tide",
        "The hotel has acquired an extra floor beneath the sea. Your luggage is already there.",
        "the submerged room key",
        "You turn the key. A tide runs out under the door and leaves your suitcase on the mat, neatly packed for a journey you have yet to make.",
      ],
      [
        "Call Me Yesterday",
        "A distress signal keeps arriving a day too late. Tonight you hear your own voice on it.",
        "yesterday’s warning",
        "Your voice goes out across the water. In the silence that follows, a ferry turns away from the reef. The room fills with the smell of dry wool.",
      ],
      [
        "The Other Guest",
        "Every morning another name disappears from the ledger. Tonight the last two names are both yours.",
        "the missing signature",
        "One of your names fades. The other slips into its coat, pays the bill and leaves without looking back.",
      ],
    ],
    tools: [
      "Room tag",
      "Glass lens",
      "Brass token",
      "Wax cylinder",
      "Ivory button",
      "Salt-stained coin",
    ],
    cipher: [
      "Low tide",
      "Room seven",
      "Two bells",
      "North pier",
      "The lamp",
      "Last crossing",
    ],
    marks: [
      "a black gull",
      "a broken anchor",
      "a double knot",
      "a red handprint",
    ],
    details: [
      "A wet thumbprint slowly evaporates. It is the size of a child’s.",
      "Behind the wall, someone counts backwards from your age.",
      "A tune comes through the floor. You remember forgetting it.",
    ],
    ask: "Someone on the other side whispers, “What did we agree to say?”",
    action: "Follow the trace",
    take: "Search the hiding place",
    unlock: "Cold air sighs out of a concealed seam.",
    false:
      "Your reply comes back in your own voice, much older. Try another answer.",
    bonus: "When you check out there is no charge for the second occupant.",
  },
  comedy: {
    names: [
      "Pip",
      "Marmalade",
      "Reginald",
      "Biscuit",
      "Petunia",
      "Gherkin",
      "Quince",
      "Dill",
    ],
    origins: [
      "the acting minister of crumbs",
      "a duck with an honorary law degree",
      "the palace’s only licensed napkin folder",
      "a junior inspector of puddings",
    ],
    stories: [
      [
        "The Gravy Treaty",
        "Two neighbouring kingdoms have declared ownership of the same gravy boat. The navy has arrived with a very small oar.",
        "the original gravy treaty",
        "The treaty proves that the boat belongs to the gravy. Both navies retire to the bread basket.",
      ],
      [
        "A Tax on Toast",
        "His Majesty has declared every slice of toast a taxable building. Breakfast is in financial ruin.",
        "a royal exemption",
        "The treasury agrees that toast is a temporary structure. To settle the matter, the court eats the evidence.",
      ],
      [
        "The Custard Coup",
        "A committee of desserts has proposed replacing the king with a flan. Polling is uncomfortably close.",
        "the deciding ballot",
        "The flan concedes with a dignified wobble. The king appoints it Minister of Stability.",
      ],
      [
        "The Missing Monday",
        "A clerk has filed Monday under vegetables. There can be no lunch until the week starts again.",
        "a certified Monday",
        "Monday returns just in time for tea. The clerk has been assigned to a safer department, Thursday.",
      ],
    ],
    tools: [
      "Biscuit seal",
      "Silver napkin ring",
      "Pickled stamp",
      "Golden whisk",
      "Mint medal",
      "Emergency crouton",
    ],
    cipher: [
      "More butter",
      "Double pudding",
      "Quack twice",
      "For the broth",
      "No peas",
      "Long live tea",
    ],
    marks: [
      "a tiny top hat",
      "a crossed pair of forks",
      "a blue bow tie",
      "a suspicious pea",
    ],
    details: [
      "A court scribe has audited this twice and eaten the receipt.",
      "There is a faint smell of treason. Probably the cheese.",
      "A little notice explains that all notices must be ignored.",
    ],
    ask: "A small but official voice demands the palace password.",
    action: "Apply for permission",
    take: "Claim the delivery",
    unlock: "A tiny clerk approves your application with a resigned quack.",
    false:
      "“Wrong department,” says the voice. “Please apply again immediately.”",
    bonus:
      "You are awarded the Order of the Clean Plate, which comes with a free plate.",
  },
};
export function generate(genre: Genre, seed: string): Adventure {
  // A seed fixes every story and puzzle choice. No randomness is used by dispatch.
  let n = 2166136261;
  for (const c of genre + seed)
    n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0;
  const rand = () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  function pick<T>(list: T[]) {
    return list[Math.floor(rand() * list.length)];
  }
  function mix<T>(a: T[]) {
    const r = [...a];
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  }
  const m = motifs[genre],
    base = sample(genre),
    [title, stakes, prize, ending] = pick(m.stories),
    person = pick(m.names),
    origin = pick(m.origins),
    mark = pick(m.marks);
  const [first, second] = mix(m.tools),
    words = mix(m.cipher).slice(0, 3),
    answer = pick(words);
  const kind = Math.floor(rand() * 3);
  const scenes = rand() < 0.5 ? base.scenes : [...base.scenes].reverse(),
    links = base.events.filter((e) => e.trigger.verb === "move");
  const spots = base.hotspots.filter(
    (h) => !links.some((e) => e.trigger.hotspotId === h.id),
  );
  const room = (i: number) =>
    mix(spots.filter((h) => h.sceneId === scenes[i].id));
  const [intro, ...early] = room(0),
    [finish, ...late] = room(2),
    mid = room(1);
  // Routes trade a return journey, an early cipher or two independent locks.
  const route = [
    early[0],
    ...mid.slice(0, 2),
    late[0],
    early[1],
    mid[2],
    late[1],
  ];
  const positions = [
    route,
    [early[0], late[0], early[1], mid[0], mid[2], mid[1], late[1]],
    [mid[1], mid[0], late[0], early[0], early[1], late[1], mid[2]],
  ][kind];
  // Keep the entry and destination on opposite sides, then scatter the seven other parts.
  const [tool, seal, signal, box, note, oracle, token] =
    rand() < 0.6 ? mix(positions) : positions;
  const extra = early[2] ?? late[2],
    where = (h: typeof intro) =>
      h.label + " (" + scenes.find((s) => s.id === h.sceneId)!.title + ")";
  const clues: Adventure["clues"] = [],
    events: Event[] = [...links];
  const flags = ["seal-open", "box-open", "spoken", "resolved"];
  const flag = (id: string): Cond => ({ op: "flagEquals", id });
  const clue = (id: string): Cond => ({ op: "clueDiscovered", id });
  const set = (id: string): Effect => ({ op: "setFlag", id });
  const give = (id: string): Effect => ({ op: "addItem", id });
  const has = (id: string): Cond => ({ op: "hasItem", id });
  function event(
    h: typeof intro,
    verb: Event["trigger"]["verb"],
    caption: string,
    text: string,
    conditions: Cond[] = [],
    effects: Effect[] = [],
    failure = "Something is missing.",
    itemId?: string,
  ) {
    events.push({
      id: "step-" + events.length,
      trigger: { sceneId: h.sceneId, hotspotId: h.id, verb, itemId },
      conditions,
      effects,
      once: effects.length > 0,
      successText: text,
      failureText: failure,
      priority: 1,
      caption,
    });
  }
  function message(
    h: typeof intro,
    id: string,
    text: string,
    conditions: Cond[] = [],
    help = "Look for the first message.",
  ) {
    clues.push({ id, title: h.label, text });
    event(
      h,
      "inspect",
      "Inspect",
      text,
      conditions,
      [{ op: "revealClue", id }],
      help,
    );
  }
  function inspect(h: typeof intro, text: string) {
    event(h, "inspect", "Inspect", text);
  }
  function use(
    h: typeof intro,
    id: string,
    conditions: Cond[],
    effects: Effect[],
    text: string,
    help: string,
  ) {
    event(h, "use", m.action, text, conditions, effects, help, id);
  }
  // Split the solution between two clues. A player can deduce it without trying choices.
  const symbols = mix(
    {
      fantasy: ["Stag", "Lark", "Hare", "Owl", "Fox", "Swan"],
      horror: ["Anchor", "Reef", "Wreck", "Beacon", "Pier", "Bell"],
      comedy: ["Scone", "Jam", "Crumb", "Toast", "Fork", "Teapot"],
    }[genre],
  ).slice(0, 3);
  const index = words.indexOf(answer);
  const ordered = mix(symbols.map((v, i) => v + " → " + words[i])).join(
    "  ·  ",
  );
  const chain =
    mix(symbols.map((v, i) => v + " leads to " + symbols[(i + 1) % 3])).join(
      ". ",
    ) + ".";
  const [sign, puzzle] = [
    [
      "Start at " + symbols[(index + 2) % 3] + ". Follow exactly one link.",
      chain + " The destination gives the watchword. " + ordered + ".",
    ],
    [
      symbols[(index + 1) % 3] + " is a forgery.",
      symbols[(index + 2) % 3] +
        " is also a forgery. Only the genuine seal counts. " +
        ordered +
        ".",
    ],
    [
      "The watchword belongs to the emblem immediately before " +
        symbols[(index + 1) % 3] +
        ".",
      "The procession moves in a circle. " + chain + " " + ordered + ".",
    ],
  ][kind];
  const startNote =
    "A message signed " +
    person +
    ". “Find the " +
    first +
    " at " +
    where(tool) +
    ". Take it to " +
    where(seal) +
    ". " +
    (kind === 2
      ? "You can also collect the " + second + " at " + where(signal) + "."
      : kind === 1
        ? "Read the cipher at " + where(note) + " before you use it."
        : "Follow the marks from there.") +
    "”";
  message(intro, "mission", startNote);
  inspect(
    tool,
    "You find " +
      mark +
      " worked into the surface. Something has been left for you.",
  );
  event(
    tool,
    "take",
    m.take,
    "You receive the " + first + ". A small mark matches " + where(seal) + ".",
    [clue("mission")],
    [give("one")],
    "Check the message at " + intro.label + " first.",
  );
  inspect(seal, "There is an imprint in the shape of the " + first + ".");
  use(
    seal,
    "one",
    kind === 1 ? [clue("cipher")] : [],
    [set("seal-open"), { op: "revealClue", id: "path" }],
    m.unlock +
      " " +
      (kind === 2
        ? "The second seal waits at " + where(box) + "."
        : "A trail leads to " + where(signal) + "."),
    kind === 1
      ? "First read the cipher at " + where(note) + "."
      : "Find the first token.",
  );
  clues.push({
    id: "path",
    title: seal.label,
    text:
      "The " +
      second +
      " belongs at " +
      where(box) +
      ". Look at " +
      where(signal) +
      " to collect it.",
  });
  inspect(signal, "Something catches the light behind " + mark + ".");
  event(
    signal,
    "take",
    m.take,
    "Inside you find the " + second + ". Its tag names " + where(box) + ".",
    kind === 2 ? [clue("mission")] : [flag("seal-open")],
    [give("two")],
    "Find " + where(kind === 2 ? intro : seal) + " first.",
  );
  inspect(box, "An empty outline could hold the " + second + ".");
  use(
    box,
    "two",
    kind === 2 ? [flag("seal-open")] : [],
    [set("box-open"), { op: "revealClue", id: "map" }],
    m.unlock +
      " " +
      sign +
      " Use the cipher at " +
      where(note) +
      " to answer " +
      where(oracle) +
      ".",
    "The first seal at " + where(seal) + " is still closed.",
  );
  clues.push({
    id: "map",
    title: box.label,
    text:
      sign +
      " Look at " +
      where(note) +
      ", then speak to " +
      where(oracle) +
      ".",
  });
  message(
    note,
    "cipher",
    puzzle,
    kind === 1 ? [] : [flag("box-open")],
    "The marks make no sense. Try " + where(box) + ".",
  );
  inspect(oracle, m.ask);
  const guide =
    "Look at " +
    where(token) +
    ", then take " +
    prize +
    " to " +
    where(finish) +
    ".";
  clues.push({ id: "last", title: oracle.label, text: guide });
  for (const w of mix(words))
    event(
      oracle,
      "choose",
      "“" + w + "”",
      w === answer ? "“Yes. " + guide + "”" : m.false,
      [
        flag("box-open"),
        clue("cipher"),
        { op: "flagEquals", id: "spoken", value: false },
      ],
      w === answer ? [set("spoken"), { op: "revealClue", id: "last" }] : [],
      "Follow the instructions at " +
        where(box) +
        " and read " +
        where(note) +
        ".",
    );
  inspect(token, "A small hiding place. You recognise " + mark + ".");
  event(
    token,
    "take",
    m.take,
    "You recover " + prize + ". Now find " + where(finish) + ".",
    [flag("spoken")],
    [give("three")],
    "First answer the question at " + where(oracle) + ".",
  );
  inspect(
    finish,
    "This is where " + person + " wanted you to bring " + prize + ".",
  );
  use(
    finish,
    "three",
    [flag("spoken")],
    [
      { op: "removeItem", id: "three" },
      set("resolved"),
      { op: "endGame", id: "end" },
    ],
    "The last mark fades.",
    "Listen to the question first.",
  );
  message(extra, "aside", pick(m.details) + " Signed, " + person + ".");
  const a = Adventure.parse({
    id: "run-" + seed,
    version: 1,
    schemaVersion: 1,
    genre,
    title: title + " · " + person,
    premise: stakes,
    opening:
      stakes +
      " " +
      person +
      ", " +
      origin +
      ", has left you a message. Begin at " +
      intro.label +
      ".",
    bonus: "A last message from " + person + ". " + m.bonus,
    bible: {
      ...base.bible,
      obstacle: stakes,
      stakes,
      rules: "Follow " + mark + ". Answer " + answer + ".",
      reveal: ending,
      protagonist: "An envoy of " + person,
      timeline: "The last hour before the message expires.",
      motifs: mark,
    },
    assets: base.assets,
    scenes,
    startSceneId: scenes[0].id,
    events,
    flags,
    clues,
    hotspots: base.hotspots.map((h) => ({
      ...h,
      interactionEventIds: events
        .filter((e) => e.trigger.hotspotId === h.id)
        .map((e) => e.id),
    })),
    items: [
      {
        id: "one",
        name: first,
        description: "Use at " + where(seal) + ".",
        icon: "star",
      },
      {
        id: "two",
        name: second,
        description: "Use at " + where(box) + ".",
        icon: "key",
      },
      {
        id: "three",
        name: prize,
        description: "Bring this to " + where(finish) + ".",
        icon:
          genre === "comedy" ? "crown" : genre === "horror" ? "disc" : "gem",
      },
    ],
    objectives: [
      {
        id: "read",
        title: "Find the message",
        description: "Examine " + intro.label + ".",
        prerequisiteIds: [],
        completionConditions: [clue("mission")],
        required: true,
      },
      {
        id: "open",
        title: "Break the two seals",
        description: "Follow the directions in the journal.",
        prerequisiteIds: ["read"],
        completionConditions: [flag("box-open")],
        required: true,
      },
      {
        id: "win",
        title: "Recover " + prize,
        description: "Solve the watchword and finish the delivery.",
        prerequisiteIds: ["open"],
        completionConditions: [flag("resolved")],
        required: true,
      },
    ],
    endings: [{ id: "end", conditions: [flag("resolved")], text: ending }],
  });
  if (!solve(a).ok) throw new Error("Campaign failed its solution check.");
  return a;
}
export function signature(a: Adventure) {
  return a.events
    .filter((e) => e.trigger.verb !== "move")
    .map((e) => e.trigger.hotspotId)
    .join(":");
}
export function newWorld(g: Genre, previous: Adventure[]) {
  const last = previous.find((x) => x.genre === g && x.id.startsWith("run-"));
  for (let i = 0; i < 64; i++) {
    const a = generate(g, crypto.randomUUID());
    if (
      !last ||
      (a.premise !== last.premise &&
        !previous.slice(0, 20).some((p) => signature(p) === signature(a)) &&
        a.items[0].name !== last.items[0].name &&
        a.events.find((e) => e.effects.some((f) => f.id === "spoken"))
          ?.caption !==
          last.events.find((e) => e.effects.some((f) => f.id === "spoken"))
            ?.caption &&
        a.events.find((e) => e.effects.some((f) => f.id === "mission"))?.trigger
          .hotspotId !==
          last.events.find((e) => e.effects.some((f) => f.id === "mission"))
            ?.trigger.hotspotId &&
        !previous.slice(0, 5).some((p) => p.title === a.title))
    )
      return a;
  }
  throw new Error("Could not build a distinct adventure. Try once more.");
}
