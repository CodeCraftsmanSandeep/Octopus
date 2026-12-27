# Octopus Studio

GitHub is code first. Octopus Studio is design and AI first. A room starts from a product brief, a system design, and agentic workflows. Code is generated or attached after that design.

![Node 22+](https://img.shields.io/badge/Node-22%2B-1f6a64?style=flat-square)
![Express](https://img.shields.io/badge/Express-one%20process-d85a3a?style=flat-square)
![SQLite](https://img.shields.io/badge/SQLite-one%20file-1b1714?style=flat-square)
![Demo login](https://img.shields.io/badge/demo%20login-demo%20%2F%20octopus-5c534b?style=flat-square)
![Live](https://img.shields.io/badge/live-octopus--studio.onrender.com-1f6a64?style=flat-square)

**Live studio:** [https://octopus-studio.onrender.com](https://octopus-studio.onrender.com)

**Release:** [v1.0.0](https://github.com/CodeCraftsmanSandeep/octopus-studio/releases/tag/v1.0.0)

| | GitHub | Octopus Studio |
| --- | --- | --- |
| Starts from | Repository and source files | Product brief, rooms, agent files, and workflows |
| First artifact | Code | `design/brief.md` and `design/system.md` |
| Next step | More code | Design, build, and review workflows |
| Code | First | Second |

After login, the top of the studio repeats that difference. A person still reviews files, edits them, and leaves commits. The design comes first. The code follows. This is not a fully no-code product.

| Seeded demo | Count |
| --- | --- |
| Desks | 5 |
| Rooms | 7 (6 public, 1 private) |
| Files | 63 |
| Commits | 26 |
| JSON API routes | 17 |

## Try it in 30 seconds

Open [https://octopus-studio.onrender.com](https://octopus-studio.onrender.com). The free host can take a minute to wake if it has been idle.

Or run it locally. Needs Node.js 22 or newer.

```bash
npm install
npm start
```

Open [http://localhost:4173](http://localhost:4173).

| Try this | How |
| --- | --- |
| Look around | Open **Explore** and walk into `paper-lantern` or `tide-notes` |
| Read the design | In a room, open `design/brief.md`, then `design/system.md` |
| Log in | Username `demo`, password `octopus`. The top of the desk explains GitHub vs Octopus |
| Run a workflow | Log in, open `tide-notes`, then run Design, Build, or Review |
| See a private room | After login, open `private-drafts` on the demo desk |

The first start creates `data/octopus.db` and loads the demo desks.

## What you can do

- Create an account or log in
- See the GitHub vs Octopus difference at the top of the login page and every signed-in page
- Walk through public rooms without an account
- Open a product room that already has a brief, system design, and agent workflows
- Run the Design, Build, and Review workflows
- Edit files, preview Markdown diagrams, and leave a commit
- Keep a private room that only the owner can see

| Workflow | What it does |
| --- | --- |
| Design | Reads the brief and writes the system design and agent notes |
| Build | Reads the system design and writes starter files |
| Review | Checks the room and writes `agents/review.md` |

The studio agents run inside this room. They do not call an outside model.

## Demo desks

All of these usernames use the password `octopus`.

| Username | Desk | Public room |
| --- | --- | --- |
| `demo` | Guest desk for trying the studio | `tide-notes` |
| `mira` | Studio sites and notes | `paper-lantern`, `ink-garden` |
| `arjun` | Coast and weather notes | `monsoon-map` |
| `lina` | Ceramics catalog | `kiln-notes` |
| `noah` | Small harbor game | `night-ferry` |

`private-drafts` stays on the demo desk until someone logs in as `demo`.

## System design

A room is a product, not a file dump. The owner writes the brief. Studio agents run design, build, and review workflows. Starter files and commits come after the design is on the desk.

### Product flow

```mermaid
flowchart LR
  Brief["Product brief"] --> Design["Design workflow"]
  Design --> System["System design"]
  System --> Build["Build workflow"]
  Build --> Files["Starter files"]
  Files --> Review["Review workflow"]
  Review --> Commit["Owner commit"]
```

### Design-first room

```mermaid
flowchart TB
  Person["Visitor or owner"] --> Room["Octopus Studio room"]
  Room --> BriefFile["design/brief.md"]
  Room --> SystemFile["design/system.md"]
  Room --> WorkflowFile["agents/workflows.md"]
  Owner["Owner"] --> Run["Run Design, Build, or Review"]
  Run --> Agent["server/design-agent.js"]
  Agent --> BriefFile
  Agent --> SystemFile
  Agent --> WorkflowFile
  Agent --> Starter["src starter files"]
  Agent --> ReviewFile["agents/review.md"]
```

### Agent workflows

```mermaid
sequenceDiagram
  actor Owner
  participant Browser
  participant Express
  participant Agent
  participant SQLite

  Owner->>Browser: Run Design, Build, or Review
  Browser->>Express: POST /api/repos/:id/workflows/:workflowId
  Express->>SQLite: Confirm owner and read files
  Express->>Agent: Run the chosen workflow
  Agent-->>Express: Design, starter, or review files
  Express->>SQLite: Write changed files
  Express->>SQLite: Store a workflow commit
  Express-->>Browser: Open the file that workflow wrote
```

### Studio map

```mermaid
flowchart TB
  subgraph Browser["Browser"]
    UI["public/index.html"]
    App["app.js studio pages"]
    Octo["octopus.js cartoon octopus"]
    UI --> App
    UI --> Octo
  end

  subgraph Server["One Node process"]
    Static["Express static files"]
    API["JSON API /api"]
    Auth["Cookie session octopus_session"]
    Agent["Studio agents"]
    Static --> API
    API --> Auth
    API --> Agent
  end

  DB[("SQLite data/octopus.db")]

  App -->|"HTTP"| Static
  App -->|"fetch /api"| API
  Auth -->|"SQL"| DB
  Agent -->|"SQL"| DB
```

### Page load

```mermaid
sequenceDiagram
  actor Person
  participant Browser
  participant Express
  participant SQLite

  Person->>Browser: Open / or /r/2
  Browser->>Express: GET page
  Express-->>Browser: public/index.html
  Browser->>Express: GET /api/me
  Express->>SQLite: Read octopus_session
  SQLite-->>Express: User or none
  Express-->>Browser: Current user
  Browser->>Express: GET /api/repos/:id
  Express->>SQLite: Room, design files, commits
  SQLite-->>Express: JSON
  Express-->>Browser: Room page opens on the brief
```

### Who can do what

```mermaid
flowchart LR
  Visitor["Visitor"] --> PublicRead["Read public briefs and designs"]
  Visitor --> Login["Log in or sign up"]
  Login --> Desk["Open a personal desk"]
  Desk --> Create["Open a product room"]
  Create --> Owner{"Owns this room?"}
  Owner -->|Yes| Pipeline["Run agent workflows"]
  Owner -->|Yes| Edit["Edit files and commit"]
  Owner -->|Yes| Private["Open a private room"]
  Owner -->|No| ReadOnly["Read if the room is public"]
  Visitor --> Hidden["Private room stays not found"]
```

### Data

```mermaid
erDiagram
  users ||--o{ sessions : "logs in with"
  users ||--o{ repos : owns
  users ||--o{ commits : writes
  repos ||--o{ files : holds
  repos ||--o{ commits : records

  users {
    int id PK
    string username
    string name
    string email
    string password_hash
    string bio
  }

  sessions {
    string token PK
    int user_id FK
  }

  repos {
    int id PK
    int owner_id FK
    string name
    int is_public
  }

  files {
    int id PK
    int repo_id FK
    string path
    string content
  }

  commits {
    int id PK
    int repo_id FK
    int author_id FK
    string message
  }
```

### From a push to the live studio

```mermaid
flowchart LR
  Dev["Local commit"] --> Push["git push origin main"]
  Push --> GitHub["GitHub CodeCraftsmanSandeep/octopus-studio"]
  GitHub --> Render["Render octopus-studio"]
  Render --> Live["https://octopus-studio.onrender.com"]
```

| Decision | Why it is here |
| --- | --- |
| Design files first | A new room opens on the brief, not on source code |
| Studio agents | Design, Build, and Review are real and inspectable. They do not pretend to be a hosted model |
| One process | `npm start` is enough to run the studio locally or on a host |
| SQLite | Anyone can clone the repo without Postgres or a connection string |
| Cookie sessions | The login token stays in an `HttpOnly` cookie named `octopus_session` |
| Public and private rooms | Visitors can read public rooms. Only the owner can run workflows or edit |
| Files in the database | Briefs, diagrams, and starter files stay easy to preview |

The product notes are in [docs/PRODUCT.md](docs/PRODUCT.md). The runtime design is in [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The table layout is in [schema.sql](schema.sql).

## Run locally

```bash
npm install
npm start
```

Then open [http://localhost:4173](http://localhost:4173).

## Project layout

```text
octopus-studio/
├── public/          Pages, styles, demo drawings, and the interactive octopus
├── server/          Login, rooms, studio agents, files, and commits
├── docs/            Product notes and system design
├── schema.sql       Table layout used by the app
├── data/            Local database, created on first start
├── package.json
└── README.md
```

## Host it

The live copy is [https://octopus-studio.onrender.com](https://octopus-studio.onrender.com). A push to `main` starts a new Render deploy.

Set `PORT` if the host asks for one, then run `npm start`. One process serves the website and the API. `render.yaml` is included for a Node host.

The free Render disk is temporary. A restart recreates the demo desks. Demo login stays `demo` / `octopus`.
