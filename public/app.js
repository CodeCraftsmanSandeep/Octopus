// Browser studio: routing, API calls, room views, and the skippable tour.
const app = document.getElementById("app");
const state = { user: null, tourStep: null, tourRoom: null };

const TOUR = [
  {
    title: "Welcome to your desk",
    body: "GitHub starts from code. This desk starts from product design and AI workflows. Open a room to see the brief, the system design, and the files that follow.",
    path: "/desk",
    highlight: "desk",
  },
  {
    title: "Walk through other desks",
    body: "Explore shows public rooms from other people. Open any room to read the files. You can look without changing their work.",
    path: "/explore",
    highlight: "explore",
  },
  {
    title: "Open a room of your own",
    body: "Use Open a room to start a product. Give it a short name, a description, and choose whether visitors can see it. The room opens with a brief and a system design.",
    path: "/new",
    highlight: "new",
  },
  {
    title: "Design first, then keep files",
    body: "Inside a room, start with the product brief and system design. If you own the room, run the Design, Build, and Review workflows. Then edit files and leave a commit.",
    path: "room",
    highlight: "desk",
  },
  {
    title: "Your public profile",
    body: "Profile is the desk other people can visit. Open rooms appear there. Private rooms stay on your desk.",
    path: "profile",
    highlight: "profile",
  },
];

function octopus(kind = "hero") {
  return `<div class="octopus octopus-${kind}" data-octopus data-kind="${kind}"></div>`;
}

function mountOctopuses() {
  if (window.StudioOctopus) window.StudioOctopus.mount();
}

function guideKey() {
  return state.user ? `octopus_guide_${state.user.username}` : "";
}

function guideDone() {
  return Boolean(state.user && localStorage.getItem(guideKey()) === "done");
}

