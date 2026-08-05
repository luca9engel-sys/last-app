/* ────────────────────────────────────────────────────────────
   Datenschicht.
   Der Übungskatalog (873 Einträge, Public Domain) liegt als
   statisches JSON in /public und wird einmal geladen, nicht
   ins Bundle kompiliert.
   ──────────────────────────────────────────────────────────── */

export const AREAS = [
  ["torso", "Rumpf"],
  ["shoulder", "Schultern"],
  ["arm", "Arme"],
  ["core", "Bauch"],
  ["leg", "Beine"],
];

export const CATEGORY_LABEL = {
  strength: "Kraft",
  stretch: "Dehnung",
  cardio: "Ausdauer",
  plyo: "Sprungkraft",
  olympic: "Gewichtheben",
};

export const MECHANIC_LABEL = {
  compound: "Grundübung",
  isolation: "Isolation",
};

export const LEVEL_LABEL = {
  beginner: "Einsteiger",
  intermediate: "Fortgeschritten",
  expert: "Profi",
};

/* Deutsche Namen für die Übungen, die man wirklich täglich nutzt.
   Alles andere behält den Originalnamen — im Kraftsport sind die
   englischen Bezeichnungen ohnehin gebräuchlich. */
export const DE_NAMES = {
  "barbell-bench-press-medium-grip": "Bankdrücken",
  "incline-dumbbell-press": "Schrägbankdrücken (KH)",
  "barbell-incline-bench-press-medium-grip": "Schrägbankdrücken (LH)",
  "decline-dumbbell-bench-press": "Negativbankdrücken",
  "dumbbell-bench-press": "Bankdrücken (KH)",
  "butterfly": "Butterfly",
  "cable-crossover": "Kabelzug-Fliegende",
  "dips-chest-version": "Dips (Brust)",
  "pushups": "Liegestütze",
  "barbell-deadlift": "Kreuzheben",
  "romanian-deadlift": "Rumänisches Kreuzheben",
  "sumo-deadlift": "Sumo-Kreuzheben",
  "bent-over-barbell-row": "Langhantelrudern",
  "bent-over-two-dumbbell-row": "Kurzhantelrudern",
  "one-arm-dumbbell-row": "Einarmiges Rudern",
  "seated-cable-rows": "Rudern sitzend",
  "t-bar-row-with-handle": "T-Bar-Rudern",
  "wide-grip-lat-pulldown": "Latzug weit",
  "close-grip-front-lat-pulldown": "Latzug eng",
  "pullups": "Klimmzüge",
  "chin-up": "Klimmzüge (Untergriff)",
  "barbell-shrug": "Nackenziehen",
  "hyperextensions-back-extensions": "Rückenstrecken",
  "face-pull": "Face Pull",
  "standing-military-press": "Schulterdrücken",
  "seated-dumbbell-press": "Schulterdrücken (KH)",
  "side-lateral-raise": "Seitheben",
  "reverse-flyes": "Reverse Flys",
  "front-dumbbell-raise": "Frontheben",
  "upright-barbell-row": "Aufrechtes Rudern",
  "barbell-curl": "Bizepscurl",
  "dumbbell-bicep-curl": "Bizepscurl (KH)",
  "hammer-curls": "Hammercurls",
  "triceps-pushdown": "Trizepsdrücken",
  "lying-triceps-press": "Stirndrücken",
  "dips-triceps-version": "Dips (Trizeps)",
  "barbell-full-squat": "Kniebeuge",
  "front-barbell-squat": "Frontkniebeuge",
  "goblet-squat": "Goblet Squat",
  "leg-press": "Beinpresse",
  "dumbbell-lunges": "Ausfallschritte",
  "bulgarian-split-squat": "Bulgarian Split Squat",
  "barbell-hip-thrust": "Hip Thrust",
  "lying-leg-curls": "Beinbeuger",
  "leg-extensions": "Beinstrecker",
  "seated-calf-raise": "Wadenheben sitzend",
  "standing-calf-raises": "Wadenheben stehend",
  "plank": "Unterarmstütz",
  "hanging-leg-raise": "Hängendes Beinheben",
  "cable-crunch": "Crunch am Kabel",
  "russian-twist": "Russian Twist",
  "ab-roller": "Bauchroller",
  "crunches": "Crunches",
  "side-bridge": "Seitstütz",
  "mountain-climbers": "Mountain Climbers",
  "burpee": "Burpees",
  "kettlebell-swing": "Kettlebell Swing",
  "farmers-walk": "Farmer's Walk",
  "kneeling-hip-flexor": "Hüftbeuger-Dehnung",
  "chin-up": "Klimmzug (Untergriff)",
  "one-arm-dumbbell-row": "Einarmiges Rudern",
  "barbell-shrug": "Nackenziehen",
  "reverse-flyes": "Reverse Flys",
  "decline-dumbbell-bench-press": "Negativbankdrücken",
  "dips-chest-version": "Dips (Brust)",
  "seated-leg-curl": "Beinbeuger sitzend",
  "dumbbell-lunges": "Ausfallschritte",
  "barbell-hip-thrust": "Hip Thrust",
  "scapular-pull-up": "Schulterblatt-Klimmzug",
  "barbell-rear-delt-row": "Rudern für hintere Schulter",
  "shoulder-circles": "Schulterkreisen",
  "dead-bug": "Dead Bug",
  "russian-twist": "Russian Twist",
  "cable-seated-crunch": "Crunch am Kabel",
  "standing-hamstring-stretch": "Beinbeuger-Dehnung",
  "chest-and-front-of-shoulder-stretch": "Brustdehnung",
  "shoulder-stretch": "Schulterdehnung",
  "childs-pose": "Kindhaltung",
  "cat-stretch": "Katze-Kuh",
};

