// Studio agents: design, build, and review workflows for a product room.
// These workflows are local and deterministic. They do not call an outside model.

const WORKFLOWS = [
  {
    id: "design",
    name: "Design workflow",
    summary: "Read the brief and write the system design plus agent notes.",
    writes: ["design/brief.md", "design/system.md", "agents/pipeline.md", "agents/workflows.md"],
  },
  {
    id: "build",
    name: "Build workflow",
    summary: "Read the system design and write starter files after the design exists.",
    writes: ["src/product.js", "src/architecture.md"],
  },
  {
    id: "review",
    name: "Review workflow",
    summary: "Check the room and write a review the owner can act on.",
    writes: ["agents/review.md"],
  },
];

function firstLine(text, fallback) {
  const line = String(text || "")
    .split("\n")
    .map((item) => item.replace(/^#+\s*/, "").trim())
    .find(Boolean);
  return line || fallback;
}

function briefFromFiles(files, repo) {
  const brief = files.find((file) => file.path === "design/brief.md");
  if (brief && brief.content.trim()) return brief.content;
  return `# ${repo.name}

${repo.description || "A new product room in Octopus Studio."}

## Who it is for

A person who wants the product shape before the code.

## What success looks like

The room has a brief, a system design, agent workflows, and files that follow that design.
`;
}

function systemDesign(repo, brief) {
  const title = firstLine(brief, repo.name);
  const purpose = repo.description || "Turn a product brief into a working room.";
  return `# ${title} system design

${purpose}

This room starts from product design and AI workflows. Code is attached after the brief and the system shape are clear.

## Product flow

\`\`\`mermaid
flowchart LR
  Brief["Product brief"] --> Design["Design workflow"]
  Design --> System["System design"]
  System --> Build["Build workflow"]
  Build --> Files["Starter files"]
  Files --> Review["Review workflow"]
  Review --> Commit["Owner commit"]
\`\`\`

## Runtime

\`\`\`mermaid
flowchart TB
  Person["Visitor or owner"] --> Studio["Octopus Studio room"]
  Studio --> BriefFile["design/brief.md"]
  Studio --> SystemFile["design/system.md"]
  Studio --> Workflows["agents/workflows.md"]
  Workflows --> DesignAgent["Design workflow"]
  Workflows --> BuildAgent["Build workflow"]
  Workflows --> ReviewAgent["Review workflow"]
  DesignAgent --> SystemFile
  BuildAgent --> Starter["src starter files"]
  ReviewAgent --> ReviewFile["agents/review.md"]
\`\`\`

## Decisions

| Decision | Why |
| --- | --- |
| Brief first | The product problem is written before implementation files |
| System design second | The room records parts, flow, and limits before code grows |
| Agent workflows third | Design, build, and review agents write the next artifacts |
| Code last | Starter files follow the design. They are not the starting point |

## Limits

- The studio agents run inside this room. They do not call an outside model.
- The owner reviews every file before leaving a commit.
- Private rooms stay hidden from visitors.
`;
}

function pipelineDoc(repo) {
  return `# ${repo.name} agent pipeline

This room uses agentic workflows. GitHub starts from code. This room starts from design.

## Steps

1. Read \`design/brief.md\`
2. Run the design workflow to write \`design/system.md\`
3. Run the build workflow to add starter files
4. Run the review workflow and leave the review to the owner

## Run

The owner can run Design, Build, or Review in the room. Each workflow updates files and records a commit.
`;
}

function workflowsDoc(repo) {
  return `# ${repo.name} agentic workflows

These are the studio agents for this room.

## Design workflow

Reads \`design/brief.md\` and writes the system design and pipeline notes.

## Build workflow

Reads the system design and writes starter files under \`src/\`.

## Review workflow

Checks the brief, design, workflows, and starter files, then writes \`agents/review.md\`.

## Order

Design, then build, then review. The owner still edits files and leaves commits.
`;
}

function starterFiles(name, description) {
  const repo = { name, description };
  const brief = `# ${name}

${description || "A new product room. Write the problem, the user, and the first outcome here."}

## Who it is for

Describe the person who will use this product.

## What success looks like

Describe the first working outcome, before listing files.
`;
  return {
    "README.md": `# ${name}

${description || "A design-first room in Octopus Studio."}

Start with the product brief, then the system design. Run the agent workflows after that. Code comes last.

1. \`design/brief.md\`
2. \`design/system.md\`
3. \`agents/workflows.md\`
`,
    "design/brief.md": brief,
    "design/system.md": systemDesign(repo, brief),
    "agents/pipeline.md": pipelineDoc(repo),
    "agents/workflows.md": workflowsDoc(repo),
  };
}

function applyWrites(files, writes) {
  const next = files.map((file) => ({ ...file }));
  const byPath = new Map(next.map((file) => [file.path, file]));
  const changed = [];
  for (const [path, content] of Object.entries(writes)) {
    const current = byPath.get(path);
    if (!current) {
      next.push({ path, content });
      changed.push(path);
    } else if (current.content !== content) {
      current.content = content;
      changed.push(path);
    }
  }
  return { files: next, changed };
}

function designWorkflow(files, repo) {
  const brief = briefFromFiles(files, repo);
  return applyWrites(files, {
    "design/brief.md": brief.endsWith("\n") ? brief : `${brief}\n`,
    "design/system.md": systemDesign(repo, brief),
    "agents/pipeline.md": pipelineDoc(repo),
    "agents/workflows.md": workflowsDoc(repo),
  });
}

function buildWorkflow(files, repo) {
  const designed = designWorkflow(files, repo);
  const brief = briefFromFiles(designed.files, repo);
  const purpose = repo.description || firstLine(brief, "Follow the product brief.");
  const built = applyWrites(designed.files, {
    "src/product.js": `// Starter file written by the build workflow after the system design.
export const product = {
  name: ${JSON.stringify(repo.name)},
  purpose: ${JSON.stringify(purpose)},
};
`,
    "src/architecture.md": `# ${repo.name} starter architecture

This file was written by the build workflow after \`design/system.md\`.

## Parts

- Product brief in \`design/brief.md\`
- System design in \`design/system.md\`
- Agent workflows in \`agents/workflows.md\`
- Starter product module in \`src/product.js\`

## Next

Review the starter files, edit what the product needs, then leave a commit.
`,
  });
  return {
    files: built.files,
    changed: [...new Set([...designed.changed, ...built.changed])],
  };
}

function reviewWorkflow(files, repo) {
  const paths = new Set(files.map((file) => file.path));
  const checks = [
    ["design/brief.md", "Product brief"],
    ["design/system.md", "System design"],
    ["agents/workflows.md", "Agent workflows"],
    ["agents/pipeline.md", "Agent pipeline"],
    ["src/product.js", "Starter product file"],
  ];
  const rows = checks
    .map(([path, label]) => `| ${label} | \`${path}\` | ${paths.has(path) ? "Present" : "Missing"} |`)
    .join("\n");
  const missing = checks.filter(([path]) => !paths.has(path)).map(([, label]) => label);
  const next =
    missing.length === 0
      ? "The room has the design artifacts and a starter file. The owner can edit and commit."
      : `Run the missing workflows next: ${missing.join(", ")}.`;
  return applyWrites(files, {
    "agents/review.md": `# ${repo.name} review

The review workflow checked this room.

| Artifact | Path | Status |
| --- | --- | --- |
${rows}

## Next

${next}
`,
  });
}

function runWorkflow(id, files, repo) {
  if (id === "design") return designWorkflow(files, repo);
  if (id === "build") return buildWorkflow(files, repo);
  if (id === "review") return reviewWorkflow(files, repo);
  return null;
}

function upsertPlan(existingFiles, repo) {
  return designWorkflow(existingFiles, repo);
}

module.exports = {
  WORKFLOWS,
  starterFiles,
  upsertPlan,
  runWorkflow,
  briefFromFiles,
  systemDesign,
  pipelineDoc,
  workflowsDoc,
};
