# Octopus Studio

A live full-stack repository studio. Log in, open a room, keep files, and leave commits.

![Node 22+](https://img.shields.io/badge/Node-22%2B-1f6a64?style=flat-square)
![Express](https://img.shields.io/badge/Express-one%20process-d85a3a?style=flat-square)
![SQLite](https://img.shields.io/badge/SQLite-one%20file-1b1714?style=flat-square)
![Demo login](https://img.shields.io/badge/demo%20login-demo%20%2F%20octopus-5c534b?style=flat-square)
![Live](https://img.shields.io/badge/live-octopus--studio.onrender.com-1f6a64?style=flat-square)

**Live studio:** [https://octopus-studio.onrender.com](https://octopus-studio.onrender.com)

**Release:** [v1.0.0](https://github.com/CodeCraftsmanSandeep/octopus-studio/releases/tag/v1.0.0)

Octopus Studio is a deployed full-stack app: Node.js, Express, SQLite, cookie sessions, and public or private rooms. The layout is a **desk** and a set of **rooms**. A cartoon developer octopus watches the cursor and reacts when you tap it. Visitors can walk through public rooms. Owners edit files and leave commits.

| Seeded demo | Count |
| --- | --- |
| Desks | 5 |
| Rooms | 7 (6 public, 1 private) |
| Files | 35 |
| Commits | 19 |
| JSON API routes | 14 |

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
| Log in | Username `demo`, password `octopus` |
| See a private room | After login, open `private-drafts` on the demo desk |
| Learn the studio | Follow the short tour, or skip it and reopen it with **How to use** |

The first start creates `data/octopus.db` and loads the demo desks.

## What you can do

- Create an account or log in
- Walk through public rooms without an account
- Open a repository, add files, edit them, and leave a commit
- Keep a private room that only the owner can see
- Preview Markdown, SVG, and HTML in the browser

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

One Node process serves the website and the JSON API. SQLite keeps the data in one file. The browser never talks to the database.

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
    Static --> API
    API --> Auth
  end

  DB[("SQLite data/octopus.db")]

  App -->|"HTTP"| Static
  App -->|"fetch /api"| API
  Auth -->|"SQL"| DB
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
  Browser->>Express: GET /api/repos?scope=public
  Express->>SQLite: Public rooms
  SQLite-->>Express: Room rows
  Express-->>Browser: JSON
  Browser-->>Person: Harbor, rail, and rooms
```

### Login, then save a file

```mermaid
sequenceDiagram
  actor Owner
  participant Browser
  participant Express
  participant SQLite

  Owner->>Browser: Log in as demo / octopus
  Browser->>Express: POST /api/login
  Express->>SQLite: Check scrypt hash
  Express->>SQLite: Store session token
  Express-->>Browser: Set HttpOnly cookie
  Owner->>Browser: Edit a file and save
  Browser->>Express: PUT /api/repos/:id/files/:fileId
  Express->>SQLite: Confirm owner
  Express->>SQLite: Write file text
  Express-->>Browser: Saved file
  Owner->>Browser: Leave a commit
  Browser->>Express: POST /api/repos/:id/commits
  Express->>SQLite: Store commit message
  Express-->>Browser: Room history
```

### Who can do what

```mermaid
flowchart LR
  Visitor["Visitor"] --> PublicRead["Read public rooms"]
  Visitor --> Login["Log in or sign up"]
  Login --> Desk["Open a personal desk"]
  Desk --> Create["Create a room"]
  Create --> Owner{"Owns this room?"}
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
| One process | `npm start` is enough to run the studio locally or on a host |
| SQLite | Anyone can clone the repo without Postgres or a connection string |
| Cookie sessions | The login token stays in an `HttpOnly` cookie named `octopus_session` |
| Public and private rooms | Visitors can read public rooms. Only the owner can edit or commit |
| Files in the database | Each file is a path plus text. Drawings and notes stay easy to preview |
| Demo catalog | Five desks load on start so a visitor has rooms to open |

The full design notes, access rules, and API list are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The same table layout is in [schema.sql](schema.sql).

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
├── server/          Login, rooms, files, and commits
├── docs/            Architecture notes
├── schema.sql       Table layout used by the app
├── data/            Local database, created on first start
├── package.json
└── README.md
```

## Host it

The live copy is [https://octopus-studio.onrender.com](https://octopus-studio.onrender.com). A push to `main` starts a new Render deploy.

Set `PORT` if the host asks for one, then run `npm start`. One process serves the website and the API. `render.yaml` is included for a Node host.

The free Render disk is temporary. A restart recreates the demo desks. Demo login stays `demo` / `octopus`.