function tourPath(step) {
  if (step.path === "room") return state.tourRoom ? `/r/${state.tourRoom}` : "/desk";
  if (step.path === "profile") return state.user ? `/u/${state.user.username}` : "/";
  return step.path || "/";
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

function go(path) {
  history.pushState({}, "", path);
  render();
}

function fmt(stamp) {
  return new Date(stamp).toLocaleString();
}

function totals(repos) {
  return repos.reduce(
    (sum, repo) => ({
      files: sum.files + (repo.file_count || 0),
      commits: sum.commits + (repo.commit_count || 0),
    }),
    { files: 0, commits: 0 }
  );
}

function githubDiffBanner() {
  return `
    <section class="diff-banner" aria-label="How Octopus Studio differs from GitHub">
      <div class="diff-banner-copy">
        <div class="kicker">Why this is not GitHub</div>
        <h2>GitHub is code first. Octopus is design and AI first.</h2>
        <p>GitHub starts from a repository and source files. Octopus starts from a product brief, a system design, and agent workflows. Code is attached after that design.</p>
      </div>
      <div class="diff-banner-grid">
        <article>
          <strong>GitHub</strong>
          <span>Code first</span>
          <p>Open a repository, then write or upload source files.</p>
        </article>
        <article class="octopus-card">
          <strong>Octopus Studio</strong>
          <span>Design and AI first</span>
          <p>Open a room, write the brief, run Design, Build, and Review, then attach code.</p>
        </article>
      </div>
    </section>
  `;
}

function siteFoot() {
  return `
    <footer class="site-foot">
      <div>
        <strong>Octopus Studio</strong>
        <span>GitHub is code first. Octopus is design and AI first.</span>
      </div>
      <div class="site-foot-links">
        <a href="/explore" data-link>Public rooms</a>
        ${
          state.user
            ? `<a href="/desk" data-link>My desk</a>`
            : `<a href="/login" data-link>Log in</a>`
        }
        <span>Demo login: demo / octopus</span>
      </div>
    </footer>
  `;
}

function shell(content, active) {
  const user = state.user;
  const rooms = (state.publicRepos || []).slice(0, 6);
  return `
    <div class="shell">
      <aside class="rail">
        <a class="brand" href="/" data-link>
          ${octopus("mark")}
          <div>
            <strong>Octopus Studio</strong>
            <small>design and AI first</small>
          </div>
        </a>
        <nav class="nav">
          <a
            href="/"
            data-link
            data-tour="home"
            class="${active === "home" ? "active" : ""}"
          >Harbor</a>
          <a href="/explore" data-link data-tour="explore" class="${
            active === "explore" ? "active" : ""
          }">Explore</a>
          ${
            user
              ? `<a href="/desk" data-link data-tour="desk" class="${
                  active === "desk" ? "active" : ""
                }">My desk</a>`
              : ""
          }
          ${
            user
              ? `<a href="/new" data-link data-tour="new" class="${
                  active === "new" ? "active" : ""
                }">Open a room</a>`
              : ""
          }
          ${
            user
              ? `<a href="/u/${user.username}" data-link data-tour="profile" class="${
                  active === "profile" ? "active" : ""
                }">Profile</a>`
              : ""
          }
        </nav>
        <div class="rail-rooms">
          <small>Open rooms</small>
          ${
            rooms
              .map(
                (repo) => `
                  <a href="/r/${repo.id}" data-link>
                    <strong>${repo.name}</strong>
                    <span>${repo.owner}</span>
                  </a>
                `
              )
              .join("") || `<p class="meta">No public rooms yet.</p>`
          }
        </div>
        <div class="rail-foot">
          ${
            user
              ? `<div class="rail-user">
                   <span class="avatar">${initials(user.name)}</span>
                   <div>
                     <strong>${user.name}</strong>
                     <span>@${user.username}</span>
                   </div>
                 </div>
                 <button class="btn secondary" id="show-guide">How to use</button>
                 <button class="btn secondary" id="logout">Log out</button>`
              : `<div class="rail-demo">
                   <strong>Try the demo desk</strong>
                   <span>demo / octopus</span>
                 </div>
                 <a class="btn" href="/login" data-link>Log in</a>
                 <a class="btn secondary" href="/signup" data-link>Create a desk</a>`
          }
        </div>
      </aside>
      <main class="main">
        ${user ? githubDiffBanner() : ""}
        <div class="main-body">${content}</div>
        ${siteFoot()}
      </main>
    </div>
  `;
}

function initials(name) {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function roomCard(repo) {
  const cover = repo.cover
    ? `<img class="room-cover" src="${repo.cover}" alt="" />`
    : `<div class="room-cover room-cover-fallback" aria-hidden="true"><span>${escapeHtml(
        repo.name.slice(0, 2)
      )}</span></div>`;
  return `
    <a class="room" href="/r/${repo.id}" data-link>
      ${cover}
      <div class="room-body">
        <span class="pill ${repo.is_public ? "" : "private"}">${
          repo.is_public ? "Open room" : "Private room"
        }</span>
        <h3>${repo.name}</h3>
        <p class="meta">${repo.description || "No description yet."}</p>
        <p class="meta room-meta">${repo.owner} · ${repo.file_count} ${
          repo.file_count === 1 ? "file" : "files"
        } · ${repo.commit_count} ${repo.commit_count === 1 ? "commit" : "commits"}</p>
      </div>
    </a>
  `;
}

function peopleStrip(people) {
  return `
    <div class="people">
      ${people
        .map(
          (person) => `
            <a class="person" href="/u/${person.username}" data-link>
              <span class="avatar">${initials(person.name)}</span>
              <strong>${person.name}</strong>
              <span>@${person.username}</span>
              <p>${person.bio}</p>
            </a>
          `
        )
        .join("")}
    </div>
  `;
}

function folderRank(folder) {
  if (folder === "design") return 0;
  if (folder === "agents") return 1;
  if (folder === "") return 2;
  return 3;
}

function fileTree(files, repoId, selectedId) {
  const groups = new Map();
  for (const file of files) {
    const parts = file.path.split("/");
    const folder = parts.length > 1 ? parts.slice(0, -1).join("/") : "";
    if (!groups.has(folder)) groups.set(folder, []);
    groups.get(folder).push(file);
  }
  return [...groups.entries()]
    .sort((a, b) => folderRank(a[0]) - folderRank(b[0]) || a[0].localeCompare(b[0]))
    .map(([folder, items]) => {
      const links = items
        .map((item) => {
          const label = item.path.split("/").pop();
          const active = String(item.id) === String(selectedId) ? "active" : "";
          return `
            <a href="/r/${repoId}/file/${item.id}" data-link class="${active}">${label}</a>
          `;
        })
        .join("");
      return `${folder ? `<div class="folder">${folder}/</div>` : ""}${links}`;
    })
    .join("");
}

function isImagePath(filePath) {
  return /\.(svg|png|jpe?g|webp|gif)$/i.test(filePath);
}

function renderMarkdown(text) {
  const fences = [];
  const source = String(text).replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const index = fences.length;
    fences.push({ lang, code: code.replace(/\n$/, "") });
    return `\n@@FENCE${index}@@\n`;
  });
  const lines = escapeHtml(source).split("\n");
  const html = [];
  let listOpen = false;
  let tableOpen = false;
  const closeList = () => {
    if (listOpen) {
      html.push("</ul>");
      listOpen = false;
    }
  };
  const closeTable = () => {
    if (tableOpen) {
      html.push("</tbody></table>");
      tableOpen = false;
    }
  };
  for (const line of lines) {
    const fence = line.match(/^@@FENCE(\d+)@@$/);
    if (fence) {
      closeList();
      closeTable();
      const block = fences[Number(fence[1])];
      if (block.lang === "mermaid") {
        html.push(`<pre class="mermaid">${escapeHtml(block.code)}</pre>`);
      } else {
        html.push(`<pre><code>${escapeHtml(block.code)}</code></pre>`);
      }
    } else if (/^### /.test(line)) {
      closeList();
      closeTable();
      html.push(`<h3>${line.slice(4)}</h3>`);
    } else if (/^## /.test(line)) {
      closeList();
      closeTable();
      html.push(`<h2>${line.slice(3)}</h2>`);
    } else if (/^# /.test(line)) {
      closeList();
      closeTable();
      html.push(`<h1>${line.slice(2)}</h1>`);
    } else if (/^\|/.test(line)) {
      closeList();
      const cells = line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim());
      if (cells.every((cell) => /^:?-+:?$/.test(cell))) continue;
      if (!tableOpen) {
        html.push("<table><thead><tr>");
        html.push(cells.map((cell) => `<th>${cell}</th>`).join(""));
        html.push("</tr></thead><tbody>");
        tableOpen = true;
      } else {
        html.push(`<tr>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`);
      }
    } else if (/^\- /.test(line) || /^\d+\. /.test(line)) {
      closeTable();
      if (!listOpen) {
        html.push("<ul>");
        listOpen = true;
      }
      html.push(`<li>${line.replace(/^\- /, "").replace(/^\d+\. /, "")}</li>`);
    } else if (!line.trim()) {
      closeList();
      closeTable();
    } else {
      closeList();
      closeTable();
      html.push(`<p>${line}</p>`);
    }
  }
  closeList();
  closeTable();
  return html
    .join("")
    .replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" />')
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

async function drawMermaid() {
  if (!window.mermaid) return;
  const nodes = document.querySelectorAll(".markdown .mermaid");
  if (!nodes.length) return;
  try {
    await window.mermaid.run({ nodes });
  } catch (err) {
    nodes.forEach((node) => {
      node.classList.add("mermaid-fallback");
    });
  }
}

function filePreview(file, canEdit) {
  if (isImagePath(file.path) || file.content.trim().startsWith("<svg")) {
    const src = file.content.trim().startsWith("<svg")
      ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(file.content)}`
      : file.content.trim();
    return `
      <div class="preview image-preview">
        <img src="${src}" alt="${escapeHtml(file.path)}" />
      </div>
      ${
        canEdit
          ? `<textarea id="editor">${escapeHtml(file.content)}</textarea>`
          : `<details>
               <summary>Show source</summary>
               <pre>${escapeHtml(file.content)}</pre>
             </details>`
      }
    `;
  }
  if (file.path.endsWith(".md")) {
    return `
      <article class="preview markdown">${renderMarkdown(file.content)}</article>
      ${
        canEdit
          ? `<textarea id="editor">${escapeHtml(file.content)}</textarea>`
          : `<details>
               <summary>Show source</summary>
               <pre>${escapeHtml(file.content)}</pre>
             </details>`
      }
    `;
  }
  if (file.path.endsWith(".html")) {
    return `
      <iframe class="preview html-preview" sandbox="" srcdoc="${escapeHtml(file.content)}"></iframe>
      ${
        canEdit
          ? `<textarea id="editor">${escapeHtml(file.content)}</textarea>`
          : `<details>
               <summary>Show source</summary>
               <pre>${escapeHtml(file.content)}</pre>
             </details>`
      }
    `;
  }
  return `<textarea id="editor" ${canEdit ? "" : "readonly"}>${escapeHtml(
    file.content
  )}</textarea>`;
}

