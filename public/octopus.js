// Cartoon developer octopus: watches the cursor and reacts when touched.
(function () {
  const REACTIONS = ["wave", "ink", "happy", "hide", "spin", "bubbles", "surprise", "blush"];
  const live = [];

  let pointer = { x: window.innerWidth / 2, y: window.innerHeight / 3 };
  let started = false;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function seeded(n) {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  }

  function cubic(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    };
  }

  class StudioOctopus {
    constructor(root) {
      this.root = root;
      this.kind = root.dataset.kind || "hero";
      this.reaction = "";
      this.reactionUntil = 0;
      this.nextReaction = 0;
      this.blinkUntil = 0;
      this.nextBlink = performance.now() + 1400 + Math.random() * 1600;
      this.look = { x: 0, y: 0 };
      this.head = { x: 0, y: 0 };
      this.particles = [];
      this.build();
      this.root.addEventListener("pointerdown", (event) => this.poke(event));
    }

    build() {
      this.root.replaceChildren();
      this.root.setAttribute("role", "img");
      this.root.setAttribute(
        "aria-label",
        "A cartoon developer octopus that watches the cursor. Tap it for a reaction."
      );
      const canvas = document.createElement("canvas");
      canvas.className = "octopus-canvas";
      canvas.setAttribute("aria-hidden", "true");
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.root.appendChild(canvas);
      this.resize();
      this.observer = new ResizeObserver(() => this.resize());
      this.observer.observe(this.root);
    }

    resize() {
      const rect = this.root.getBoundingClientRect();
      const size = Math.max(64, Math.round(Math.min(rect.width, rect.height) || 200));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = size * dpr;
      this.canvas.height = size * dpr;
      this.canvas.style.width = "100%";
      this.canvas.style.height = "100%";
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.size = size;
    }

    poke(event) {
      event.preventDefault();
      event.stopPropagation();
      const now = performance.now();
      const name = REACTIONS[this.nextReaction % REACTIONS.length];
      this.nextReaction += 1;
      this.reaction = name;
      this.reactionUntil = now + (name === "hide" ? 1500 : 1200);
      if (name === "ink") this.spawnInk();
      if (name === "bubbles" || name === "wave") this.spawnSparkles();
      if (name === "surprise" || name === "happy" || name === "blush") this.spawnSparkles();
      this.root.classList.add("is-poked");
      window.setTimeout(() => this.root.classList.remove("is-poked"), 280);
    }

    spawnInk() {
      for (let i = 0; i < 16; i += 1) {
        this.particles.push({
          kind: "ink",
          x: 0.5 + (Math.random() - 0.5) * 0.18,
          y: 0.7,
          vx: (Math.random() - 0.5) * 0.16,
          vy: 0.04 + Math.random() * 0.1,
          r: 0.02 + Math.random() * 0.04,
          life: 1,
        });
      }
    }

    spawnSparkles() {
      for (let i = 0; i < 14; i += 1) {
        this.particles.push({
          kind: "spark",
          x: 0.5 + (Math.random() - 0.5) * 0.4,
          y: 0.34 + (Math.random() - 0.5) * 0.22,
          vx: (Math.random() - 0.5) * 0.12,
          vy: (Math.random() - 0.5) * 0.12,
          r: 0.008 + Math.random() * 0.012,
          life: 1,
        });
      }
    }

    updateLook() {
      const rect = this.root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (Math.abs(rect.width - this.size) > 1) this.resize();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.36;
      const dx = pointer.x - cx;
      const dy = pointer.y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, dist / 220);
      this.look.x = lerp(this.look.x, (dx / dist) * reach, 0.2);
      this.look.y = lerp(this.look.y, (dy / dist) * reach, 0.2);
      this.head.x = lerp(this.head.x, this.look.x, 0.1);
      this.head.y = lerp(this.head.y, this.look.y, 0.1);
    }

    draw(now) {
      this.updateLook();
      const ctx = this.ctx;
      const s = this.size;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const reacting = now < this.reactionUntil;
      const reaction = reacting ? this.reaction : "";
      if (!reacting) this.reaction = "";

      if (now > this.nextBlink) {
        this.blinkUntil = now + 130;
        this.nextBlink = now + 1900 + Math.random() * 2200;
      }

      const blinking = now < this.blinkUntil || reaction === "happy";
      const t = reduce ? 0 : now / 1000;
      const hide = reaction === "hide" ? clamp((this.reactionUntil - now) / 1500, 0, 1) : 0;
      const hideScale = reaction === "hide" ? 0.7 + 0.3 * Math.abs(hide - 0.5) * 2 : 1;
      const spin = reaction === "spin" ? ((this.reactionUntil - now) / 1200) * Math.PI * 2 : 0;
      const bounce = reaction === "happy" ? Math.sin(t * 12) * s * 0.012 : 0;
      const pulse = reaction === "surprise" ? 1.05 : 1;

      ctx.clearRect(0, 0, s, s);
      ctx.save();
      roundRect(ctx, 0, 0, s, s, s * 0.14);
      ctx.clip();
      this.drawStudio(ctx, s, t, reduce);

      ctx.save();
      ctx.translate(s / 2 + this.head.x * s * 0.02, s / 2 + this.head.y * s * 0.012 + bounce);
      ctx.rotate(spin + this.head.x * 0.04);
      ctx.scale(hideScale * pulse, hideScale * pulse);
      ctx.translate(-s / 2, -s / 2);
      if (reaction === "hide" && hide > 0.35 && hide < 0.7) ctx.globalAlpha = 0.2;

      this.drawArms(ctx, s, t, reaction, "back");
      this.drawBody(ctx, s, reaction);
      this.drawArms(ctx, s, t, reaction, "front");
      this.drawFace(ctx, s, blinking, reaction);
      if (this.kind !== "mark") this.drawLaptop(ctx, s, t, reaction);
      this.drawArms(ctx, s, t, reaction, "hold");
      ctx.restore();

      this.drawParticles(ctx, s);
      ctx.restore();
    }

    drawStudio(ctx, s, t, reduce) {
      const bg = ctx.createLinearGradient(0, 0, 0, s);
      bg.addColorStop(0, "#e7f4f2");
      bg.addColorStop(0.55, "#f6f0e6");
      bg.addColorStop(1, "#efe4d4");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s, s);

      ctx.fillStyle = "rgba(31, 106, 100, 0.08)";
      ctx.beginPath();
      ctx.ellipse(s * 0.5, s * 0.9, s * 0.34, s * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();

      if (this.kind === "mark") return;

      const glyphs = ["{", "}", "</>", ";", "#"];
      ctx.font = `600 ${Math.max(10, s * 0.055)}px Outfit, sans-serif`;
      ctx.textAlign = "center";
      for (let i = 0; i < glyphs.length; i += 1) {
        const x = s * (0.14 + seeded(i + 3) * 0.72);
        const y = s * (0.12 + seeded(i + 8) * 0.28) + (reduce ? 0 : Math.sin(t * 0.8 + i) * s * 0.012);
        ctx.fillStyle = `rgba(31, 106, 100, ${0.16 + seeded(i) * 0.1})`;
        ctx.fillText(glyphs[i], x, y);
      }
    }

    armSpec(index, s, t, reaction) {
      const poses = [
        { base: -0.14, mid: -0.36, tip: -0.28, drop: 0.18, curl: -0.10 },
        { base: -0.11, mid: -0.30, tip: -0.24, drop: 0.26, curl: -0.08 },
        { base: -0.07, mid: -0.20, tip: -0.16, drop: 0.30, curl: -0.04 },
        { base: -0.03, mid: -0.10, tip: -0.08, drop: 0.28, curl: 0.02 },
        { base: 0.03, mid: 0.10, tip: 0.08, drop: 0.28, curl: -0.02 },
        { base: 0.07, mid: 0.20, tip: 0.16, drop: 0.30, curl: 0.04 },
        { base: 0.11, mid: 0.30, tip: 0.24, drop: 0.26, curl: 0.08 },
        { base: 0.14, mid: 0.36, tip: 0.28, drop: 0.18, curl: 0.10 },
      ];
      const pose = poses[index];
      const wave = Math.sin(t * 1.6 + index * 0.7);
      const flare = reaction === "surprise" || reaction === "wave" ? 1.08 : 1;
      const waveArm = reaction === "wave" && (index === 0 || index === 7);
      const holdLaptop = this.kind !== "mark" && (index === 3 || index === 4);
      const holdSide = index === 3 ? -1 : 1;
      const typing = holdLaptop ? Math.sin(t * 8 + index) * 0.01 : 0;

      const p0 = { x: s * (0.5 + pose.base), y: s * 0.5 };
      const p1 = {
        x: s * (0.5 + pose.mid * 0.7 * flare),
        y: s * (0.56 + wave * 0.01),
      };
      const p2 = {
        x: holdLaptop ? s * (0.5 + holdSide * 0.18) : s * (0.5 + pose.mid * flare),
        y: holdLaptop ? s * (0.64 + typing) : s * (waveArm ? 0.58 : 0.5 + pose.drop),
      };
      const p3 = {
        x: holdLaptop ? s * (0.5 + holdSide * 0.15) : s * (0.5 + pose.tip + pose.curl + wave * 0.015),
        y: holdLaptop ? s * 0.72 : s * (waveArm ? 0.48 : 0.5 + pose.drop - 0.1),
      };

      return { p0, p1, p2, p3, width: s * (index === 0 || index === 7 ? 0.042 : 0.038) };
    }

    drawArms(ctx, s, t, reaction, layer) {
      const order = layer === "back" ? [0, 1, 6, 7] : layer === "hold" ? [3, 4] : [2, 5];
      for (const index of order) {
        this.drawArm(ctx, this.armSpec(index, s, t, reaction));
      }
    }

    drawArm(ctx, spec) {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(spec.p0.x, spec.p0.y);
      ctx.bezierCurveTo(spec.p1.x, spec.p1.y, spec.p2.x, spec.p2.y, spec.p3.x, spec.p3.y);
      ctx.strokeStyle = "#b45145";
      ctx.lineWidth = spec.width + 3;
      ctx.stroke();
      ctx.strokeStyle = "#e07a62";
      ctx.lineWidth = spec.width;
      ctx.stroke();
    }

    drawBody(ctx, s, reaction) {
      const cx = s * 0.5;
      const cy = s * 0.38;
      const rx = s * 0.22;
      const ry = s * 0.24;

      ctx.save();
      ctx.shadowColor = "rgba(80, 40, 28, 0.18)";
      ctx.shadowBlur = s * 0.05;
      ctx.shadowOffsetY = s * 0.02;

      const body = ctx.createRadialGradient(cx - rx * 0.3, cy - ry * 0.4, rx * 0.1, cx, cy, rx * 1.2);
      body.addColorStop(0, reaction === "blush" ? "#ffd0c8" : "#f6b79a");
      body.addColorStop(0.55, reaction === "blush" ? "#ef8b86" : "#e07a62");
      body.addColorStop(1, "#c45448");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.bezierCurveTo(cx + rx * 1.15, cy - ry * 0.95, cx + rx * 1.2, cy + ry * 0.2, cx + rx * 0.72, cy + ry * 0.7);
      ctx.bezierCurveTo(cx + rx * 0.3, cy + ry * 1.02, cx - rx * 0.3, cy + ry * 1.02, cx - rx * 0.72, cy + ry * 0.7);
      ctx.bezierCurveTo(cx - rx * 1.2, cy + ry * 0.2, cx - rx * 1.15, cy - ry * 0.95, cx, cy - ry);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "#b45145";
      ctx.lineWidth = Math.max(1.4, s * 0.012);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 236, 220, 0.45)";
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.28, cy - ry * 0.38, rx * 0.28, ry * 0.16, -0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1f6a64";
      roundRect(ctx, cx - rx * 0.62, cy + ry * 0.42, rx * 1.24, ry * 0.68, s * 0.04);
      ctx.fill();
      ctx.fillStyle = "#185850";
      ctx.beginPath();
      ctx.ellipse(cx, cy + ry * 0.44, rx * 0.34, ry * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();

      if (this.kind !== "mark") {
        ctx.fillStyle = "#d7ece9";
        ctx.font = `700 ${Math.max(9, s * 0.055)}px Outfit, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("</>", cx, cy + ry * 0.78);
      }
    }

    drawFace(ctx, s, blinking, reaction) {
      this.drawEye(ctx, s, 0.4, 0.36, blinking, reaction);
      this.drawEye(ctx, s, 0.6, 0.36, blinking, reaction);
      this.drawGlasses(ctx, s);
      this.drawMouth(ctx, s, reaction);
    }

    drawEye(ctx, s, nx, ny, blinking, reaction) {
      const cx = nx * s;
      const cy = ny * s;
      const rx = s * (this.kind === "mark" ? 0.07 : 0.058);
      const ry = s * (this.kind === "mark" ? 0.078 : 0.066);
      const open = blinking ? 0.12 : reaction === "surprise" ? 1.16 : 1;

      ctx.fillStyle = "#fffaf3";
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry * open, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#8a3d38";
      ctx.lineWidth = Math.max(1, s * 0.008);
      ctx.stroke();

      if (!blinking) {
        const px = cx + this.look.x * rx * 0.34;
        const py = cy + this.look.y * ry * 0.3;
        ctx.fillStyle = "#1b1714";
        ctx.beginPath();
        ctx.ellipse(px, py, rx * 0.38, ry * 0.42 * open, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px - rx * 0.12, py - ry * 0.16, rx * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawGlasses(ctx, s) {
      const y = s * 0.36;
      const r = s * (this.kind === "mark" ? 0.09 : 0.078);
      ctx.strokeStyle = "#1b1714";
      ctx.lineWidth = Math.max(1.6, s * 0.016);
      ctx.beginPath();
      ctx.arc(s * 0.4, y, r, 0, Math.PI * 2);
      ctx.arc(s * 0.6, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.4 + r, y);
      ctx.lineTo(s * 0.6 - r, y);
      ctx.moveTo(s * 0.4 - r, y);
      ctx.lineTo(s * 0.28, y - s * 0.02);
      ctx.moveTo(s * 0.6 + r, y);
      ctx.lineTo(s * 0.72, y - s * 0.02);
      ctx.stroke();

      ctx.fillStyle = "rgba(215, 236, 233, 0.18)";
      ctx.beginPath();
      ctx.arc(s * 0.4, y, r * 0.86, 0, Math.PI * 2);
      ctx.arc(s * 0.6, y, r * 0.86, 0, Math.PI * 2);
      ctx.fill();
    }

    drawMouth(ctx, s, reaction) {
      ctx.strokeStyle = "#8a3d38";
      ctx.fillStyle = "#8a3d38";
      ctx.lineWidth = Math.max(1.4, s * 0.012);
      ctx.lineCap = "round";
      ctx.beginPath();
      if (reaction === "surprise") {
        ctx.ellipse(s * 0.5, s * 0.448, s * 0.02, s * 0.024, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (reaction === "happy") {
        ctx.arc(s * 0.5, s * 0.442, s * 0.038, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else {
        ctx.arc(s * 0.5, s * 0.444, s * 0.03, 0.2 * Math.PI, 0.8 * Math.PI);
        ctx.stroke();
      }
    }

    drawLaptop(ctx, s, t, reaction) {
      const x = s * 0.32;
      const y = s * 0.66;
      const w = s * 0.36;
      const h = s * 0.2;
      const hide = reaction === "hide";

      ctx.save();
      ctx.translate(s * 0.5, y + h * 0.4);
      ctx.rotate(hide ? 0.08 : 0);
      ctx.translate(-s * 0.5, -(y + h * 0.4));

      ctx.fillStyle = "#2a2420";
      roundRect(ctx, x, y, w, h * 0.72, s * 0.02);
      ctx.fill();
      ctx.fillStyle = "#1f6a64";
      roundRect(ctx, x + s * 0.018, y + s * 0.016, w - s * 0.036, h * 0.52, s * 0.012);
      ctx.fill();

      ctx.fillStyle = "#d7ece9";
      ctx.font = `700 ${Math.max(8, s * 0.04)}px Outfit, sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText("git commit", x + s * 0.04, y + s * 0.07);
      if (Math.sin(t * 6) > 0) {
        ctx.fillRect(x + s * 0.2, y + s * 0.078, s * 0.012, s * 0.028);
      }

      ctx.fillStyle = "#3a332e";
      roundRect(ctx, x - s * 0.02, y + h * 0.68, w + s * 0.04, h * 0.22, s * 0.015);
      ctx.fill();
      ctx.restore();
    }

    drawParticles(ctx, s) {
      this.particles = this.particles.filter((p) => p.life > 0);
      for (const p of this.particles) {
        p.x += p.vx * 0.016;
        p.y += p.vy * 0.016;
        p.life -= 0.018;
        ctx.globalAlpha = Math.max(0, p.life);
        if (p.kind === "ink") {
          ctx.fillStyle = "rgba(27, 23, 20, 0.55)";
          ctx.beginPath();
          ctx.arc(p.x * s, p.y * s, p.r * s * (1.4 - p.life), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "#d85a3a";
          ctx.beginPath();
          ctx.arc(p.x * s, p.y * s, p.r * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function mount() {
    live.length = 0;
    document.querySelectorAll("[data-octopus]").forEach((node) => {
      live.push(new StudioOctopus(node));
    });
    start();
  }

  function start() {
    if (started) return;
    started = true;
    window.addEventListener(
      "pointermove",
      (event) => {
        pointer = { x: event.clientX, y: event.clientY };
      },
      { passive: true }
    );
    window.addEventListener("resize", () => {
      live.forEach((octopus) => octopus.resize());
    });
    const loop = (now) => {
      live.forEach((octopus) => octopus.draw(now));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  window.StudioOctopus = { mount };
})();
