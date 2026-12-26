# Octopus Studio system design

This note records the design of the current studio: what each part does, why those choices were made, and how a request moves through the system.

## Purpose

Octopus Studio is a small repository studio. A person logs in, opens rooms, keeps files, and leaves commits. The layout is a desk and a set of rooms, not a GitHub-style file dump.

The browser UI is a single-page studio: Harbor, Explore, a personal desk, room pages, and login. A cartoon developer octopus in `public/octopus.js` watches the cursor and reacts when tapped.

## High-level architecture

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

| Part | Role |
| --- | --- |
| `public/` | Browser UI: pages, styles, demo drawings, interactive octopus |
| `public/app.js` | Studio pages, tour, and API calls |
| `public/octopus.js` | Cartoon octopus that follows the cursor |
| `server/index.js` | HTTP routes for login, rooms, files, and commits |
| `server/db.js` | SQLite setup, password hashing, demo seed |
| `server/demo-catalog.js` | Demo people and rooms |
| `data/octopus.db` | Local database, created on first start |
| `schema.sql` | Same table layout, kept as documentation |

The browser is a single-page app. Express serves the static files and a JSON API from one process. SQLite stores the data in one file.

## Design decisions

### One process

The website and the API run in the same Node process. That keeps local start and hosting simple: `npm start` is enough. A separate frontend server or database process is not required.

### SQLite instead of a separate database server

The studio uses Node's built-in `node:sqlite` module and writes `data/octopus.db`. This choice favors a repository that anyone can clone and run. It does not need Postgres, a connection string, or a hosted database for the demo.

The tradeoff is scale. SQLite is a good fit for a studio demo and a small hosted instance. It is not a multi-server database.

### Cookie sessions

After login or signup, the server creates a random session token, stores it in `sessions`, and sets an `HttpOnly` cookie named `octopus_session`. Later API calls send that cookie. The browser JavaScript does not read the token.

Passwords are stored as scrypt hashes with a random salt. The raw password is never saved.

### Public and private rooms

A room is public or private.

- Anyone can read a public room.
- Only the owner can read a private room.
- Only the owner can add files, save edits, or leave commits.

A missing room and a private room the visitor cannot see both return "not found". That avoids confirming that a private room exists.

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

### Files live in the database

Each file is a row with a path and text content. The studio is built for notes, drawings, and small source files. SVG, Markdown, and HTML can be previewed in the browser. Binary uploads are out of scope.

A commit is a message on a room. It records that the owner marked the current files as a saved point. It is not a full Git object store.

### Demo catalog

On start, the server inserts or refreshes five demo desks: `demo`, `mira`, `arjun`, `lina`, and `noah`. All of them use the password `octopus`. This gives a visitor public rooms to open before creating an account.

### First-login tour

After login, the studio can show a short tour. Skip stores `octopus_guide_<username>=done` in `localStorage`. **How to use** starts the tour again. The tour is a browser concern; the server does not store it.

## Request flow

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
  Express->>SQLite: Check room visibility
  SQLite-->>Express: Room, files, commits
  Express-->>Browser: JSON
  Browser-->>Person: Room page
```

1. The browser asks for a page such as `/` or `/r/2`.
2. Express returns `public/index.html`. Other unknown paths also fall back to that file so the studio UI can route them.
3. `app.js` calls `/api/me` and the page API, for example `/api/repos/2`.
4. The server reads the session cookie, checks room visibility, and returns JSON.
5. Saving a file or leaving a commit requires a logged-in owner.

```mermaid
sequenceDiagram
  actor Owner
  participant Browser
  participant Express
  participant SQLite

  Owner->>Browser: Log in
  Browser->>Express: POST /api/login
  Express->>SQLite: Check scrypt hash
  Express->>SQLite: Store session token
  Express-->>Browser: Set HttpOnly cookie
  Owner->>Browser: Save a file
  Browser->>Express: PUT /api/repos/:id/files/:fileId
  Express->>SQLite: Confirm owner and write text
  Express-->>Browser: Saved file
```

## Data model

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
    string password_hash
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

| Table | What it stores |
| --- | --- |
| `users` | Account, profile, password hash |
| `sessions` | Login tokens |
| `repos` | Rooms owned by one person |
| `files` | Path and text content inside a room |
| `commits` | Messages left on a room |

See [schema.sql](../schema.sql) for the table definitions.

## API

| Method | Path | Who | Result |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Anyone | Process check |
| `GET` | `/api/me` | Anyone | Current user or `null` |
| `POST` | `/api/signup` | Anyone | Create account and session |
| `POST` | `/api/login` | Anyone | Create session |
| `POST` | `/api/logout` | Anyone | Clear session |
| `GET` | `/api/people` | Anyone | Demo desks |
| `GET` | `/api/repos?scope=public` | Anyone | Public rooms |
| `GET` | `/api/repos?scope=mine` | Logged in | Owner's rooms |
| `POST` | `/api/repos` | Logged in | Create a room |
| `GET` | `/api/repos/:id` | Visible room | Room, files, commits |
| `GET` | `/api/repos/:id/files/:fileId` | Visible room | One file |
| `POST` | `/api/repos/:id/files` | Owner | Add a file |
| `PUT` | `/api/repos/:id/files/:fileId` | Owner | Save a file |
| `POST` | `/api/repos/:id/commits` | Owner | Leave a commit |
| `GET` | `/api/users/:username` | Anyone | Profile and visible rooms |

## Hosting flow

```mermaid
flowchart LR
  Dev["Local commit"] --> Push["git push origin main"]
  Push --> GitHub["GitHub repository"]
  GitHub --> Render["Render web service"]
  Render --> Live["Live studio URL"]
```

## Limits

- One owner per room. There are no collaborators or forks.
- Files are text. Large binary assets are not stored.
- The demo password is public on purpose, so people can try the studio.
- `data/` is local runtime state and is not committed.
- The free Render disk is temporary. A restart recreates the demo desks.