async function renderHome() {
  const { people } = await api("/api/people");
  const repos = state.publicRepos;
  const count = totals(repos);
  const featured = repos.filter((repo) => repo.cover).slice(0, 3);
  app.innerHTML = shell(
    `
      <section class="hero">
        <div class="hero-copy">
          <div class="kicker">Octopus Studio</div>
          <h1>GitHub is code first. Octopus is design and AI first.</h1>
          <p class="lede">Open a room from a product brief, a system design, and agentic workflows. Code is attached after the design. Visitors can walk through public work without an account.</p>
          <div class="actions">
            ${
              state.user
                ? `<a class="btn coral" href="/desk" data-link>Go to my desk</a>`
                : `<a class="btn coral" href="/login" data-link>Log in to try it</a>`
            }
            <a class="btn secondary" href="/explore" data-link>Walk through public rooms</a>
          </div>
          <div class="hero-demo">
            <strong>Demo login</strong>
            <span>demo / octopus</span>
            <p>Also try mira, arjun, lina, or noah. Same password.</p>
          </div>
        </div>
        <div class="hero-octopus">
          ${octopus("hero")}
          <p class="octopus-hint">The studio octopus. Tap to play.</p>
        </div>
      </section>
      <div class="stat-row">
        <div><strong>${people.length}</strong><span>Public desks</span></div>
        <div><strong>${repos.length}</strong><span>Open rooms</span></div>
        <div><strong>${count.files}</strong><span>Files on those rooms</span></div>
        <div><strong>${count.commits}</strong><span>Commits left</span></div>
      </div>
      <div class="compare-grid">
        <article class="compare-card">
          <div class="kicker">GitHub</div>
          <h2>Code first</h2>
          <p>A repository starts from source files. Design, if it exists, usually comes later.</p>
        </article>
        <article class="compare-card octopus-card">
          <div class="kicker">Octopus Studio</div>
          <h2>Design and AI first</h2>
          <p>A room starts from a brief, a system design, and agent workflows. Code is generated or attached after that.</p>
        </article>
      </div>
      <div class="page-head">
        <div>
          <div class="kicker">Agentic workflows</div>
          <h2>Design, build, then review</h2>
          <p class="lede">Each room has studio agents. They read the design files and write the next artifacts. The owner still reviews and commits.</p>
        </div>
      </div>
      <div class="feature-grid workflow-grid">
        <article>
          <strong>Design workflow</strong>
          <p>Reads the brief and writes the system design, pipeline notes, and workflow file.</p>
        </article>
        <article>
          <strong>Build workflow</strong>
          <p>Reads the system design and writes starter files after the design exists.</p>
        </article>
        <article>
          <strong>Review workflow</strong>
          <p>Checks the room and writes a review the owner can act on before committing.</p>
        </article>
        <article>
          <strong>Code after</strong>
          <p>Starter files and commits follow the workflows. This studio is not fully no-code.</p>
        </article>
      </div>
      <div class="page-head">
        <div>
          <div class="kicker">Featured</div>
          <h2>Rooms with drawings</h2>
        </div>
        <a class="btn secondary" href="/explore" data-link>See every room</a>
      </div>
      <div class="grid featured-grid">${
        featured.map(roomCard).join("") || repos.slice(0, 3).map(roomCard).join("")
      }</div>
      <div class="page-head">
        <div>
          <div class="kicker">People</div>
          <h2>Desks you can visit</h2>
        </div>
      </div>
      ${peopleStrip(people)}
      <div class="page-head">
        <div>
          <div class="kicker">Open rooms</div>
          <h2>Public work on this server</h2>
        </div>
      </div>
      <div class="grid">${
        repos.map(roomCard).join("") || `<p class="empty">No public rooms yet.</p>`
      }</div>
    `,
    "home"
  );
}

