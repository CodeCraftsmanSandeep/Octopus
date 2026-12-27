// Demo people and rooms loaded on first start.
const fs = require("fs");
const path = require("path");
const { systemDesign, pipelineDoc, workflowsDoc } = require("./design-agent");

function svg(name) {
  return fs.readFileSync(path.join(__dirname, "..", "public", "demo", name), "utf8");
}

function daysAgo(days, hours = 0) {
  return new Date(Date.now() - ((days * 24 + hours) * 60 * 60 * 1000)).toISOString();
}

const people = [
  {
    username: "demo",
    name: "Demo Sailor",
    email: "demo@octopus.local",
    bio: "A guest desk for trying Octopus Studio.",
  },
  {
    username: "mira",
    name: "Mira Chen",
    email: "mira@octopus.local",
    bio: "Writes small studio sites and keeps the notes tidy.",
  },
  {
    username: "arjun",
    name: "Arjun Patel",
    email: "arjun@octopus.local",
    bio: "Collects rain, tide, and wind readings from one coast.",
  },
  {
    username: "lina",
    name: "Lina Okonkwo",
    email: "lina@octopus.local",
    bio: "Keeps a ceramics catalog with glazes, shelves, and firing days.",
  },
  {
    username: "noah",
    name: "Noah Berg",
    email: "noah@octopus.local",
    bio: "Builds small harbor games and draws the night scenes himself.",
  },
];

function withDesign(repo, briefBody) {
  const brief = `# ${repo.name}

${briefBody.trim()}
`;
  const files = {
    "design/brief.md": brief,
    "design/system.md": systemDesign(repo, brief),
    "agents/pipeline.md": pipelineDoc(repo),
    "agents/workflows.md": workflowsDoc(repo),
    ...repo.files,
  };
  files["README.md"] = `${repo.files["README.md"].trim()}

## Design first

Start with \`design/brief.md\`, then \`design/system.md\`. The agent workflows are in \`agents/workflows.md\`.
`;
  return {
    ...repo,
    files,
    commits: [["Write the product brief and system design", repo.commits[0][1] + 1], ...repo.commits],
  };
}

