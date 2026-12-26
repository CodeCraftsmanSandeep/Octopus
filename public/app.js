// Browser studio: routing, API calls, room views, and the skippable tour.
const app = document.getElementById("app");
const state = { user: null, tourStep: null, tourRoom: null };

const TOUR = [
  {
    title: "Welcome to your desk",
    body: "This is your desk. Every repository you own lives here as a room. Open a room to see its files, drawings, and commits.",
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
    body: "Use Open a room to create a repository. Give it a short name, a description, and choose whether visitors can see it.",
    path: "/new",
    highlight: "new",
  },
  {
    title: "Keep files and leave commits",
    body: "Inside a room, pick a file from the left, edit it, and save. When the change is ready, write a short commit message and leave the commit.",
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
  return `
    <div class="octopus octopus-${kind}">
      <video
        class="octopus-video"
        autoplay
        muted
        loop
        playsinline
        poster="/media/octopus-poster.png"
        aria-label="A real octopus swimming"
      >
        <source src="/media/octopus-swim.mp4" type="video/mp4" />
      </video>
    </div>
  `;
}

function playOctopusVideos() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".octopus-video").forEach((video) => {
    video.muted = true;
    if (reduce) {
      video.pause();
      return;
    }
    video.play().catch(() => {});
  });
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

function shell(content, active) {
  const user = state.user;
  return `
    <div class="shell">
      <aside class="rail">
        <a class="brand" href="/" data-link>
          ${octopus("mark")}
          <div>
            <strong>Octopus Studio</strong>
            <small>rooms for repositories</small>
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
        <div class="rail-foot">
          ${
            user
              ? `<div>${user.name}</div>
                 <button class="btn secondary" id="show-guide">How to use</button>
                 <button class="btn secondary" id="logout">Log out</button>`
              : `<a class="btn" href="/login" data-link>Log in</a>`
          }
        </div>
      </aside>
      <main class="main">${content}</main>
    </div>
  `;
}