async function renderExplore() {
  const { people } = await api("/api/people");
  const repos = state.publicRepos;
  const count = totals(repos);
  app.innerHTML = shell(
    `
      <div class="page-head">
        <div>
          <div class="kicker">Explore</div>
          <h1>Public rooms</h1>
          <p class="lede">Open any room to read the brief, the system design, and the files. You can look without changing the work.</p>
        </div>
      </div>
      <div class="stat-row">
        <div><strong>${repos.length}</strong><span>Open rooms</span></div>
        <div><strong>${people.length}</strong><span>Desks</span></div>
        <div><strong>${count.files}</strong><span>Files you can read</span></div>
        <div><strong>${count.commits}</strong><span>Commits on record</span></div>
      </div>
      <div class="chips" id="owner-chips">
        <button class="chip active" type="button" data-owner="">All desks</button>
        ${people
          .map(
            (person) =>
              `<button class="chip" type="button" data-owner="${person.username}">${person.name}</button>`
          )
          .join("")}
      </div>
      <div class="grid" id="explore-grid">${
        repos.map(roomCard).join("") || `<p class="empty">No public rooms yet.</p>`
      }</div>
      <div class="page-head">
        <div>
          <div class="kicker">People</div>
          <h2>Desks behind the rooms</h2>
        </div>
      </div>
      ${peopleStrip(people)}
    `,
    "explore"
  );
  const grid = document.getElementById("explore-grid");
  document.getElementById("owner-chips")?.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-owner]");
    if (!chip) return;
    document.querySelectorAll("#owner-chips .chip").forEach((node) => {
      node.classList.toggle("active", node === chip);
    });
    const owner = chip.dataset.owner;
    const shown = owner ? repos.filter((repo) => repo.owner === owner) : repos;
    grid.innerHTML =
      shown.map(roomCard).join("") || `<p class="empty">No public rooms on this desk.</p>`;
  });
}

