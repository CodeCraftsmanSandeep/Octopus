# Octopus Studio

A quieter home for the code you keep. Log in, open a room, keep files, and leave commits.

![Node 22+](https://img.shields.io/badge/Node-22%2B-1f6a64?style=flat-square)
![Express](https://img.shields.io/badge/Express-one%20process-d85a3a?style=flat-square)
![SQLite](https://img.shields.io/badge/SQLite-one%20file-1b1714?style=flat-square)
![Demo login](https://img.shields.io/badge/demo%20login-demo%20%2F%20octopus-5c534b?style=flat-square)
![Live](https://img.shields.io/badge/live-octopus--studio.onrender.com-1f6a64?style=flat-square)

**Live studio:** [https://octopus-studio.onrender.com](https://octopus-studio.onrender.com)

**Release:** [v1.0.0](https://github.com/CodeCraftsmanSandeep/Octopus/releases/tag/v1.0.0)

![Octopus Studio at a glance](docs/summary.png)

![Octopus Studio home](docs/home.png)

Octopus Studio is a small repository studio. The layout is a **desk** and a set of **rooms**. An interactive octopus watches the cursor and reacts when you tap it. Visitors can walk through public rooms. Owners edit files and leave commits.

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

![Login](docs/login.png)

![A public room](docs/room.png)

## Demo desks

All of these usernames use the password `octopus`.

| Username | Desk | Public room |
| --- | --- | --- |
| `demo` | Guest desk for trying the studio | `tide-notes` |
| `mira` | Studio sites and notes | `paper-lantern`, `ink-garden` |
| `arjun` | Coast and weather notes | `monsoon-map` |
| `lina` | Ceramics catalog | `kiln-notes` |
| `noah` | Small harbor game | `night-ferry` |

The seeded catalog has **5 desks**, **7 rooms**, **35 files**, and **19 commits**. `private-drafts` stays on the demo desk until someone logs in as `demo`.

## System design

One Node process serves the website and the JSON API. SQLite keeps the data in one file. The browser never talks to the database.

```mermaid
flowchart LR
  Browser["Browser<br/>public/"] -->|HTTP| Express["Express<br/>server/"]
  Express -->|SQL| SQLite["SQLite<br/>data/octopus.db"]
```

![Octopus Studio architecture](docs/architecture.png)

| Decision | Why it is here |
| --- | --- |
| One process | `npm start` is enough to run the studio locally or on a host |
| SQLite | Anyone can clone the repo without Postgres or a connection string |
| Cookie sessions | The login token stays in an `HttpOnly` cookie named `octopus_session` |
| Public and private rooms | Visitors can read public rooms. Only the owner can edit or commit |
| Files in the database | Each file is a path plus text. Drawings and notes stay easy to preview |
| Demo catalog | Five desks load on start so a visitor has rooms to open |

![Request flow](docs/request-flow.png)

![Who can do what](docs/access.png)

The full design notes, access rules, and API list are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Schema

Five tables: people, sessions, rooms, files, and commits.

![Octopus Studio schema](docs/schema.png)

The same layout is in [schema.sql](schema.sql).

## Run locally

```bash
npm install
npm start
```

Then open [http://localhost:4173](http://localhost:4173).

## Project layout

```text
Octopus/
├── public/          Pages, styles, demo drawings, and the interactive octopus
├── server/          Login, rooms, files, and commits
├── docs/            Screenshots, diagrams, and architecture notes
├── schema.sql       Table layout used by the app
├── data/            Local database, created on first start
├── package.json
└── README.md
```

## Host it

The live copy is [https://octopus-studio.onrender.com](https://octopus-studio.onrender.com). A push to `main` should start a new Render deploy.

Set `PORT` if the host asks for one, then run `npm start`. One process serves the website and the API. `render.yaml` is included for a Node host.

The free Render disk is temporary. A restart recreates the demo desks. Demo login stays `demo` / `octopus`.
