# Octopus Studio product notes

Octopus Studio is a design and AI first product studio. A person opens a room to shape a product, then runs agent workflows, then attaches code.

## Positioning

GitHub: code first.

Octopus Studio: design and AI first, with code generated or attached after the design.

After login, the top of the studio shows this difference. The studio is not fully no-code. A user still reviews files, edits them, and leaves commits. Shipping a working product still needs that review.

## What a room holds

Every new room starts with:

1. `design/brief.md` — the problem, the user, and the first outcome
2. `design/system.md` — product flow, runtime, and decisions
3. `agents/workflows.md` — the agentic workflows for the room
4. `agents/pipeline.md` — the order those workflows should run
5. `README.md` — a short pointer to those design files

Code files can be added after the design is on the desk.

## Design-first flow

```mermaid
flowchart LR
  Open["Open a room"] --> Brief["Write the brief"]
  Brief --> Design["Design workflow"]
  Design --> Build["Build workflow"]
  Build --> Review["Review workflow"]
  Review --> Commit["Leave a commit"]
```

## Agentic workflows

| Workflow | Reads | Writes |
| --- | --- | --- |
| Design | `design/brief.md` | System design, pipeline notes, workflow file |
| Build | System design | `src/product.js` and `src/architecture.md` |
| Review | Room files | `agents/review.md` |

The owner runs a workflow in the room. The server calls `server/design-agent.js`, writes the artifacts, and records a commit.

## Honest limits

- The studio agents are local and deterministic. They do not call an outside model.
- The owner still edits and commits.
- Visitors can read public rooms. They cannot run the workflows.
- Private rooms stay hidden.