async function renderDesk() {
  if (!state.user) return go("/login");
  const { repos } = await api("/api/repos?scope=mine");
  const count = totals(repos);
  const openRooms = repos.filter((repo) => repo.is_public).length;
  app.innerHTML = shell(
    `
      <div class="page-head">
        <div>
          <div class="kicker">My desk</div>
          <h1>Your rooms</h1>
          <p class="lede">Open a room to write the brief, run the agent workflows, and then keep files. Private rooms stay here until you open them.</p>
        </div>
        <a class="btn coral" href="/new" data-link>Open a room</a>
      </div>
      <div class="stat-row">
        <div><strong>${repos.length}</strong><span>Rooms on this desk</span></div>
        <div><strong>${openRooms}</strong><span>Open to visitors</span></div>
        <div><strong>${count.files}</strong><span>Files</span></div>
        <div><strong>${count.commits}</strong><span>Commits</span></div>
      </div>
      <div class="grid">${
        repos.map(roomCard).join("") ||
        `<div class="empty-card panel">
           <h3>Your desk is empty</h3>
           <p class="meta">Open the first room to write a brief and a system design.</p>
           <a class="btn coral" href="/new" data-link>Open a room</a>
         </div>`
      }</div>
      <div class="page-head">
        <div>
          <div class="kicker">Next</div>
          <h2>Keep the desk moving</h2>
        </div>
      </div>
      <div class="feature-grid desk-next">
        <article>
          <strong>Open a room</strong>
          <p>Start a product room with a brief, a system design, and agent workflows.</p>
          <a class="btn coral" href="/new" data-link>Open a room</a>
        </article>
        <article>
          <strong>Walk public rooms</strong>
          <p>Read other desks without changing their work.</p>
          <a class="btn secondary" href="/explore" data-link>Explore</a>
        </article>
        <article>
          <strong>Your public desk</strong>
          <p>Visitors see the rooms you leave open.</p>
          <a class="btn secondary" href="/u/${state.user.username}" data-link>Open profile</a>
        </article>
        <article>
          <strong>Demo login</strong>
          <p>Share demo / octopus if someone wants to try the studio.</p>
          <a class="btn secondary" href="/" data-link>Back to harbor</a>
        </article>
      </div>
    `,
    "desk"
  );
}

function renderAuth(mode) {
  const signup = mode === "signup";
  app.innerHTML = `
    <div class="auth-wrap">
      ${githubDiffBanner()}
      <section class="auth-card">
        <div class="auth-side">
          <a class="auth-back" href="/" data-link>Back to harbor</a>
          ${octopus("auth")}
          <div class="kicker">Octopus Studio</div>
          <h1>${signup ? "Make a desk." : "Come back to your desk."}</h1>
          <p>Log in to open design-first rooms, run the agent workflows, and leave commits. Visitors can still walk through public rooms without an account.</p>
          <ul class="auth-points">
            <li>GitHub starts from code. Octopus starts from design and AI</li>
            <li>Public rooms stay open to visitors</li>
            <li>Private rooms stay on your desk</li>
            <li>Demo login: demo / octopus</li>
            <li>Also try mira, arjun, lina, or noah</li>
          </ul>
          <div class="auth-side-foot">
            <a href="/explore" data-link>Walk through public rooms</a>
          </div>
        </div>
        <form class="auth-form" id="auth-form">
          <div class="kicker">${signup ? "New desk" : "Welcome back"}</div>
          <h2>${signup ? "Create an account" : "Log in"}</h2>
          <p class="meta">${
            signup
              ? "A desk holds the rooms you open. You can keep some rooms private."
              : "Use a demo desk or the account you created."
          }</p>
          ${signup ? `<label>Name<input name="name" required /></label>` : ""}
          <label>Username<input name="username" required autocomplete="username" /></label>
          ${signup ? `<label>Email<input name="email" type="email" required /></label>` : ""}
          <label>Password<input name="password" type="password" required autocomplete="${
            signup ? "new-password" : "current-password"
          }" /></label>
          <div class="error" id="auth-error"></div>
          <button class="btn coral" type="submit">${signup ? "Create account" : "Log in"}</button>
          <div class="hint">Demo login: <strong>demo</strong> / <strong>octopus</strong></div>
          <p class="meta">${
            signup
              ? `Already have a desk? <a href="/login" data-link>Log in</a>`
              : `New here? <a href="/signup" data-link>Create an account</a>`
          }</p>
          <div class="auth-desks">
            <strong>Demo desks</strong>
            <span>demo · mira · arjun · lina · noah</span>
            <p>Password for every demo desk is octopus. Open a public room first if you only want to look around.</p>
          </div>
        </form>
      </section>
    </div>
  `;
  document.getElementById("auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const payload = Object.fromEntries(form.entries());
    try {
      const data = await api(signup ? "/api/signup" : "/api/login", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      state.user = data.user;
      if (!guideDone()) state.tourStep = 0;
      go("/desk");
    } catch (err) {
      document.getElementById("auth-error").textContent = err.message;
    }
  });
}