function repos() {
  return [
    withDesign(
    {
      owner: "mira",
      name: "paper-lantern",
      description: "A quiet static site for studio writing, with pages, styles, and drawings.",
      is_public: 1,
      cover: "/demo/lantern-cover.svg",
      files: {
        "README.md": `# Paper Lantern

![Paper Lantern cover](/demo/lantern-cover.svg)

A one-room studio journal. Open the site files, then walk through the notes.

## Layout

- \`index.html\` and \`styles.css\` make the public page
- \`notes/\` holds weekly writing
- \`assets/\` holds the lantern drawing

## Try this

Open \`index.html\`, then \`notes/week-03.md\`.
`,
        "index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Paper Lantern</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <main>
      <p class="kicker">Studio journal</p>
      <h1>Tonight's note</h1>
      <p>Write slowly. Leave the lamp on.</p>
    </main>
  </body>
</html>
`,
        "styles.css": `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #1b1714;
  color: #f6f0e6;
  font-family: Georgia, serif;
}
.kicker { letter-spacing: 0.16em; text-transform: uppercase; color: #f0b27a; }
`,
        "notes/week-03.md": `# Week 03

The lantern study is finished. Next I want a quieter type scale and a warmer paper color.
`,
        "assets/cover.svg": svg("lantern-cover.svg"),
        "assets/lantern.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
  <rect width="320" height="320" fill="#1b1714"/>
  <path d="M160 36c0 54 40 74 40 128 0 36-18 60-40 60s-40-24-40-60c0-54 40-74 40-128z" fill="#f0b27a"/>
  <rect x="148" y="22" width="24" height="16" rx="4" fill="#f6f0e6"/>
</svg>
`,
      },
      commits: [
        ["Open the studio journal", 18],
        ["Add the lantern drawing", 12],
        ["Write the week 03 note", 4],
      ],
    },
    `Paper Lantern is a one-room studio journal.

## Who it is for

A reader who wants tonight's note, the lantern drawing, and the weekly writing without hunting through source files first.

## What success looks like

The public page, the week 03 note, and the lantern drawing follow one quiet journal design.
`
    ),
    withDesign(
    {
      owner: "mira",
      name: "ink-garden",
      description: "Sketches, plant labels, and growing notes from a small ink garden.",
      is_public: 1,
      cover: "/demo/garden-cover.svg",
      files: {
        "README.md": `# Ink Garden

![Ink Garden cover](/demo/garden-cover.svg)

A sketchbook for plants that only exist on paper.

## Folders

- \`labels/\` short plant cards
- \`sketches/\` drawings
- \`notes/soil.md\` growing notes
`,
        "labels/fern.md": `# Paper fern

Keep the stem thin. Leave more empty paper around the leaves.
`,
        "labels/ember-bloom.md": `# Ember bloom

One coral flower is enough. Do not add a second bloom.
`,
        "sketches/cover.svg": svg("garden-cover.svg"),
        "notes/soil.md": `# Soil notes

The page should feel dry. Use less wash near the labels.
`,
      },
      commits: [
        ["Start the ink garden", 21],
        ["Add plant labels", 9],
        ["File the soil notes", 2],
      ],
    },
    `Ink Garden is a paper sketchbook for plants that only exist as drawings.

## Who it is for

A visitor who wants plant labels, sketches, and soil notes in one garden room.

## What success looks like

Each plant has a label, a drawing, and a short growing note that match the same dry-paper design.
`
    ),
    withDesign(
    {
      owner: "arjun",
      name: "monsoon-map",
      description: "Rain, tide, and wind notes for one coastline, with maps and weekly tables.",
      is_public: 1,
      cover: "/demo/monsoon-cover.svg",
      files: {
        "README.md": `# Monsoon Map

![Monsoon Map cover](/demo/monsoon-cover.svg)

A field notebook for one coast during the wet weeks.

## Structure

- \`maps/coast.svg\` the working map
- \`data/rainfall.csv\` daily totals
- \`notes/week-28.md\` the latest reading
`,
        "maps/coast.svg": svg("monsoon-cover.svg"),
        "data/rainfall.csv": `day,rain_mm,tide_m,wind_kph
Mon,18,1.4,22
Tue,31,1.7,28
Wed,12,1.3,16
Thu,44,1.9,33
Fri,9,1.2,14
`,
        "notes/week-28.md": `# Week 28

Thursday was the heavy day. The north jetty stayed closed until evening.
`,
        "src/summary.js": `export function wettestDay(rows) {
  return rows.reduce((best, row) => (row.rain_mm > best.rain_mm ? row : best));
}
`,
      },
      commits: [
        ["Open the monsoon notebook", 16],
        ["Add the coast map", 11],
        ["Record week 28", 3],
      ],
    },
    `Monsoon Map is a field notebook for one coast during the wet weeks.

## Who it is for

A person who needs rain, tide, and wind readings next to the working map.

## What success looks like

The coast map, the rainfall table, and the week 28 note describe the same coastline.
`
    ),
    withDesign(
    {
      owner: "lina",
      name: "kiln-notes",
      description: "A ceramics catalog with bowl drawings, glaze notes, and firing days.",
      is_public: 1,
      cover: "/demo/kiln-cover.svg",
      files: {
        "README.md": `# Kiln Notes

![Kiln Notes cover](/demo/kiln-cover.svg)

A studio catalog. Each bowl has a drawing, a glaze, and a shelf.

## Walk through

1. Open \`assets/cover.svg\`
2. Read \`pieces/ember-bowl.md\`
3. Check \`firings/june.md\`
`,
        "assets/cover.svg": svg("kiln-cover.svg"),
        "pieces/ember-bowl.md": `# Ember bowl

- Clay: speckled stoneware
- Glaze: iron red
- Shelf: left, second row
`,
        "pieces/tide-cup.md": `# Tide cup

- Clay: porcelain
- Glaze: sea green
- Shelf: middle
`,
        "glazes/iron-red.md": `# Iron red

Fire to cone 6. Cool slowly or the rim stays dull.
`,
        "firings/june.md": `# June firing

Loaded 14 pieces. Two bowls kept for the shop shelf.
`,
      },
      commits: [
        ["Start the kiln catalog", 24],
        ["Add bowl cards", 14],
        ["Record the June firing", 5],
      ],
    },
    `Kiln Notes is a ceramics catalog for a small studio shop.

## Who it is for

A visitor who wants each bowl's drawing, glaze, and shelf before opening the firing log.

## What success looks like

Every piece card, glaze note, and firing day follows one catalog design.
`
    ),
    withDesign(
    {
      owner: "noah",
      name: "night-ferry",
      description: "A small harbor game with night scenes, a ferry sprite, and dock levels.",
      is_public: 1,
      cover: "/demo/ferry-cover.svg",
      files: {
        "README.md": `# Night Ferry

![Night Ferry cover](/demo/ferry-cover.svg)

A quiet harbor game. The ferry moves between two docks after dusk.

## Structure

- \`src/ferry.js\` movement
- \`assets/\` night drawings
- \`levels/dock.json\` the first harbor
`,
        "src/ferry.js": `export function moveFerry(x, speed, width) {
  const next = x + speed;
  return next > width ? 0 : next;
}
`,
        "src/lights.js": `export const harborLights = ["dock", "cabin", "buoy"];
`,
        "assets/cover.svg": svg("ferry-cover.svg"),
        "assets/ferry.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
  <rect width="320" height="180" fill="#121820"/>
  <path d="M60 110h160l24 28H42z" fill="#d85a3a"/>
  <rect x="92" y="78" width="90" height="32" rx="6" fill="#f6f0e6"/>
</svg>
`,
        "levels/dock.json": `{
  "name": "east-dock",
  "width": 960,
  "ferryStart": 120,
  "lights": 3
}
`,
      },
      commits: [
        ["Open the night ferry sketch", 19],
        ["Draw the ferry sprite", 8],
        ["Add the east dock level", 1],
      ],
    },
    `Night Ferry is a quiet harbor game. The ferry moves between two docks after dusk.

## Who it is for

A player who wants a small night scene, a ferry, and one dock level.

## What success looks like

Movement, lights, drawings, and the east dock level follow one harbor-game design.
`
    ),
    withDesign(
    {
      owner: "demo",
      name: "tide-notes",
      description: "Field notes for a coastal sensor kit, with readings, drawings, and weekly logs.",
      is_public: 1,
      cover: "/demo/tide-cover.svg",
      files: {
        "README.md": `# Tide Notes

![Tide Notes cover](/demo/tide-cover.svg)

Daily readings from a harbor sensor kit.

## Structure

- \`data/readings.csv\` the latest table
- \`assets/cover.svg\` the kit drawing
- \`notes/week-12.md\` the field log
`,
        "data/readings.csv": `day,tide_m,wind_kph,battery
Mon,1.2,14,86
Tue,1.4,11,81
Wed,1.1,18,77
Thu,1.6,21,72
`,
        "assets/cover.svg": svg("tide-cover.svg"),
        "notes/week-12.md": `# Week 12

The Thursday tide was higher than the mark on the post. Battery is still fine.
`,
        "src/parse-readings.js": `export function averageTide(rows) {
  return rows.reduce((sum, row) => sum + row.tide_m, 0) / rows.length;
}
`,
      },
      commits: [
        ["Start the harbor notes", 15],
        ["Add the sensor drawing", 7],
        ["Log the week 12 readings", 1],
      ],
    },
    `Tide Notes is a field log for a harbor sensor kit.

## Who it is for

A person who wants daily tide, wind, and battery readings with a short weekly note.

## What success looks like

The readings table, the kit drawing, and the week 12 log describe the same harbor kit.
`
    ),
    withDesign(
    {
      owner: "demo",
      name: "private-drafts",
      description: "Unpublished sketches. Visible only after login as demo.",
      is_public: 0,
      cover: "",
      files: {
        "README.md": `# Private drafts

These notes stay on the demo desk until they are ready.
`,
        "ideas/ferry-lights.md": `# Ferry lights

Try a slower blink on the far buoy.
`,
      },
      commits: [
        ["Keep the first private sketch", 6],
      ],
    },
    `Private drafts hold unpublished sketches on the demo desk.

## Who it is for

The owner, after login. Visitors should not see this room.

## What success looks like

The ferry-light idea stays private until the owner is ready to open it.
`
    ),
  ];
}

module.exports = {
  people,
  repos,
  daysAgo,
};
