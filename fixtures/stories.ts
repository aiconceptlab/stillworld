export const fantasy = {
  title: "The Last Ember",
  premise:
    "The sun has set for the last time. Somewhere in the Warden’s tower, a single ember still remembers the dawn.",
  opening:
    "For the first time in nine hundred years, the hilltop beacon is dark. Your mother, the last Warden, left you her tower and a book still warm to the touch.",
  bible: {
    setting: "Veyr, a valley of watchtowers",
    protagonist: "The Warden’s daughter",
    obstacle: "A long night creeping uphill",
    timeline: "First watch, before the final shadow",
    rules: "A willing keeper must turn the beacon east.",
    tone: "Tender, sweeping fantasy",
    stakes: "A valley could sleep forever.",
    reveal: "The light belongs to everyone in the valley.",
    motifs: "Eight-pointed suns and red cloth",
  },
  rooms: [
    [
      "Warden’s Study",
      "The candles burn without moving. A mountain wind carries the smell of cold iron.",
    ],
    [
      "The Drowned Vault",
      "Water slides over the mosaics. Behind the ringing in your ears, something is singing.",
    ],
    [
      "Hilltop Beacon",
      "Above the clouds, the last strip of daylight trembles on the horizon.",
    ],
  ],
  objects: [
    [
      "Warden’s journal",
      "You know that impatient hand. She never could keep a line straight.",
      "“Little star, the vault knows my seal. It’s in the desk drawer. Wake the gate, take the altar’s ember to the beacon and mind the old inscription. I never trusted my memory, either.”",
    ],
    [
      "Desk drawer",
      "The brass pull bears eight tiny points, worn smooth at the tips.",
      "Under a handful of letters you find your mother’s sun seal. The metal beats once against your palm.",
      "Open the drawer",
    ],
    [
      "Crimson banner",
      "A thread of glass flashes in a loose seam.",
      "A bead slips out of the hem. You remember sewing it there the summer you were seven.",
      "Catch the bead",
    ],
    [
      "Telescope",
      "You turn the lens towards the houses along the river.",
      "At each window a family holds a lamp. Your mother used to say the signal went both ways.",
    ],
    ["Vault stairs", "Your steps stir a dry rustle of old papers."],
    ["Study stairs", "The smell of beeswax returns."],
    [
      "Sun gate",
      "Eight grooves surround an empty circle. Something pressed here would wake the old mechanism.",
      "The seal fits. The lattice hums like a plucked string. The ward binding the altar releases.",
      "Press the seal",
    ],
    [
      "Stone inscription",
      "Your fingers find the familiar cuts beneath the moss.",
      "“Let the needle greet the rising sun. Only then may the ember touch the bowl.” Beneath it, a child has scratched a tiny E.",
    ],
    [
      "Ember altar",
      "A crystal vessel holds a flame the size of a seed.",
      "A single spark leaps from the crystal into your palm. Its twin glows on inside the stone.",
      "Take the ember",
    ],
    ["Summit path", "The wind tugs at your coat."],
    ["Vault passage", "The singing grows louder."],
    [
      "Brass dial",
      "A voice rises from the needle. “Keeper, where shall I look for morning?”",
      "The needle turns east. Far below, a thousand little flames lean the same way.",
    ],
    [
      "Beacon bowl",
      "There’s room for a bonfire. At the centre, a little hollow exactly the size of a seed.",
      "A thread of gold races over the rim.",
      "Offer the ember",
    ],
    [
      "Summit flag",
      "Every Warden stitched a name into this cloth.",
      "The earliest signatures belong to bakers, weavers, a child. Your mother was the first to write the names of the whole valley.",
    ],
  ],
  key: {
    name: "Warden’s seal",
    description: "A brass sun for a matching hollow.",
  },
  prize: {
    name: "Living ember",
    description: "A warm spark, waiting for the beacon.",
  },
  souvenir: {
    name: "Glass bead",
    description: "A little piece of a summer with your mother.",
  },
  goals: [
    ["Learn the Warden’s task", "Look for a message in the study."],
    ["Recover the ember", "Wake the vault and visit the altar."],
    [
      "Restore the beacon",
      "Find the old instruction and bring light to the summit.",
    ],
  ],
  right: "“Face east.”",
  wrong: "“Follow the sunset.”",
  wrongReply:
    "The needle drifts west and falls back. “That light has already gone.”",
  lockHint: "The sun seal fits this lock.",
  cacheHint: "Read the Warden’s journal and wake the sun gate with her seal.",
  finishHint:
    "The vault has an inscription. Read it, then answer the voice in the dial.",
  ending:
    "You open your hand. The beacon flares, and a thousand kitchen lamps answer. For one wild moment the whole river shines like molten gold. Now you understand why your mother always asked the valley to leave a light on. Together, you have made a morning.",
  bonus:
    "Light passes through your glass bead. For a heartbeat, your mother’s laughing face appears on the stone.",
};
export const horror = {
  title: "The Silent Inn",
  premise:
    "Room Twelve has been empty for forty years. Tonight, someone inside has asked for a wake-up call.",
  opening:
    "The night clerk left at ten. At ten past, the telephone rang. A girl whispered, “Please don’t let the boat leave without me.” Then the line filled with seawater.",
  bible: {
    setting: "The Salt House, an island hotel",
    protagonist: "A relief night porter",
    obstacle: "An erased guest and a recurring storm",
    timeline: "Forty years after the last ferry",
    rules:
      "The hotel replays the last unanswered call until someone acknowledges it.",
    tone: "Non-graphic, rain-soaked uncanny mystery",
    stakes: "One forgotten passenger",
    reveal: "The ferry has been waiting for the porter to speak.",
    motifs: "Red wool, a lighthouse, double rings",
  },
  rooms: [
    [
      "Reception",
      "Rain drums on the bay windows. The carpet smells of wet wool.",
    ],
    [
      "The Tide Cellar",
      "Seawater gathers on the steps. There is a faint tapping inside the pipes.",
    ],
    [
      "Wireless Room",
      "Across the channel the lighthouse sweeps back and forth. For an instant you see the hotel where you are standing.",
    ],
  ],
  objects: [
    [
      "Guest ledger",
      "A new line appears as you turn the page. The writing is yours.",
      "“Mara Bell. Room 12. Wake for last ferry.” The key rack holds her locker key. A pencilled note mentions a recording hidden in a glass float, the desk bell and the cellar chart.",
    ],
    [
      "Key rack",
      "All the keys are cold except the one tagged Twelve.",
      "You lift a small brass key from behind number Twelve. A wet fingerprint forms in the empty space.",
      "Take locker key",
    ],
    [
      "Red scarf",
      "The scarf is still damp. Something clicks against the chair.",
      "A little sea-glass ticket falls out. A punched hole has cracked the glass.",
      "Check the pocket",
    ],
    [
      "Service bell",
      "You ring it once. The glass behind you clouds over.",
      "Two answering bells sound below the floor. A voice gives the first two numbers of a frequency. “Six. Four.”",
    ],
    ["Cellar steps", "The green light sways."],
    ["Lobby stairs", "Your wet footprints arrive before you."],
    [
      "Red locker",
      "A stamped twelve. Salt has filled the seam around the door.",
      "You turn the key. Inside the locker a thread pulls taut. With a soft pop the glass float on the table unseals.",
      "Unlock the locker",
    ],
    [
      "Nautical chart",
      "The ferry route ends in a pin driven straight through the hotel.",
      "The ferryman wrote, “The desk bell gives the first two figures. The last is zero. Tune the wireless before playing her reel.”",
    ],
    [
      "Glass float",
      "A spool turns very slowly inside the green glass.",
      "You ease a tiny wire recording out through the neck. The metal smells of violets.",
      "Retrieve the recording",
    ],
    ["Wireless doorway", "There is a light under the door."],
    ["Cellar doorway", "The dripping starts again."],
    [
      "Wireless receiver",
      "Through the static someone asks, “Which frequency, porter?”",
      "Two bells. A woman says, “Salt House, we’ve been holding the gangway. Send the passenger’s name.”",
    ],
    [
      "Tape machine",
      "An empty wire adapter sits between the two spools. The transmit switch is fixed down.",
      "You thread the recording. Every window in the inn lights up.",
      "Play the recording",
    ],
    [
      "Red telephone",
      "The receiver feels warm.",
      "A much older version of your voice says, “I’m still here. I was afraid to answer.” The line goes dead.",
    ],
  ],
  key: { name: "Locker key", description: "Number twelve, flaking red paint." },
  prize: {
    name: "Wire recording",
    description: "A passenger’s name, wound onto a spool.",
  },
  souvenir: {
    name: "Sea-glass ticket",
    description: "A one-way fare for the last crossing.",
  },
  goals: [
    ["Identify the caller", "Check the arrivals at reception."],
    [
      "Find the lost recording",
      "Open the locker and look for the hiding place.",
    ],
    [
      "Answer the last ferry",
      "Piece together the frequency, then transmit her voice.",
    ],
  ],
  right: "“640 kilocycles.”",
  wrong: "“460 kilocycles.”",
  wrongReply:
    "A wave breaks inside the speaker. Somewhere, a lock clicks shut and opens again.",
  lockHint: "Try the key from reception.",
  cacheHint:
    "The ledger names a guest. Her locker controls the seal on this float.",
  finishHint:
    "Listen to the bell in reception and read the chart in the cellar before tuning the wireless.",
  ending:
    "“Mara Bell,” says the girl on the recording. A horn answers. In the window you watch a small red scarf cross the water, moving against the wind. The telephone rings once. This time you pick it up. “Thank you,” she says. In the ledger, an old drop of ink finally dries.",
  bonus:
    "The sea-glass ticket in your pocket has been stamped twice. There was another passenger.",
};
export const comedy = {
  title: "The Royal Spoon",
  premise:
    "His Majesty has declared soup a finger food. You have until lunch to save the kingdom’s table manners.",
  opening:
    "The royal spoon has gone missing. Three ministers have resigned. A fourth has suggested forks. As Deputy Undersecretary for Lunch, you are regrettably in charge.",
  bible: {
    setting: "The court of King Puddle III",
    protagonist: "Deputy Undersecretary for Lunch",
    obstacle: "Court protocol, a royal duck and soup",
    timeline: "The minutes before lunch",
    rules: "A royal title must be given correctly before soup is served.",
    tone: "Dry bureaucratic comedy",
    stakes: "Soup will be eaten with fingers in a country of ducks.",
    reveal: "The king has no fingers.",
    motifs: "Duck crests, gold tableware and impractical hats",
  },
  rooms: [
    ["Palace Kitchen", "The stock is boiling. So is the chef."],
    [
      "Silverware Treasury",
      "Twenty thousand plates, counted daily. The fork auditor is away on leave.",
    ],
    [
      "The Banquet Hall",
      "A hundred place settings. One diner. A silence so formal it has a pension.",
    ],
  ],
  objects: [
    [
      "Official recipe",
      "Someone has underlined the drawing of a spoon seventeen times.",
      "A note on the back reads “Get a pass from Chef. Stamp it at the green cabinet. The actual spoon is under the spare crown. Respect the Queen’s portrait.”",
    ],
    [
      "Chef Crumb",
      "“That beak has never touched a fork,” says Chef. “And it never shall.”",
      "Chef stamps your cuff, then remembers the pass. “Go. Save the upholstery.”",
      "“May I have a pass?”",
    ],
    [
      "Emergency cake",
      "A feather is sticking out of the icing. It appears to be decorative.",
      "You pocket a sugar feather. The cake now qualifies as a light dessert.",
      "Take the sugar feather",
    ],
    [
      "Soup cauldron",
      "You take a cautious sniff.",
      "Carrot, butter, a hint of rosemary. The chef has been making practice soup for six years.",
    ],
    ["Pantry door", "You squeeze past a mountain of cheese."],
    ["Kitchen arch", "You hear Chef berating a shallot."],
    [
      "Green cabinet",
      "A slot below the duck crest reads “PASSES ONLY, NO BISCUITS.”",
      "The pass slides in and back out, lightly toasted. A latch under the crown springs loose.",
      "Stamp your pass",
    ],
    [
      "Queen’s portrait",
      "Queen Petronella holds the ancestral utensil. A plaque identifies it.",
      "“Her Grace, Duchess of Soup. Ring the gong before introducing her.” It seems the title belongs to the spoon.",
    ],
    [
      "Spare crown",
      "The velvet under the crown hides a narrow compartment.",
      "You retrieve the Royal Spoon. It is smaller than the paperwork suggested.",
      "Lift the cushion",
    ],
    ["Banquet doors", "Trumpets make a spirited attempt."],
    ["Treasury arch", "The plates clink in disapproval."],
    [
      "King Puddle III",
      "“And whom have you brought to lunch?” The entire court leans in.",
      "“Her Grace! My oldest friend!” He nods towards the tureen. “Do help her into the soup.”",
    ],
    [
      "Soup tureen",
      "A little porcelain staircase leads up to the rim.",
      "The spoon enters the soup with impeccable dignity.",
      "Serve the soup",
    ],
    [
      "Dinner gong",
      "You give it a polite tap.",
      "GONNNG. A footman announces that the banquet has officially begun. His Majesty awaits an introduction.",
    ],
  ],
  key: { name: "Kitchen pass", description: "Officially signed in gravy." },
  prize: { name: "Royal Spoon", description: "Somehow outranks you." },
  souvenir: {
    name: "Sugar feather",
    description: "A diplomatically useful sweet.",
  },
  goals: [
    ["Read the lunch orders", "Find the official recipe."],
    ["Rescue the Royal Spoon", "Authorise the release of the cutlery."],
    ["Save lunch", "Observe court protocol, then serve the soup."],
  ],
  right: "“The Duchess of Soup.”",
  wrong: "“One small spoon, sir.”",
  wrongReply: "The king drops his monocle. “We do use titles at luncheon.”",
  lockHint: "Chef issues passes in the kitchen.",
  cacheHint: "Check the official recipe and stamp a pass at the green cabinet.",
  finishHint:
    "Read the portrait plaque, sound the gong and introduce the spoon to the king.",
  ending:
    "The king takes one magnificent slurp. “On reflection,” he says, examining his wings, “we may have rushed the bit about fingers.” The decree is eaten with bread. You are promoted to Secretary for Lunch. There is talk of a difficult salad.",
  bonus:
    "You offer the sugar feather as dessert. For your services to the crown, you are granted next Tuesday off.",
};
