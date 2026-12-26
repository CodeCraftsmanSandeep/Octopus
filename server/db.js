// SQLite setup, password hashing, and demo seed data.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");
const { people, repos, daysAgo } = require("./demo-catalog");

const dataDir = path.join(__dirname, "..", "data");
const dbPath = path.join(dataDir, "octopus.db");

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const next = crypto.scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, "hex");
  return prev.length === next.length && crypto.timingSafeEqual(prev, next);
}

function openDb() {
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      bio TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS repos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      is_public INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (owner_id, name),
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      repo_id INTEGER NOT NULL,
      path TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      UNIQUE (repo_id, path),
      FOREIGN KEY (repo_id) REFERENCES repos(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS commits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      repo_id INTEGER NOT NULL,
      author_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (repo_id) REFERENCES repos(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
  seed(db);
  ensureDemoCatalog(db);
  return db;
}

function now() {
  return new Date().toISOString();
}

function seed(db) {
  const count = db.prepare("SELECT COUNT(*) AS n FROM users").get().n;
  if (count > 0) return;
  ensureDemoCatalog(db);
}

function ensureDemoCatalog(db) {
  const insertUser = db.prepare(`
    INSERT INTO users (username, name, email, password_hash, bio, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const updateUser = db.prepare(`
    UPDATE users SET name = ?, bio = ? WHERE username = ?
  `);

  for (const person of people) {
    const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(person.username);
    if (!existing) {
      insertUser.run(
        person.username,
        person.name,
        person.email,
        hashPassword("octopus"),
        person.bio,
        daysAgo(30)
      );
    } else {
      updateUser.run(person.name, person.bio, person.username);
    }
  }

  const insertRepo = db.prepare(`
    INSERT INTO repos (owner_id, name, description, is_public, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const updateRepo = db.prepare(`
    UPDATE repos SET description = ?, is_public = ?, updated_at = ? WHERE id = ?
  `);
  const insertFile = db.prepare(`
    INSERT INTO files (repo_id, path, content, updated_at)
    VALUES (?, ?, ?, ?)
  `);
  const updateFile = db.prepare(`
    UPDATE files SET content = ?, updated_at = ? WHERE id = ?
  `);
  const insertCommit = db.prepare(`
    INSERT INTO commits (repo_id, author_id, message, created_at)
    VALUES (?, ?, ?, ?)
  `);

  for (const repo of repos()) {
    const owner = db.prepare("SELECT id FROM users WHERE username = ?").get(repo.owner);
    let row = db
      .prepare("SELECT * FROM repos WHERE owner_id = ? AND name = ?")
      .get(owner.id, repo.name);
    const stamp = daysAgo(repo.commits[repo.commits.length - 1][1]);
    if (!row) {
      const created = daysAgo(repo.commits[0][1] + 1);
      const result = insertRepo.run(
        owner.id,
        repo.name,
        repo.description,
        repo.is_public,
        created,
        stamp
      );
      row = db.prepare("SELECT * FROM repos WHERE id = ?").get(result.lastInsertRowid);
    } else {
      updateRepo.run(repo.description, repo.is_public, stamp, row.id);
    }

    const keep = new Set(Object.keys(repo.files));
    for (const file of db.prepare("SELECT id, path FROM files WHERE repo_id = ?").all(row.id)) {
      if (!keep.has(file.path)) db.prepare("DELETE FROM files WHERE id = ?").run(file.id);
    }

    for (const [filePath, content] of Object.entries(repo.files)) {
      const file = db
        .prepare("SELECT id FROM files WHERE repo_id = ? AND path = ?")
        .get(row.id, filePath);
      if (!file) insertFile.run(row.id, filePath, content, stamp);
      else updateFile.run(content, stamp, file.id);
    }

    const existingCommits = db
      .prepare("SELECT message FROM commits WHERE repo_id = ?")
      .all(row.id)
      .map((item) => item.message);
    for (const [message, days] of repo.commits) {
      if (!existingCommits.includes(message)) {
        insertCommit.run(row.id, owner.id, message, daysAgo(days));
      }
    }
  }
}

module.exports = {
  openDb,
  hashPassword,
  verifyPassword,
  now,
};