function renderNew() {
  if (!state.user) return go("/login");
  app.innerHTML = shell(
    `
      <div class="page-head">
        <div>
          <div class="kicker">New room</div>
          <h1>Open a product room</h1>
        </div>
      </div>
      <div class="new-layout">
        <form class="panel stack" id="repo-form">
          <label>Name<input name="name" id="repo-name" placeholder="harbor-notes" required /></label>
          <label>
            Description
            <textarea
              name="description"
              id="repo-description"
              style="min-height:110px"
              placeholder="What lives in this room?"
            ></textarea>
          </label>
          <label class="check-row">
            <input type="checkbox" name="is_public" id="repo-public" checked />
            Open room, visible to visitors
          </label>
          <div class="error" id="repo-error"></div>
          <button class="btn coral" type="submit">Create room</button>
        </form>
        <aside class="panel new-help">
          <div class="kicker">Preview</div>
          <div class="room preview-room">
            <div class="room-cover room-cover-fallback" aria-hidden="true"><span id="preview-letters">HR</span></div>
            <div class="room-body">
              <span class="pill" id="preview-pill">Open room</span>
              <h3 id="preview-name">harbor-notes</h3>
              <p class="meta" id="preview-description">What lives in this room?</p>
              <p class="meta room-meta">${state.user.username} · 5 files · 1 commit</p>
            </div>
          </div>
          <h3>What lives here</h3>
          <p class="meta">A room starts with a brief, a system design, and agent workflows. Code and commits come after that.</p>
          <p class="meta">Open rooms appear on Explore. Private rooms stay on your desk until you open them.</p>
        </aside>
      </div>
      <div class="feature-grid">
        <article>
          <strong>Name</strong>
          <p>Use a short name such as harbor-notes. Letters, numbers, dots, and hyphens work.</p>
        </article>
        <article>
          <strong>First files</strong>
          <p>Every new room starts with design/brief.md, design/system.md, and agents/workflows.md.</p>
        </article>
        <article>
          <strong>Open or private</strong>
          <p>Open rooms appear on Explore. Private rooms stay on this desk.</p>
        </article>
        <article>
          <strong>Commits</strong>
          <p>Save edits, write a short message, and leave the change on the room.</p>
        </article>
      </div>
    `,
    "new"
  );
  const previewName = document.getElementById("preview-name");
  const previewDescription = document.getElementById("preview-description");
  const previewLetters = document.getElementById("preview-letters");
  const previewPill = document.getElementById("preview-pill");
  const syncPreview = () => {
    const name = document.getElementById("repo-name").value.trim() || "harbor-notes";
    const description =
      document.getElementById("repo-description").value.trim() || "What lives in this room?";
    const isPublic = document.getElementById("repo-public").checked;
    previewName.textContent = name;
    previewDescription.textContent = description;
    previewLetters.textContent = name.slice(0, 2);
    previewPill.textContent = isPublic ? "Open room" : "Private room";
    previewPill.classList.toggle("private", !isPublic);
  };
  document.getElementById("repo-form").addEventListener("input", syncPreview);
  document.getElementById("repo-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target;
    try {
      const data = await api("/api/repos", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.value,
          description: form.description.value,
          is_public: form.is_public.checked,
        }),
      });
      go(`/r/${data.repo.id}`);
    } catch (err) {
      document.getElementById("repo-error").textContent = err.message;
    }
  });
}

