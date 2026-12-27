# Octopus Studio system design

This note is the design of the studio itself: product flow, agent workflows, runtime, access, and data.

## Purpose

Octopus Studio is design and AI first. GitHub is code first. Each room starts from design artifacts and agent workflows. The runtime is still a small full-stack app: one Node process, a JSON API, cookie sessions, and SQLite.

## Product architecture

```mermaid
flowchart TB
  Desk["Personal desk"] --> Room["Product room"]
  Room --> Brief["design/brief.md"]
  Room --> System["design/system.md"]
  Room --> AgentFile["agents/workflows.md"]
  Room --> Code["Starter and product files"]
  Owner["Owner"] --> Workflow["POST /api/repos/:id/workflows/:id"]
  Workflow --> Agent["Studio agents"]
  Agent --> Brief
  Agent --> System
  Agent --> AgentFile
  Agent --> Code
```

| Artifact | Role |
| --- | --- |
| `design/brief.md` | Product problem, user, and first outcome |
| `design/system.md` | Diagrams, decisions, and limits for that room |
| `agents/workflows.md` | Design, build, and review workflows |
| `agents/review.md` | Review written by the review workflow |
| Other files | Code, notes, drawings, and data that follow the design |

## Agentic workflows

```mermaid
sequenceDiagram
  actor Owner
  participant UI
  participant API
  participant Agent
  participant DB

  Owner->>UI: Run Design, Build, or Review
  UI->>API: POST /api/repos/:id/workflows/:workflowId
  API->>DB: Load room files
  API->>Agent: runWorkflow(id, files, room)
  Agent-->>API: Updated design, starter, or review files
  API->>DB: Write changed files and a commit
  API-->>UI: Open the file that workflow wrote
```

The design workflow reads `design/brief.md` and writes the system design. The build workflow writes starter files after that design exists. The review workflow checks the room and writes `agents/review.md`.

## Runtime architecture

```mermaid
flowchart TB
  subgraph Browser["Browser"]
    UI["public/index.html"]
    App["app.js studio pages"]
    Mermaid["Mermaid diagram preview"]
    Octo["octopus.js cartoon octopus"]
    UI --> App
    App --> Mermaid
    UI --> Octo
  end

  subgraph Server["One Node process"]
    Static["Express static files"]
    API["JSON API /api"]
    Auth["Cookie session octopus_session"]
    Agent["server/design-agent.js"]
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

## Access

```mermaid
flowchart LR
  Visitor["Visitor"] --> Read["Read public rooms"]
  Visitor --> Login["Log in"]
  Login --> Owner{"Owns this room?"}
  Owner -->|Yes| Run["Run workflows, edit, commit"]
  Owner -->|No| PublicOnly["Read if public"]
  Visitor --> Hidden["Private room stays not found"]
```

## Data

```mermaid
erDiagram
  users ||--o{ sessions : "logs in with"
  users ||--o{ repos : owns
  users ||--o{ commits : writes
  repos ||--o{ files : holds
  repos ||--o{ commits : records
```

Design artifacts are files in the same `files` table. The path tells the studio whether a file is a brief, a system design, an agent note, or code.

## Decisions

| Decision | Why |
| --- | --- |
| Brief before code | The room should show the product shape first |
| Studio agents | Design, Build, and Review can be read, run, and reviewed without a hidden model call |
| Mermaid in Markdown | System diagrams stay in the design files and in this repo |
| One process and SQLite | The studio stays easy to clone and host |
| Cookie sessions | Login stays on the same origin as the studio |

## Limits

- One owner per room.
- The studio agents do not call an outside model.
- Files are text.
- The free Render disk is temporary. A restart recreates the demo desks.