export const nameOf = (ex) => DE_NAMES[ex.id] || ex.name;

/* Suchindex: deutscher Name, Originalname, Muskeln, Equipment */
export function buildIndex(catalog) {
  const { exercises, muscles, equipment } = catalog;
  return exercises.map((e) => ({
    ...e,
    _de: nameOf(e),
    _search: [
      nameOf(e),
      e.name,
      ...e.primary.map((m) => muscles[m]?.label || ""),
      ...e.secondary.map((m) => muscles[m]?.label || ""),
      equipment[e.equipment]?.label || "",
    ].join(" ").toLowerCase(),
  }));
}

/* ──────────────────────────────────────────────────────────────
   Startroutinen mit Blockstruktur.

   Mobilität ist kein separater Trainingstag, sondern ein Block
   am Anfang jeder Einheit. Genau da gehört sie hin — als
   Vorbereitung, nicht als Extra-Termin, den man auslässt.
   ────────────────────────────────────────────────────────────── */
export const BLOCK_KINDS = {
  warmup:   { label: "Aufwärmen",  hint: "Mobilität und Ansteuerung" },
  strength: { label: "Hauptteil",  hint: "Schwere Sätze" },
  finisher: { label: "Abschluss",  hint: "Pump und Rumpf" },
};

export const SEED_ROUTINES = [
  {
    id: "r-pull", name: "Pull", subtitle: "Rücken und hintere Kette",
    blocks: [
      { kind: "warmup", items: [["face-pull", 2, 15], ["band-pull-apart", 2, 15]] },
      { kind: "strength", items: [
        ["chin-up", 4, 8], ["one-arm-dumbbell-row", 4, 10], ["barbell-shrug", 4, 12],
        ["reverse-flyes", 4, 15],
      ] },
      { kind: "finisher", items: [["dumbbell-bicep-curl", 4, 12]] },
    ],
  },
  {
    id: "r-push", name: "Push", subtitle: "Brust, Schultern, Trizeps",
    blocks: [
      { kind: "warmup", items: [["face-pull", 2, 15], ["chest-and-front-of-shoulder-stretch", 1, 45]] },
      { kind: "strength", items: [
        ["incline-dumbbell-press", 4, 10], ["butterfly", 4, 12],
        ["decline-dumbbell-bench-press", 4, 10], ["standing-military-press", 4, 8],
      ] },
      { kind: "finisher", items: [["side-lateral-raise", 4, 15], ["dips-chest-version", 4, 10]] },
    ],
  },
  {
    id: "r-legs", name: "Beine", subtitle: "Unterkörper komplett",
    blocks: [
      { kind: "warmup", items: [["standing-hip-circles", 2, 12]] },
      { kind: "strength", items: [
        ["goblet-squat", 4, 10], ["seated-leg-curl", 4, 12],
        ["dumbbell-lunges", 3, 10], ["barbell-hip-thrust", 3, 12],
      ] },
      { kind: "finisher", items: [
        ["seated-calf-raise", 4, 15], ["superman", 4, 12], ["plank", 3, 45],
      ] },
    ],
  },
  {
    id: "r-posture", name: "Rücken stärken", subtitle: "Gerade Haltung, gegen Rundrücken",
    blocks: [
      { kind: "warmup", items: [["cat-stretch", 1, 45]] },
      { kind: "strength", items: [
        ["face-pull", 3, 15], ["band-pull-apart", 3, 15],
        ["scapular-pull-up", 3, 10], ["barbell-rear-delt-row", 3, 12],
      ] },
      { kind: "finisher", items: [
        ["shoulder-circles", 2, 10], ["chest-and-front-of-shoulder-stretch", 1, 60],
      ] },
    ],
  },
  {
    id: "r-core", name: "Core", subtitle: "Rumpf komplett, 20 Minuten",
    blocks: [
      { kind: "warmup", items: [["cat-stretch", 1, 45]] },
      { kind: "strength", items: [
        ["plank", 3, 45], ["dead-bug", 3, 12],
        ["russian-twist", 3, 15], ["hanging-leg-raise", 3, 12],
      ] },
      { kind: "finisher", items: [["cable-seated-crunch", 3, 15]] },
    ],
  },
];

/* Flacht Blöcke zu einer Übungsliste ab — für Zählungen und Vorschau. */
export const flatItems = (routine) =>
  (routine.blocks || []).flatMap((b) => b.items);
