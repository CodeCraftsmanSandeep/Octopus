// HTTP routes for the studio UI and JSON API.
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const { openDb, hashPassword, verifyPassword, now } = require("./db");
const { repos: demoRepos } = require("./demo-catalog");
const { starterFiles, upsertPlan, runWorkflow, WORKFLOWS } = require("./design-agent");

const coverByRepo = Object.fromEntries(
  demoRepos().map((repo) => [`${repo.owner}/${repo.name}`, repo.cover || ""])
);

const db = openDb();
const app = express();
const PORT = Number(process.env.PORT) || 4173;
const publicDir = path.join(__dirname, "..", "public");

app.use(express.json({ limit: "1mb" }));
app.use(express.static(publicDir));

function parseCookies(header) {
  const out = {};
  String(header || "")
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((part) => {
      const eq = part.indexOf("=");
      if (eq === -1) return;
      out[part.slice(0, eq)] = decodeURIComponent(part.slice(eq + 1));
    });
  return out;
}

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    bio: row.bio,
    created_at: row.created_at,
  };
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie).octopus_session;
  if (!token) return null;
  return db
    .prepare(
      `SELECT users.* FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token = ?`
    )
    .get(token);
}

function requireUser(req, res) {
  const user = currentUser(req);
  if (!user) {
    res.status(401).json({ error: "Please log in first." });
    return null;
  }
  return user;
}

function setSession(res, userId) {
  const token = crypto.randomBytes(24).toString("hex");
  db.prepare("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)").run(
    token,
    userId,
    now()
  );
  res.setHeader(
    "Set-Cookie",
    `octopus_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`
  );
}

function canSeeRepo(user, repo) {
  if (!repo) return false;
  if (repo.is_public) return true;
  return Boolean(user && user.id === repo.owner_id);
}

function repoPayload(repo) {
  const owner = db
    .prepare("SELECT username, name FROM users WHERE id = ?")
    .get(repo.owner_id);
  const fileCount = db
    .prepare("SELECT COUNT(*) AS n FROM files WHERE repo_id = ?")
    .get(repo.id).n;
  const commitCount = db
    .prepare("SELECT COUNT(*) AS n FROM commits WHERE repo_id = ?")
    .get(repo.id).n;
  return {
    id: repo.id,
    name: repo.name,
    description: repo.description,
    is_public: Boolean(repo.is_public),
    created_at: repo.created_at,
    updated_at: repo.updated_at,
    owner: owner.username,
    owner_name: owner.name,
    file_count: fileCount,
    commit_count: commitCount,
    cover: coverByRepo[`${owner.username}/${repo.name}`] || "",
  };
}

function cleanUsername(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function validUsername(value) {
  return /^[a-z0-9][a-z0-9-]{1,30}$/.test(value);
}

function validRepoName(value) {
  return /^[a-z0-9][a-z0-9._-]{0,40}$/.test(value);
}

function validPath(value) {
  return /^[A-Za-z0-9._/-]{1,80}$/.test(value) && !value.includes("..");
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "Octopus Studio" });
});

app.get("/api/workflows", (_req, res) => {
  res.json({ workflows: WORKFLOWS });
});

app.get("/api/me", (req, res) => {
  res.json({ user: publicUser(currentUser(req)) });
});