async function renderRepo(id, fileId) {
  const [data, workflowData] = await Promise.all([
    api(`/api/repos/${id}`),
    api("/api/workflows"),
  ]);
  const brief = data.files.find((item) => item.path === "design/brief.md");
  const system = data.files.find((item) => item.path === "design/system.md");
  const pipeline = data.files.find((item) => item.path === "agents/pipeline.md");
  const workflowsFile = data.files.find((item) => item.path === "agents/workflows.md");
  const review = data.files.find((item) => item.path === "agents/review.md");
  const starter = data.files.find((item) => item.path.startsWith("src/"));
  const readme = data.files.find((item) => item.path === "README.md");
  const workflows = workflowData.workflows || [];
  const selectedId =
    fileId ||
    (brief && brief.id) ||
    (system && system.id) ||
    (readme && readme.id) ||
    (data.files[0] && data.files[0].id);
  let file = null;
  if (selectedId) {
    file = (await api(`/api/repos/${id}/files/${selectedId}`)).file;
  }
  app.innerHTML = shell(
    `
      <div class="page-head room-head">
        <div>
          <div class="kicker">
            <a href="/u/${data.repo.owner}" data-link>${data.repo.owner}</a>
            / ${data.repo.is_public ? "open room" : "private room"}
          </div>
          <h1>${data.repo.name}</h1>
          <p class="lede">${data.repo.description || "No description yet."}</p>
          <div class="room-facts">
            <span>${data.files.length} ${data.files.length === 1 ? "file" : "files"}</span>
            <span>${data.commits.length} ${data.commits.length === 1 ? "commit" : "commits"}</span>
            <span>${data.repo.owner_name || data.repo.owner}</span>
          </div>
        </div>
        <div class="actions">
          <a class="btn secondary" href="/u/${data.repo.owner}" data-link>Open desk</a>
          <a class="btn secondary" href="/explore" data-link>All rooms</a>
        </div>
      </div>
      ${
        data.repo.cover
          ? `<img class="repo-cover" src="${data.repo.cover}" alt="" />`
          : `<div class="repo-cover room-cover-fallback" aria-hidden="true"><span>${escapeHtml(
              data.repo.name.slice(0, 2)
            )}</span></div>`
      }
      <div class="pipeline-strip panel">
        <div>
          <div class="kicker">Design and AI first</div>
          <p class="meta">Brief, then system design, then agent workflows. Code comes after that.</p>
        </div>
        <ol class="pipeline-steps">
          <li class="${brief ? "done" : ""}">Product brief</li>
          <li class="${system ? "done" : ""}">System design</li>
          <li class="${workflowsFile || pipeline ? "done" : ""}">Agent workflows</li>
          <li class="${starter ? "done" : ""}">Code and commits</li>
        </ol>
      </div>
      <div class="workflow-board">
        ${workflows
          .map((workflow) => {
            const done =
              (workflow.id === "design" && system) ||
              (workflow.id === "build" && starter) ||
              (workflow.id === "review" && review);
            return `
              <article class="panel workflow-card">
                <div class="kicker">${done ? "Ready" : "Workflow"}</div>
                <h3>${workflow.name}</h3>
                <p class="meta">${workflow.summary}</p>
                ${
                  data.can_edit
                    ? `<button class="btn coral" type="button" data-workflow="${workflow.id}">Run ${workflow.name.replace(" workflow", "")}</button>`
                    : `<p class="meta">Log in as the owner to run this workflow.</p>`
                }
              </article>
            `;
          })
          .join("")}
      </div>
      <div class="split">
        <aside class="panel">
          <h3>Files</h3>
          <div class="file-list">
            ${fileTree(data.files, id, selectedId)}
          </div>
          ${
            data.can_edit
              ? `<form class="stack" id="new-file" style="margin-top:16px">
                   <label>
                     New file
                     <input name="path" placeholder="notes/today.md" required />
                   </label>
                   <button class="btn secondary" type="submit">Add file</button>
                   <div class="error" id="file-error"></div>
                 </form>`
              : ""
          }
          <h3 style="margin-top:22px">Commits</h3>
          ${data.commits
            .map(
              (commit) => `
                <div class="commit">
                  <strong>${commit.message}</strong>
                  <div class="meta">${commit.username} · ${fmt(commit.created_at)}</div>
                </div>
              `
            )
            .join("")}
          ${
            data.can_edit
              ? `<form class="stack" id="commit-form" style="margin-top:12px">
                   <label>
                     Commit message
                     <input name="message" placeholder="Keep today's edits" required />
                   </label>
                   <button class="btn" type="submit">Leave a commit</button>
                 </form>`
              : ""
          }
        </aside>
        <section class="file-pane">
          ${
            file
              ? `<div class="page-head"><h2>${file.path}</h2></div>
                 ${filePreview(file, data.can_edit)}
                 ${
                   data.can_edit
                     ? `<div class="actions">
                          <button class="btn coral" id="save-file">Save file</button>
                          <span class="meta" id="save-state"></span>
                        </div>`
                     : ""
                 }`
              : `<p class="empty">This room has no files yet.</p>`
          }
        </section>
      </div>
    `,
    "desk"
  );

  const newFile = document.getElementById("new-file");
  if (newFile) {
    newFile.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const created = await api(`/api/repos/${id}/files`, {
          method: "POST",
          body: JSON.stringify({ path: event.target.path.value, content: "" }),
        });
        go(`/r/${id}/file/${created.file.id}`);
      } catch (err) {
        document.getElementById("file-error").textContent = err.message;
      }
    });
  }

  const save = document.getElementById("save-file");
  if (save) {
    save.addEventListener("click", async () => {
      const editor = document.getElementById("editor");
      if (!editor) return;
      await api(`/api/repos/${id}/files/${file.id}`, {
        method: "PUT",
        body: JSON.stringify({ content: editor.value }),
      });
      document.getElementById("save-state").textContent = "Saved";
    });
  }

  const commitForm = document.getElementById("commit-form");
  if (commitForm) {
    commitForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      await api(`/api/repos/${id}/commits`, {
        method: "POST",
        body: JSON.stringify({ message: event.target.message.value }),
      });
      render();
    });
  }

  document.querySelectorAll("[data-workflow]").forEach((button) => {
    button.addEventListener("click", async () => {
      const workflowId = button.dataset.workflow;
      button.disabled = true;
      button.textContent = "Running…";
      try {
        const result = await api(`/api/repos/${id}/workflows/${workflowId}`, {
          method: "POST",
          body: "{}",
        });
        if (result.file_id) go(`/r/${id}/file/${result.file_id}`);
        else render();
      } catch (err) {
        button.disabled = false;
        button.textContent = "Run again";
        alert(err.message);
      }
    });
  });
}