function roomCard(repo) {
  return `
    <a class="room" href="/r/${repo.id}" data-link>
      ${repo.cover ? `<img class="room-cover" src="${repo.cover}" alt="" />` : ""}
      <span class="pill ${repo.is_public ? "" : "private"}">${
        repo.is_public ? "Open room" : "Private room"
      }</span>
      <h3>${repo.name}</h3>
      <p class="meta">${repo.description || "No description yet."}</p>
      <p class="meta">${repo.owner} · ${repo.file_count} ${
        repo.file_count === 1 ? "file" : "files"
      } · ${repo.commit_count} ${repo.commit_count === 1 ? "commit" : "commits"}</p>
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

function fileTree(files, repoId, selectedId) {
  const groups = new Map();
  for (const file of files) {
    const parts = file.path.split("/");
    const folder = parts.length > 1 ? parts.slice(0, -1).join("/") : "";
    if (!groups.has(folder)) groups.set(folder, []);
    groups.get(folder).push(file);
  }
  return [...groups.entries()]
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
  const lines = escapeHtml(text).split("\n");
  const html = [];
  let listOpen = false;
  const closeList = () => {
    if (listOpen) {
      html.push("</ul>");
      listOpen = false;
    }
  };
  for (const line of lines) {
    if (/^### /.test(line)) {
      closeList();
      html.push(`<h3>${line.slice(4)}</h3>`);
    } else if (/^## /.test(line)) {
      closeList();
      html.push(`<h2>${line.slice(3)}</h2>`);
    } else if (/^# /.test(line)) {
      closeList();
      html.push(`<h1>${line.slice(2)}</h1>`);
    } else if (/^\- /.test(line) || /^\d+\. /.test(line)) {
      if (!listOpen) {
        html.push("<ul>");
        listOpen = true;
      }
      html.push(`<li>${line.replace(/^\- /, "").replace(/^\d+\. /, "")}</li>`);
    } else if (!line.trim()) {
      closeList();
    } else {
      closeList();
      html.push(`<p>${line}</p>`);
    }
  }
  closeList();
  return html
    .join("")
    .replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" />')
    .replace(/`([^`]+)`/g, "<code>$1</code>");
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
  const [{ repos }, { people }] = await Promise.all([
    api("/api/repos?scope=public"),
    api("/api/people"),
  ]);
  app.innerHTML = shell(
    `
      <section class="hero">
        <div>
          <div class="kicker">Octopus Studio</div>
          <h1>A quieter home for the code you keep.</h1>
          <p class="lede">Octopus Studio is a small repository studio. People log in, open rooms, keep files, and leave commits. The layout is a desk and a set of rooms.</p>
          <div class="actions">
            ${
              state.user
                ? `<a class="btn coral" href="/desk" data-link>Go to my desk</a>`
                : `<a class="btn coral" href="/login" data-link>Log in to try it</a>`
            }
            <a class="btn secondary" href="/explore" data-link>Walk through public rooms</a>
          </div>
        </div>
        <div class="hero-octopus">
          ${octopus("hero")}
          <div class="panel demo-panel">
            <h3>Try a demo desk</h3>
            <p class="meta">Any of these usernames work with password <strong>octopus</strong>:</p>
            <p class="meta"><strong>demo</strong>, <strong>mira</strong>, <strong>arjun</strong>, <strong>lina</strong>, <strong>noah</strong></p>
            <p class="meta">Open a public room first, then log in if you want to edit.</p>
          </div>
        </div>
      </section>
      <div class="page-head" style="margin-top:28px">
        <div>
          <div class="kicker">People</div>
          <h2>Desks you can visit</h2>
        </div>
      </div>
      ${peopleStrip(people)}
      <div class="page-head" style="margin-top:28px">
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
  const [{ repos }, { people }] = await Promise.all([
    api("/api/repos?scope=public"),
    api("/api/people"),
  ]);
  app.innerHTML = shell(
    `
      <div class="page-head">
        <div>
          <div class="kicker">Explore</div>
          <h1>Public rooms</h1>
        </div>
      </div>
      ${peopleStrip(people)}
      <div class="grid">${repos.map(roomCard).join("")}</div>
    `,
    "explore"
  );
}

async function renderDesk() {
  if (!state.user) return go("/login");
  const { repos } = await api("/api/repos?scope=mine");
  app.innerHTML = shell(
    `
      <div class="page-head">
        <div>
          <div class="kicker">My desk</div>
          <h1>Your rooms</h1>
        </div>
        <a class="btn coral" href="/new" data-link>Open a room</a>
      </div>
      <div class="grid">${
        repos.map(roomCard).join("") || `<p class="empty">Your desk is empty. Open the first room.</p>`
      }</div>
    `,
    "desk"
  );
}

function renderAuth(mode) {
  const signup = mode === "signup";
  app.innerHTML = `
    <div class="auth-wrap">
      <section class="auth-card">
        <div class="auth-side">
          ${octopus("auth")}
          <div class="kicker">Octopus Studio</div>
          <h1>${signup ? "Make a desk." : "Come back to your desk."}</h1>
          <p>Log in to open rooms, keep files, and leave commits. Visitors can still walk through public rooms without an account.</p>
        </div>
        <form class="auth-form" id="auth-form">
          <h2>${signup ? "Create an account" : "Log in"}</h2>
          ${signup ? `<label>Name<input name="name" required /></label>` : ""}
          <label>Username<input name="username" required /></label>
          ${signup ? `<label>Email<input name="email" type="email" required /></label>` : ""}
          <label>Password<input name="password" type="password" required /></label>
          <div class="error" id="auth-error"></div>
          <button class="btn coral" type="submit">${signup ? "Create account" : "Log in"}</button>
          <div class="hint">Demo login: <strong>demo</strong> / <strong>octopus</strong></div>
          <p class="meta">${
            signup
              ? `Already have a desk? <a href="/login" data-link>Log in</a>`
              : `New here? <a href="/signup" data-link>Create an account</a>`
          }</p>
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
          <h1>Open a repository</h1>
        </div>
      </div>
      <form class="panel stack" id="repo-form" style="max-width:560px">
        <label>Name<input name="name" placeholder="harbor-notes" required /></label>
        <label>
          Description
          <textarea
            name="description"
            style="min-height:110px"
            placeholder="What lives in this room?"
          ></textarea>
        </label>
        <label>
          <span>
            <input type="checkbox" name="is_public" checked />
            Open room, visible to visitors
          </span>
        </label>
        <div class="error" id="repo-error"></div>
        <button class="btn coral" type="submit">Create room</button>
      </form>
    `,
    "new"
  );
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
  const data = await api(`/api/repos/${id}`);
  const readme = data.files.find((item) => item.path === "README.md");
  const selectedId = fileId || (readme && readme.id) || (data.files[0] && data.files[0].id);
  let file = null;
  if (selectedId) {
    file = (await api(`/api/repos/${id}/files/${selectedId}`)).file;
  }
  app.innerHTML = shell(
    `
      <div class="page-head">
        <div>
          <div class="kicker">
            <a href="/u/${data.repo.owner}" data-link>${data.repo.owner}</a>
            / ${data.repo.is_public ? "open room" : "private room"}
          </div>
          <h1>${data.repo.name}</h1>
          <p class="lede">${data.repo.description || "No description yet."}</p>
        </div>
      </div>
      ${data.repo.cover ? `<img class="repo-cover" src="${data.repo.cover}" alt="" />` : ""}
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
}

async function renderProfile(username) {
  const data = await api(`/api/users/${username}`);
  app.innerHTML = shell(
    `
      <div class="page-head">
        <div>
          <div class="kicker">Profile</div>
          <h1>${data.user.name}</h1>
          <p class="lede">@${data.user.username}${data.user.bio ? " · " + data.user.bio : ""}</p>
        </div>
      </div>
      <div class="grid">${
        data.repos.map(roomCard).join("") || `<p class="empty">No visible rooms.</p>`
      }</div>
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
  playOctopusVideos();
}

async function render() {
  const me = await api("/api/me");
  state.user = me.user;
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
  playOctopusVideos();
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
render();