app.post("/api/signup", (req, res) => {
  const username = cleanUsername(req.body.username);
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();
  const password = String(req.body.password || "");

  if (!validUsername(username)) {
    return res.status(400).json({
      error: "Use a short username with letters, numbers, or hyphens.",
    });
  }
  if (name.length < 2) {
    return res.status(400).json({ error: "Please enter your name." });
  }
  if (!email.includes("@")) {
    return res.status(400).json({ error: "Please enter a valid email." });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters." });
  }

  try {
    const result = db
      .prepare(
        `INSERT INTO users (username, name, email, password_hash, bio, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(username, name, email, hashPassword(password), "", now());
    setSession(res, Number(result.lastInsertRowid));
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(result.lastInsertRowid);
    res.json({ user: publicUser(user) });
  } catch (err) {
    res.status(409).json({ error: "That username or email is already taken." });
  }
});

app.post("/api/login", (req, res) => {
  const username = cleanUsername(req.body.username);
  const password = String(req.body.password || "");
  const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: "Username or password is not right." });
  }
  setSession(res, user.id);
  res.json({ user: publicUser(user) });
});

app.post("/api/logout", (req, res) => {
  const token = parseCookies(req.headers.cookie).octopus_session;
  if (token) db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
  res.setHeader("Set-Cookie", "octopus_session=; HttpOnly; Path=/; Max-Age=0");
  res.json({ ok: true });
});

app.get("/api/people", (_req, res) => {
  const rows = db
    .prepare("SELECT username, name, bio FROM users ORDER BY name")
    .all()
    .filter((person) =>
      ["demo", "mira", "arjun", "lina", "noah"].includes(person.username)
    );
  res.json({ people: rows });
});

app.get("/api/repos", (req, res) => {
  const user = currentUser(req);
  const scope = String(req.query.scope || "public");
  let rows;
  if (scope === "mine") {
    if (!user) return res.status(401).json({ error: "Please log in first." });
    rows = db
      .prepare("SELECT * FROM repos WHERE owner_id = ? ORDER BY updated_at DESC")
      .all(user.id);
  } else {
    rows = db.prepare("SELECT * FROM repos WHERE is_public = 1 ORDER BY updated_at DESC").all();
  }
  res.json({ repos: rows.map(repoPayload) });
});

app.post("/api/repos", (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const name = String(req.body.name || "")
    .trim()
    .toLowerCase();
  const description = String(req.body.description || "").trim();
  const isPublic = req.body.is_public === false ? 0 : 1;
  if (!validRepoName(name)) {
    return res.status(400).json({
      error: "Use a short room name with letters, numbers, dots, or hyphens.",
    });
  }
  try {
    const stamp = now();
    const result = db
      .prepare(
        `INSERT INTO repos (owner_id, name, description, is_public, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(user.id, name, description, isPublic, stamp, stamp);
    const repoId = Number(result.lastInsertRowid);
    const insertFile = db.prepare(
      "INSERT INTO files (repo_id, path, content, updated_at) VALUES (?, ?, ?, ?)"
    );
    for (const [filePath, content] of Object.entries(starterFiles(name, description))) {
      insertFile.run(repoId, filePath, content, stamp);
    }
    db.prepare(
      "INSERT INTO commits (repo_id, author_id, message, created_at) VALUES (?, ?, ?, ?)"
    ).run(repoId, user.id, "Open the product room", stamp);
    const repo = db.prepare("SELECT * FROM repos WHERE id = ?").get(repoId);
    res.json({ repo: repoPayload(repo) });
  } catch (err) {
    res.status(409).json({ error: "You already have a room with that name." });
  }
});

app.get("/api/repos/:id", (req, res) => {
  const user = currentUser(req);
  const repo = db.prepare("SELECT * FROM repos WHERE id = ?").get(Number(req.params.id));
  if (!canSeeRepo(user, repo)) return res.status(404).json({ error: "Repository not found." });
  const files = db
    .prepare("SELECT id, path, updated_at FROM files WHERE repo_id = ? ORDER BY path")
    .all(repo.id);
  const commits = db
    .prepare(
      `SELECT commits.id, commits.message, commits.created_at, users.username
       FROM commits JOIN users ON users.id = commits.author_id
       WHERE commits.repo_id = ?
       ORDER BY commits.id DESC`
    )
    .all(repo.id);
  res.json({
    repo: repoPayload(repo),
    files,
    commits,
    can_edit: Boolean(user && user.id === repo.owner_id),
  });
});

app.get("/api/repos/:id/files/:fileId", (req, res) => {
  const user = currentUser(req);
  const repo = db.prepare("SELECT * FROM repos WHERE id = ?").get(Number(req.params.id));
  if (!canSeeRepo(user, repo)) return res.status(404).json({ error: "Repository not found." });
  const file = db
    .prepare("SELECT * FROM files WHERE id = ? AND repo_id = ?")
    .get(Number(req.params.fileId), repo.id);
  if (!file) return res.status(404).json({ error: "File not found." });
  res.json({ file, can_edit: Boolean(user && user.id === repo.owner_id) });
});

app.post("/api/repos/:id/files", (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const repo = db.prepare("SELECT * FROM repos WHERE id = ?").get(Number(req.params.id));
  if (!repo || repo.owner_id !== user.id) {
    return res.status(404).json({ error: "Repository not found." });
  }
  const filePath = String(req.body.path || "").trim();
  const content = String(req.body.content || "");
  if (!validPath(filePath)) {
    return res.status(400).json({ error: "Use a simple file path such as notes/today.md." });
  }
  try {
    const stamp = now();
    const result = db
      .prepare("INSERT INTO files (repo_id, path, content, updated_at) VALUES (?, ?, ?, ?)")
      .run(repo.id, filePath, content, stamp);
    db.prepare("UPDATE repos SET updated_at = ? WHERE id = ?").run(stamp, repo.id);
    res.json({ file: db.prepare("SELECT * FROM files WHERE id = ?").get(result.lastInsertRowid) });
  } catch (err) {
    res.status(409).json({ error: "That file already exists." });
  }
});

app.put("/api/repos/:id/files/:fileId", (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const repo = db.prepare("SELECT * FROM repos WHERE id = ?").get(Number(req.params.id));
  if (!repo || repo.owner_id !== user.id) {
    return res.status(404).json({ error: "Repository not found." });
  }
  const file = db
    .prepare("SELECT * FROM files WHERE id = ? AND repo_id = ?")
    .get(Number(req.params.fileId), repo.id);
  if (!file) return res.status(404).json({ error: "File not found." });
  const stamp = now();
  db.prepare("UPDATE files SET content = ?, updated_at = ? WHERE id = ?").run(
    String(req.body.content || ""),
    stamp,
    file.id
  );
  db.prepare("UPDATE repos SET updated_at = ? WHERE id = ?").run(stamp, repo.id);
  res.json({ file: db.prepare("SELECT * FROM files WHERE id = ?").get(file.id) });
});

function applyWorkflow(repo, user, workflowId, commitMessage) {
  const files = db
    .prepare("SELECT id, path, content FROM files WHERE repo_id = ? ORDER BY path")
    .all(repo.id);
  const plan = workflowId === "design" ? upsertPlan(files, repo) : runWorkflow(workflowId, files, repo);
  if (!plan) return null;
  const stamp = now();
  const insertFile = db.prepare(
    "INSERT INTO files (repo_id, path, content, updated_at) VALUES (?, ?, ?, ?)"
  );
  const updateFile = db.prepare("UPDATE files SET content = ?, updated_at = ? WHERE id = ?");
  const existing = new Map(files.map((file) => [file.path, file]));
  for (const file of plan.files) {
    const current = existing.get(file.path);
    if (!current) insertFile.run(repo.id, file.path, file.content, stamp);
    else if (plan.changed.includes(file.path)) updateFile.run(file.content, stamp, current.id);
  }
  db.prepare(
    "INSERT INTO commits (repo_id, author_id, message, created_at) VALUES (?, ?, ?, ?)"
  ).run(repo.id, user.id, commitMessage, stamp);
  db.prepare("UPDATE repos SET updated_at = ? WHERE id = ?").run(stamp, repo.id);
  return plan;
}

function workflowTarget(repoId, workflowId) {
  const pathByWorkflow = {
    design: "design/system.md",
    build: "src/product.js",
    review: "agents/review.md",
  };
  return db
    .prepare("SELECT id, path FROM files WHERE repo_id = ? AND path = ?")
    .get(repoId, pathByWorkflow[workflowId] || "design/system.md");
}

app.post("/api/repos/:id/pipeline", (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const repo = db.prepare("SELECT * FROM repos WHERE id = ?").get(Number(req.params.id));
  if (!repo || repo.owner_id !== user.id) {
    return res.status(404).json({ error: "Repository not found." });
  }
  const plan = applyWorkflow(repo, user, "design", "Run the design workflow");
  const target = workflowTarget(repo.id, "design");
  res.json({
    ok: true,
    changed: plan.changed,
    system_file_id: target ? target.id : null,
  });
});

app.post("/api/repos/:id/workflows/:workflowId", (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const repo = db.prepare("SELECT * FROM repos WHERE id = ?").get(Number(req.params.id));
  if (!repo || repo.owner_id !== user.id) {
    return res.status(404).json({ error: "Repository not found." });
  }
  const workflow = WORKFLOWS.find((item) => item.id === req.params.workflowId);
  if (!workflow) return res.status(404).json({ error: "Workflow not found." });
  const plan = applyWorkflow(repo, user, workflow.id, `Run the ${workflow.name.toLowerCase()}`);
  const target = workflowTarget(repo.id, workflow.id);
  res.json({
    ok: true,
    workflow: workflow.id,
    changed: plan.changed,
    file_id: target ? target.id : null,
  });
});

app.post("/api/repos/:id/commits", (req, res) => {
  const user = requireUser(req, res);
  if (!user) return;
  const repo = db.prepare("SELECT * FROM repos WHERE id = ?").get(Number(req.params.id));
  if (!repo || repo.owner_id !== user.id) {
    return res.status(404).json({ error: "Repository not found." });
  }
  const message = String(req.body.message || "").trim();
  if (message.length < 3) {
    return res.status(400).json({ error: "Write a short commit message." });
  }
  const stamp = now();
  db.prepare(
    "INSERT INTO commits (repo_id, author_id, message, created_at) VALUES (?, ?, ?, ?)"
  ).run(repo.id, user.id, message, stamp);
  db.prepare("UPDATE repos SET updated_at = ? WHERE id = ?").run(stamp, repo.id);
  res.json({ ok: true });
});

app.get("/api/users/:username", (req, res) => {
  const user = currentUser(req);
  const profile = db
    .prepare("SELECT * FROM users WHERE username = ?")
    .get(cleanUsername(req.params.username));
  if (!profile) return res.status(404).json({ error: "Person not found." });
  const repos = db
    .prepare("SELECT * FROM repos WHERE owner_id = ? ORDER BY updated_at DESC")
    .all(profile.id)
    .filter((repo) => canSeeRepo(user, repo))
    .map(repoPayload);
  res.json({ user: publicUser(profile), repos });
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Octopus Studio is running at http://localhost:${PORT}`);
});