async function renderProfile(username) {
  const [data, { people }] = await Promise.all([
    api(`/api/users/${username}`),
    api("/api/people"),
  ]);
  const count = totals(data.repos);
  const others = people.filter((person) => person.username !== username);
  app.innerHTML = shell(
    `
      <section class="profile-hero panel">
        <span class="avatar avatar-lg">${initials(data.user.name)}</span>
        <div>
          <div class="kicker">Profile</div>
          <h1>${data.user.name}</h1>
          <p class="lede">@${data.user.username}${data.user.bio ? " · " + data.user.bio : ""}</p>
        </div>
      </section>
      <div class="stat-row">
        <div><strong>${data.repos.length}</strong><span>Visible rooms</span></div>
        <div><strong>${count.files}</strong><span>Files</span></div>
        <div><strong>${count.commits}</strong><span>Commits</span></div>
        <div><strong>@${data.user.username}</strong><span>Desk</span></div>
      </div>
      <div class="page-head">
        <div>
          <div class="kicker">Rooms</div>
          <h2>Work on this desk</h2>
        </div>
      </div>
      <div class="grid">${
        data.repos.map(roomCard).join("") || `<p class="empty">No visible rooms.</p>`
      }</div>
      <div class="page-head">
        <div>
          <div class="kicker">Nearby</div>
          <h2>Other desks</h2>
        </div>
        <a class="btn secondary" href="/explore" data-link>Explore rooms</a>
      </div>
      ${peopleStrip(others)}
    `,
    "profile"
  );
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function renderTour() {
  document.getElementById("tour")?.remove();
  document.querySelectorAll("[data-tour]").forEach((node) => {
    node.classList.remove("tour-target");
  });
  if (!state.user || state.tourStep === null) return;
  const step = TOUR[state.tourStep];
  const last = state.tourStep === TOUR.length - 1;
  const target = document.querySelector(`[data-tour="${step.highlight}"]`);
  if (target) target.classList.add("tour-target");
  const overlay = document.createElement("div");
  overlay.id = "tour";
  overlay.className = "tour";
  overlay.innerHTML = `
    <div class="tour-card">
      ${octopus("tour")}
      <div class="kicker">Step ${state.tourStep + 1} of ${TOUR.length}</div>
      <h2>${step.title}</h2>
      <p>${step.body}</p>
      <div class="tour-actions">
        <button class="btn secondary" id="tour-skip">Skip</button>
        <div class="tour-nav">
          ${state.tourStep > 0 ? `<button class="btn secondary" id="tour-back">Back</button>` : ""}
          <button class="btn coral" id="tour-next">${last ? "Done" : "Next"}</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

function finishGuide() {
  if (state.user) localStorage.setItem(guideKey(), "done");
  state.tourStep = null;
  renderTour();
  mountOctopuses();
}

async function render() {
  const me = await api("/api/me");
  state.user = me.user;
  const publicRooms = await api("/api/repos?scope=public");
  state.publicRepos = publicRooms.repos.slice().sort((a, b) => {
    const cover = Number(Boolean(b.cover)) - Number(Boolean(a.cover));
    if (cover) return cover;
    return a.name.localeCompare(b.name);
  });
  if (state.user) {
    const mine = await api("/api/repos?scope=mine");
    state.tourRoom = mine.repos[0] ? mine.repos[0].id : null;
  } else {
    state.tourRoom = null;
  }
  const onAuthPage = location.pathname === "/login" || location.pathname === "/signup";
  if (state.user && state.tourStep === null && !guideDone() && !onAuthPage) {
    state.tourStep = 0;
    if (location.pathname !== tourPath(TOUR[0])) {
      history.replaceState({}, "", tourPath(TOUR[0]));
    }
  }
  const path = location.pathname;
  try {
    if (path === "/login") await renderAuth("login");
    else if (path === "/signup") await renderAuth("signup");
    else if (path === "/explore") await renderExplore();
    else if (path === "/desk") await renderDesk();
    else if (path === "/new") await renderNew();
    else {
      const fileMatch = path.match(/^\/r\/(\d+)\/file\/(\d+)$/);
      const repoMatch = path.match(/^\/r\/(\d+)$/);
      const userMatch = path.match(/^\/u\/([a-z0-9-]+)$/);
      if (fileMatch) await renderRepo(fileMatch[1], fileMatch[2]);
      else if (repoMatch) await renderRepo(repoMatch[1]);
      else if (userMatch) await renderProfile(userMatch[1]);
      else await renderHome();
    }
  } catch (err) {
    app.innerHTML = shell(
      `<section class="panel">
         <h1>Could not open this page</h1>
         <p>${err.message}</p>
       </section>`,
      "home"
    );
  }
  renderTour();
  mountOctopuses();
  drawMermaid();
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-link]");
  if (!link) return;
  event.preventDefault();
  go(link.getAttribute("href"));
});

document.addEventListener("click", async (event) => {
  if (event.target.id === "logout") {
    await api("/api/logout", { method: "POST", body: "{}" });
    state.user = null;
    state.tourStep = null;
    go("/");
    return;
  }
  if (event.target.id === "show-guide") {
    state.tourStep = 0;
    go(tourPath(TOUR[0]));
    return;
  }
  const lastStep = state.tourStep === TOUR.length - 1;
  if (event.target.id === "tour-skip" || (event.target.id === "tour-next" && lastStep)) {
    finishGuide();
    return;
  }
  if (event.target.id === "tour-next") {
    state.tourStep += 1;
    go(tourPath(TOUR[state.tourStep]));
    return;
  }
  if (event.target.id === "tour-back") {
    state.tourStep -= 1;
    go(tourPath(TOUR[state.tourStep]));
  }
});

window.addEventListener("popstate", render);
window.addEventListener("mermaid-ready", drawMermaid);
render();
