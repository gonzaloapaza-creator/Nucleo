/* Dibujo Canvas 2D. Escenario industrial cacheado, reactor, enemigos mecánicos y efectos.
   Nunca modifica la simulación: solo lee el estado del motor y reacciona a sus eventos. */
(() => {
  const N = window.Nucleo,
    W = N.WORLD,
    P = N.PALETTE,
    TAU = Math.PI * 2;
  const FONT = 'Bahnschrift, "Segoe UI", system-ui, sans-serif';
  const parse = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const hexA = (hex, a) => {
    const [r, g, b] = parse(hex);
    return `rgba(${r},${g},${b},${a})`;
  };
  const mix = (h1, h2, k, a = 1) => {
    const c1 = parse(h1),
      c2 = parse(h2);
    return `rgba(${Math.round(c1[0] + (c2[0] - c1[0]) * k)},${Math.round(
      c1[1] + (c2[1] - c1[1]) * k,
    )},${Math.round(c1[2] + (c2[2] - c1[2]) * k)},${a})`;
  };
  const hash = (i, j = 0) => {
    let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const LIMITS = {
    high: { particles: 380, sparks: 260, debris: 120, smoke: 70, decals: 40, motes: 48, texts: 16 },
    medium: { particles: 200, sparks: 150, debris: 60, smoke: 36, decals: 24, motes: 24, texts: 12 },
    low: { particles: 70, sparks: 60, debris: 0, smoke: 0, decals: 10, motes: 0, texts: 8 },
  };
  const METAL = { light: "#2C3F57", mid: "#1C2A3B", dark: "#0E1622", edge: "#3A5070" };

  class Renderer {
    constructor(canvas, prefs) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      if (!this.ctx) throw Error("Canvas 2D no disponible.");
      this.p = prefs;
      this.width = 1;
      this.height = 1;
      this.scale = 1;
      this.ox = 0;
      this.oy = 0;
      this.dpr = 1;
      this.time = 0;
      this.clear();
      this.slowFrames = 0;
      this.autoDrop = 0;
      this.bg = null;
      this.bgKey = "";
      this.motes = [];
      this.cracks = Array.from({ length: 14 }, (_, i) => ({
        a: hash(i, 7) * TAU,
        r0: 14 + hash(i, 8) * 16,
        len: 10 + hash(i, 9) * 18,
        bend: (hash(i, 10) - 0.5) * 1.6,
      }));
      this.resize();
    }
    get reduced() {
      return (
        this.p.motion === "reduce" ||
        (this.p.motion === "system" &&
          matchMedia("(prefers-reduced-motion: reduce)").matches)
      );
    }
    get quality() {
      if (this.p.quality === "auto")
        return ["high", "medium", "low"][Math.min(2, this.autoDrop)];
      return this.p.quality;
    }
    get low() {
      return this.quality === "low";
    }
    get limits() {
      return LIMITS[this.quality];
    }
    get fx() {
      return this.p.particles !== false && !this.reduced;
    }
    resize() {
      const r = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, r.width);
      this.height = Math.max(1, r.height);
      const q = this.quality,
        max = q === "high" ? 2 : q === "medium" ? 1.5 : 1;
      this.dpr = Math.min(
        devicePixelRatio || 1,
        max,
        Math.sqrt(4200000 / (this.width * this.height)),
      );
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.layout();
    }
    layout() {
      const portrait = this.height > this.width,
        screen = document.body.dataset.screen || "menu",
        menu = screen === "menu";
      const hud = document.getElementById("hud"),
        rect = hud && !hud.hidden ? hud.getBoundingClientRect() : null,
        shortLandscape = !portrait && this.height < 600;
      if (rect)
        document.documentElement.style.setProperty(
          "--hud-bottom",
          `${Math.round(rect.bottom)}px`,
        );
      const mission = document.getElementById("missionHud");
      const missionRect = mission && !mission.hidden ? mission.getBoundingClientRect() : null;
      let top = Math.max(portrait ? 146 : shortLandscape ? 58 : 76, rect ? rect.bottom + (shortLandscape ? 4 : 12) : 0, missionRect && portrait ? missionRect.bottom + 6 : 0),
        bottom = portrait
          ? document.body.classList.contains("touch-manual")
            ? 180
            : 160
          : shortLandscape
            ? 16
            : 38,
        sideSpace = portrait ? 24 : this.width < 650 ? 220 : 300,
        centerX = this.width / 2;
      if (menu) {
        // Portada: el reactor ocupa el lado libre del panel de inicio.
        if (portrait) {
          top = 70;
          bottom = this.height * 0.5;
          sideSpace = 40;
        } else if (this.width >= 900) {
          centerX = this.width * 0.67;
          sideSpace = this.width * 0.48;
          top = 70;
          bottom = 40;
        } else {
          top = 60;
          bottom = 30;
          sideSpace = this.width * 0.55;
          centerX = this.width * 0.7;
        }
      }
      const available = Math.max(100, this.height - top - bottom);
      // El campo útil es circular. Se conserva entero sin comprimirlo al rectángulo 900 × 660.
      // En pantallas bajas se ajusta al radio de aparición (294) y el borde decorativo puede quedar bajo el HUD.
      const span = shortLandscape && !menu ? 620 : 700;
      this.scale = Math.max(
        0.1,
        Math.min((this.width - sideSpace) / span, available / span),
      );
      this.ox = centerX - W.cx * this.scale;
      this.oy = top + available / 2 - W.cy * this.scale;
      this.bgKey = "";
    }
    world(clientX, clientY) {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: (clientX - r.left - this.ox) / this.scale,
        y: (clientY - r.top - this.oy) / this.scale,
      };
    }
    clear() {
      this.particles = [];
      this.sparks = [];
      this.debris = [];
      this.smoke = [];
      this.rays = [];
      this.rings = [];
      this.texts = [];
      this.decals = [];
      this.shieldHits = [];
      this.coreHits = [];
      this.shake = 0;
      this.flash = 0;
      this.recoil = 0;
      this.muzzle = 0;
      this.death = 0;
      this.smokeTimer = 0;
      this.sparkTimer = 0;
    }
    /* ---------- generadores de efectos ---------- */
    burst(x, y, color, count = 12, speed = 110) {
      if (!this.fx) return;
      const L = this.limits;
      count = Math.ceil(count * (this.low ? 0.35 : this.quality === "medium" ? 0.65 : 1));
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU,
          v = 30 + Math.random() * speed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0.3 + Math.random() * 0.4,
          max: 0.7,
          color,
          r: 1.5 + Math.random() * 1.5,
        });
      }
      if (this.particles.length > L.particles)
        this.particles.splice(0, this.particles.length - L.particles);
    }
    spark(x, y, color, count = 6, dir = null, spread = TAU) {
      if (!this.fx) return;
      const L = this.limits;
      count = Math.ceil(count * (this.low ? 0.4 : 1));
      for (let i = 0; i < count; i++) {
        const a = dir === null ? Math.random() * TAU : dir + (Math.random() - 0.5) * spread,
          v = 90 + Math.random() * 220;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0.15 + Math.random() * 0.3,
          color,
        });
      }
      if (this.sparks.length > L.sparks)
        this.sparks.splice(0, this.sparks.length - L.sparks);
    }
    shatter(x, y, color, count = 6, size = 4) {
      if (!this.fx) return;
      const L = this.limits;
      if (!L.debris) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU,
          v = 40 + Math.random() * 120;
        this.debris.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          rot: Math.random() * TAU,
          vr: (Math.random() - 0.5) * 12,
          life: 0.6 + Math.random() * 0.7,
          max: 1.3,
          size: size * (0.6 + Math.random() * 0.8),
          color,
          sides: 3 + Math.floor(Math.random() * 3),
        });
      }
      if (this.debris.length > L.debris)
        this.debris.splice(0, this.debris.length - L.debris);
    }
    puff(x, y, count = 3, r = 6) {
      if (!this.fx) return;
      const L = this.limits;
      if (!L.smoke) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU,
          v = 8 + Math.random() * 22;
        this.smoke.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 14,
          life: 0.8 + Math.random() * 0.8,
          max: 1.6,
          r: r * (0.7 + Math.random() * 0.6),
        });
      }
      if (this.smoke.length > L.smoke)
        this.smoke.splice(0, this.smoke.length - L.smoke);
    }
    ring(x, y, radius, color, { life = 0.45, width = 3, fill = false, grow = 0.5 } = {}) {
      this.rings.push({ x, y, radius, color, life, max: life, width, fill, grow });
      if (this.rings.length > 40) this.rings.shift();
    }
    decal(x, y, r = 14) {
      const L = this.limits;
      this.decals.push({ x, y, r, life: 28, max: 28 });
      if (this.decals.length > L.decals)
        this.decals.splice(0, this.decals.length - L.decals);
    }
    text(x, y, text, color = P.accent) {
      if (this.reduced) return;
      this.texts.push({ x, y, text, color, life: 0.85 });
      if (this.texts.length > this.limits.texts) this.texts.shift();
    }
    /* ---------- eventos del motor ---------- */
    event(type, d, s) {
      const low = this.low;
      if (type === "shot") {
        this.rays.push({ ...d, life: 0.11 });
        this.recoil = 1;
        this.muzzle = 1;
        if (this.rays.length > 30) this.rays.shift();
      }
      if (type === "chain") {
        const pts = [],
          n = 5;
        for (let i = 0; i <= n; i++) {
          const k = i / n,
            j = i === 0 || i === n ? 0 : (Math.random() - 0.5) * 16;
          pts.push({
            x: d.x + (d.toX - d.x) * k - (d.toY - d.y) * 0.02 * j,
            y: d.y + (d.toY - d.y) * k + (d.toX - d.x) * 0.02 * j,
          });
        }
        this.rays.push({ chain: true, pts, life: 0.18 });
      }
      if (type === "satellite")
        this.rays.push({
          x: W.cx + Math.cos(this.time) * 70,
          y: W.cy + Math.sin(this.time) * 70,
          toX: d.x,
          toY: d.y,
          beam: true,
          life: 0.12,
        });
      if (type === "hit") {
        const dir = Math.atan2(d.y - W.cy, d.x - W.cx);
        if (d.shielded) {
          this.ring(d.x, d.y, d.radius + 6, N.ENEMIES.tank.color, { life: 0.25, width: 2, grow: 0.1 });
          this.spark(d.x, d.y, N.ENEMIES.tank.color, 2, dir + Math.PI, 1.2);
        } else if (d.armored) {
          this.spark(d.x, d.y, P.accent, 4, dir + Math.PI, 1.6);
          this.burst(d.x, d.y, "#FFF4E0", 2, 60);
        } else {
          this.spark(d.x, d.y, d.color, 3, dir + Math.PI, 1.8);
          this.burst(d.x, d.y, d.color, 2, 70);
        }
      }
      if (type === "destroy") {
        const color = N.ENEMIES[d.type].color,
          boss = d.type === "boss",
          big = boss || d.type === "tank" || d.type === "splitter";
        this.burst(d.x, d.y, color, boss ? 40 : big ? 18 : 10, boss ? 220 : 130);
        this.spark(d.x, d.y, "#FFF1D6", boss ? 26 : 8);
        this.shatter(d.x, d.y, color, boss ? 18 : big ? 8 : 4, boss ? 7 : 4);
        this.puff(d.x, d.y, boss ? 8 : big ? 3 : 1, boss ? 16 : 7);
        this.ring(d.x, d.y, boss ? 90 : big ? 40 : 24, color, {
          life: boss ? 0.7 : 0.35,
          width: boss ? 4 : 2,
          grow: 0.3,
        });
        if (boss)
          this.ring(d.x, d.y, 140, "#FFFFFF", { life: 0.5, width: 2, grow: 0.3 });
        this.decal(d.x, d.y, boss ? 40 : big ? 22 : 14);
        this.text(d.x, d.y - 15, `+${d.reward}`);
        if (boss && this.p.shake !== false) this.shake = Math.max(this.shake, 5);
      }
      if (type === "crash") {
        this.spark(d.x, d.y, N.ENEMIES[d.type].color, 6);
        this.decal(d.x, d.y, 12);
      }
      if (type === "spawn") {
        this.ring(d.x, d.y, 18, N.ENEMIES[d.type].color, { life: 0.3, width: 2, grow: 0.2 });
        this.burst(d.x, d.y, N.ENEMIES[d.type].color, 4, 50);
      }
      if (type === "enemyShot")
        this.spark(d.x, d.y, d.type === "boss" ? N.ENEMIES.boss.color : P.tech, 3);
      if (type === "pulse") {
        this.rings.push({
          x: W.cx,
          y: W.cy,
          radius: d.radius || N.PULSE_RADIUS,
          color: P.energy,
          life: 0.6,
          max: 0.6,
          width: 5,
          grow: 0.22,
          pulse: true,
        });
        this.spark(W.cx, W.cy, P.energy, low ? 8 : 24);
        if (this.p.shake !== false) this.shake = Math.max(this.shake, 2.5);
      }
      if (type === "heal")
        this.ring(d.x, d.y, 80, N.ENEMIES.support.color, { life: 0.45, width: 1.5, grow: 0.4 });
      if (type === "damage") {
        if (this.p.shake !== false) this.shake = Math.max(this.shake, 3);
        this.flash = 0.25;
        this.coreHits.push({ angle: d.angle, life: 0.5 });
        this.spark(
          W.cx + Math.cos(d.angle) * 34,
          W.cy + Math.sin(d.angle) * 34,
          P.danger,
          8,
          d.angle,
          1.4,
        );
        if (this.coreHits.length > 8) this.coreHits.shift();
      }
      if (type === "shield") {
        this.shieldHits.push({ angle: d?.angle ?? 0, life: 0.6 });
        this.spark(
          W.cx + Math.cos(d?.angle ?? 0) * 64,
          W.cy + Math.sin(d?.angle ?? 0) * 64,
          P.tech,
          10,
          d?.angle ?? 0,
          1.2,
        );
        if (this.shieldHits.length > 6) this.shieldHits.shift();
      }
      if (type === "bossPhase")
        this.ring(W.cx, W.cy, 300, N.ENEMIES.boss.color, { life: 0.7, width: 2, grow: 0.5 });
      if (type === "over") {
        this.death = 0.001;
        this.burst(W.cx, W.cy, P.danger, 60, 220);
        this.spark(W.cx, W.cy, "#FFE2D0", 40);
        this.shatter(W.cx, W.cy, METAL.edge, 24, 7);
        this.puff(W.cx, W.cy, 10, 18);
        this.ring(W.cx, W.cy, 120, P.danger, { life: 0.8, width: 5, grow: 0.5 });
        this.ring(W.cx, W.cy, 220, "#FFFFFF", { life: 0.9, width: 2, grow: 0.7 });
        this.flash = 0.45;
        if (this.p.shake !== false) this.shake = 7;
      }
      if (type === "purchase" || type === "relic")
        this.ring(W.cx, W.cy, 70, type === "relic" ? P.tech : P.accent, {
          life: 0.5,
          width: 2,
          grow: 0.4,
        });
    }
    /* ---------- primitivas ---------- */
    circle(x, y, r, color, fill = true, width = 1) {
      const c = this.ctx;
      c.beginPath();
      c.arc(x, y, Math.max(0, r), 0, TAU);
      c.lineWidth = width;
      c[fill ? "fillStyle" : "strokeStyle"] = color;
      fill ? c.fill() : c.stroke();
    }
    polygon(r, n, angle = 0, x = 0, y = 0) {
      const c = this.ctx;
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const a = angle + (TAU * i) / n;
        i
          ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
          : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      c.closePath();
    }
    rrect(x, y, w, h, r) {
      const c = this.ctx;
      r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }
    metal(x0, y0, x1, y1, light = METAL.light, dark = METAL.dark) {
      const g = this.ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, light);
      g.addColorStop(0.55, METAL.mid);
      g.addColorStop(1, dark);
      return g;
    }
    glow(color, blur) {
      const c = this.ctx;
      if (this.quality === "high" && blur) {
        c.shadowColor = color;
        c.shadowBlur = blur;
      } else c.shadowBlur = 0;
    }
    noGlow() {
      this.ctx.shadowBlur = 0;
    }
    shadow(x, y, r) {
      const c = this.ctx,
        g = c.createRadialGradient(x, y + r * 0.35, 0, x, y + r * 0.35, r * 1.3);
      g.addColorStop(0, "rgba(0,0,0,0.45)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x, y + r * 0.35, r * 1.3, r * 0.75, 0, 0, TAU);
      c.fill();
    }
    /* ---------- fondo cacheado ---------- */
    buildBackground() {
      const key = [this.canvas.width, this.canvas.height, this.ox | 0, this.oy | 0, this.scale.toFixed(4), this.quality, this.scenario || 1].join("|");
      if (key === this.bgKey && this.bg) return;
      this.bgKey = key;
      const off = (this.bg ||= document.createElement("canvas"));
      off.width = this.canvas.width;
      off.height = this.canvas.height;
      const main = this.ctx,
        c = off.getContext("2d");
      this.ctx = c;
      const q = this.quality;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.fillStyle = P.bg;
      c.fillRect(0, 0, this.width, this.height);
      c.translate(this.ox, this.oy);
      c.scale(this.scale, this.scale);
      const x0 = -this.ox / this.scale,
        y0 = -this.oy / this.scale,
        x1 = (this.width - this.ox) / this.scale,
        y1 = (this.height - this.oy) / this.scale;
      // Placas del suelo
      const size = 96;
      for (let i = Math.floor(x0 / size) - 1; i <= Math.ceil(x1 / size); i++)
        for (let j = Math.floor(y0 / size) - 1; j <= Math.ceil(y1 / size); j++) {
          const h = hash(i, j),
            x = i * size,
            y = j * size;
          c.fillStyle = mix(P.surface, P.bg, 0.35 + h * 0.3);
          c.fillRect(x, y, size, size);
          c.strokeStyle = "rgba(0,0,0,0.55)";
          c.lineWidth = 2;
          c.strokeRect(x + 1, y + 1, size - 2, size - 2);
          c.strokeStyle = "rgba(255,255,255,0.045)";
          c.lineWidth = 1;
          c.strokeRect(x + 4.5, y + 4.5, size - 9, size - 9);
          if (q !== "low") {
            c.fillStyle = "rgba(255,255,255,0.09)";
            for (const [dx, dy] of [[9, 9], [size - 9, 9], [9, size - 9], [size - 9, size - 9]]) {
              c.beginPath();
              c.arc(x + dx, y + dy, 1.6, 0, TAU);
              c.fill();
            }
            if (h > 0.82) {
              c.strokeStyle = "rgba(0,0,0,0.35)";
              c.lineWidth = 2;
              for (let k = 1; k < 7; k++) {
                c.beginPath();
                c.moveTo(x + 18, y + 14 + k * 10);
                c.lineTo(x + size - 18, y + 14 + k * 10);
                c.stroke();
              }
            } else if (h < 0.07) {
              c.fillStyle = hexA(P.accent, 0.16);
              c.beginPath();
              c.moveTo(x + 6, y + 6);
              c.lineTo(x + 34, y + 6);
              c.lineTo(x + 6, y + 34);
              c.closePath();
              c.fill();
            }
          }
        }
      // Luz central y viñeta exterior
      let g = c.createRadialGradient(W.cx, W.cy, 20, W.cx, W.cy, 300);
      g.addColorStop(0, hexA(P.energy, 0.16));
      g.addColorStop(0.55, hexA(P.energy, 0.04));
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(x0, y0, x1 - x0, y1 - y0);
      g = c.createRadialGradient(W.cx, W.cy, 330, W.cx, W.cy, 760);
      g.addColorStop(0, "rgba(4,7,12,0)");
      g.addColorStop(1, "rgba(4,7,12,0.82)");
      c.fillStyle = g;
      c.fillRect(x0, y0, x1 - x0, y1 - y0);
      // Maquinaria ambiental fuera del campo (solo decorativa)
      const blocks = [
        [40, 40, 150, 76], [710, 40, 150, 76], [40, 544, 150, 76], [710, 544, 150, 76],
        [-220, 250, 120, 160], [1000, 250, 120, 160],
      ];
      for (const [bx, by, bw, bh] of blocks) {
        if (bx + bw < x0 || bx > x1 || by + bh < y0 || by > y1) continue;
        c.fillStyle = "rgba(0,0,0,0.4)";
        this.rrect(bx + 4, by + 8, bw, bh, 6);
        c.fill();
        c.fillStyle = this.metal(bx, by, bx, by + bh);
        this.rrect(bx, by, bw, bh, 6);
        c.fill();
        c.strokeStyle = METAL.edge;
        c.lineWidth = 1.2;
        c.stroke();
        c.strokeStyle = "rgba(0,0,0,0.5)";
        c.lineWidth = 3;
        const vertical = bh > bw;
        for (let k = 1; k <= 5; k++) {
          c.beginPath();
          if (vertical) {
            c.moveTo(bx + 14, by + 20 + k * (bh - 40) / 6);
            c.lineTo(bx + bw - 14, by + 20 + k * (bh - 40) / 6);
          } else {
            c.moveTo(bx + 20 + k * (bw - 40) / 6, by + 14);
            c.lineTo(bx + 20 + k * (bw - 40) / 6, by + bh - 14);
          }
          c.stroke();
        }
        c.fillStyle = hexA(P.accent, 0.7);
        c.fillRect(bx + 10, by + bh - 14, 6, 4);
        c.fillStyle = hexA(P.energy, 0.7);
        c.fillRect(bx + 20, by + bh - 14, 6, 4);
        c.fillStyle = hexA(P.accent, 0.25);
        for (let k = 0; k < 6; k++) c.fillRect(bx + bw - 40 + k * 6, by + 6, 3, 5);
      }
      // Tuberías superior e inferior
      for (const py of [-30, 690]) {
        if (py + 16 < y0 || py - 16 > y1) continue;
        c.fillStyle = this.metal(0, py - 12, 0, py + 12, "#33475F", "#0B121C");
        c.fillRect(x0, py - 12, x1 - x0, 24);
        c.strokeStyle = METAL.edge;
        c.lineWidth = 1;
        c.strokeRect(x0, py - 12, x1 - x0, 24);
        c.fillStyle = "rgba(0,0,0,0.45)";
        for (let x = Math.floor(x0 / 140) * 140; x < x1; x += 140) c.fillRect(x, py - 15, 18, 30);
      }
      // Conductos hacia el reactor
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * TAU) / 6;
        c.save();
        c.translate(W.cx, W.cy);
        c.rotate(a);
        c.fillStyle = "rgba(0,0,0,0.5)";
        c.fillRect(100, -11, 236, 22);
        c.fillStyle = this.metal(0, -9, 0, 9, "#2A3C53", "#0A1119");
        c.fillRect(100, -9, 236, 18);
        c.fillStyle = "rgba(0,0,0,0.6)";
        c.fillRect(100, -2.5, 236, 5);
        c.strokeStyle = METAL.edge;
        c.lineWidth = 1;
        c.strokeRect(100, -9, 236, 18);
        c.fillStyle = this.metal(0, -13, 0, 13, "#3A5070", "#101925");
        for (let r = 140; r < 330; r += 60) c.fillRect(r, -13, 10, 26);
        c.restore();
      }
      // Plataforma interior
      g = c.createRadialGradient(W.cx, W.cy - 20, 10, W.cx, W.cy, 100);
      g.addColorStop(0, "rgba(44,63,87,0.55)");
      g.addColorStop(1, "rgba(18,28,43,0.35)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(W.cx, W.cy, 100, 0, TAU);
      c.fill();
      c.strokeStyle = METAL.edge;
      c.lineWidth = 2;
      c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.4)";
      c.lineWidth = 1.5;
      for (let k = 0; k < 12; k++) {
        const a = (k * TAU) / 12 + Math.PI / 12;
        c.beginPath();
        c.moveTo(W.cx + Math.cos(a) * 58, W.cy + Math.sin(a) * 58);
        c.lineTo(W.cx + Math.cos(a) * 99, W.cy + Math.sin(a) * 99);
        c.stroke();
      }
      // Anillos base: pulso (210) y aparición (294)
      c.setLineDash([3, 9]);
      c.strokeStyle = "rgba(166,181,200,0.12)";
      c.lineWidth = 1;
      c.beginPath();
      c.arc(W.cx, W.cy, N.PULSE_RADIUS, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      c.strokeStyle = "rgba(166,181,200,0.16)";
      c.beginPath();
      c.arc(W.cx, W.cy, W.spawnRadius, 0, TAU);
      c.stroke();
      c.fillStyle = "rgba(166,181,200,0.3)";
      for (let k = 0; k < 24; k++) {
        const a = (k * TAU) / 24;
        c.save();
        c.translate(W.cx + Math.cos(a) * W.spawnRadius, W.cy + Math.sin(a) * W.spawnRadius);
        c.rotate(a);
        c.fillRect(-1, -1, k % 6 === 0 ? 12 : 5, 2);
        c.restore();
      }
      // Borde blindado y franja de seguridad
      c.lineWidth = 14;
      c.strokeStyle = this.metal(W.cx, W.cy - 330, W.cx, W.cy + 330, "#2E4259", "#0B121C");
      c.beginPath();
      c.arc(W.cx, W.cy, 325, 0, TAU);
      c.stroke();
      c.lineWidth = 1;
      c.strokeStyle = METAL.edge;
      for (const r of [318, 332]) {
        c.beginPath();
        c.arc(W.cx, W.cy, r, 0, TAU);
        c.stroke();
      }
      for (let k = 0; k < 30; k++) {
        const a = (k * TAU) / 30;
        this.circle(W.cx + Math.cos(a) * 325, W.cy + Math.sin(a) * 325, 2.2, "rgba(0,0,0,0.6)");
        this.circle(W.cx + Math.cos(a) * 325 - 0.6, W.cy + Math.sin(a) * 325 - 0.6, 1.4, "rgba(255,255,255,0.16)");
      }
      c.lineWidth = 7;
      for (let k = 0; k < 36; k++) {
        c.strokeStyle = k % 2 ? hexA(P.accent, 0.3) : "rgba(0,0,0,0.5)";
        c.beginPath();
        c.arc(W.cx, W.cy, 343, (k * TAU) / 36, ((k + 1) * TAU) / 36);
        c.stroke();
      }
      this.decorateScenario?.(c, this.scenario || 1, {x0,y0,x1,y1});
      this.ctx = main;
    }
    /* ---------- bucle de dibujo ---------- */
    draw(engine, dt, rawDt = dt) {
      const s = engine.s;
      this.scenario = s.playlist === "campaign" ? s.chapter : 1;
      if (this.p.quality === "auto" && s.phase === "combat" && rawDt > 0.026)
        this.slowFrames++;
      else this.slowFrames = Math.max(0, this.slowFrames - 1);
      if (this.slowFrames > 180 && this.autoDrop < 2) {
        this.autoDrop++;
        this.slowFrames = 0;
        this.resize();
      }
      const c = this.ctx,
        move = this.reduced ? 0 : dt;
      this.time += move;
      const t = this.time;
      this.buildBackground();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.drawImage(this.bg, 0, 0);
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.save();
      c.translate(this.ox, this.oy);
      c.scale(this.scale, this.scale);
      const shaking = !this.reduced && this.p.shake !== false && this.shake > 0;
      if (shaking)
        c.translate(Math.sin(t * 93) * this.shake, Math.cos(t * 71) * this.shake);
      this.shake = Math.max(0, this.shake - dt * 18);
      this.flash = Math.max(0, this.flash - dt);
      this.recoil = Math.max(0, this.recoil - dt * 9);
      this.muzzle = Math.max(0, this.muzzle - dt * 14);
      if (s.phase === "over") this.death += dt;
      const playing = ["combat", "paused"].includes(s.phase),
        menu = s.phase === "menu";
      c.globalAlpha = playing || menu ? 1 : s.phase === "over" ? 0.75 : 0.4;
      this.stage(engine, t, dt);
      for (const d of this.decals) {
        d.life -= dt;
        const g = c.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
        g.addColorStop(0, `rgba(0,0,0,${0.55 * (d.life / d.max)})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(d.x, d.y, d.r, 0, TAU);
        c.fill();
      }
      for (const sp of engine.spawns) this.telegraph(sp, t);
      for (const e of engine.enemies) this.shadow(e.x, e.y, e.radius);
      for (const e of engine.enemies) this.enemy(e, engine.marked === e.id, t);
      for (const p of engine.projectiles) this.bolt(p);
      this.core(s, t, dt, engine);
      this.rays = this.rays.filter((r) => r.life > 0);
      for (const r of this.rays) this.ray(r, dt);
      this.effects(dt);
      c.globalAlpha = 1;
      if (!s.auto && s.phase === "combat" && this.p.reticle !== false)
        this.reticle(engine.input, t);
      c.restore();
      this.overlay(s, t);
    }
    stage(engine, t, dt) {
      const c = this.ctx,
        s = engine.s,
        q = this.quality,
        hpRatio = N.clamp(s.hp / s.maxHp, 0, 1),
        boss = engine.enemies.some((e) => e.type === "boss" && e.hp > 0),
        alert = boss ? 1 : s.wave >= 12 ? 0.45 : s.wave >= 5 ? 0.22 : 0.08;
      // Flujo de energía por los conductos
      c.save();
      c.lineWidth = 3;
      c.lineCap = "round";
      c.strokeStyle = hexA(P.energy, (0.12 + 0.3 * hpRatio) * (s.phase === "over" ? 0.15 : 1));
      if (q !== "low" && !this.reduced) {
        c.setLineDash([10, 26]);
        c.lineDashOffset = (t * 55) % 36;
      } else c.setLineDash([10, 26]);
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * TAU) / 6;
        c.beginPath();
        c.moveTo(W.cx + Math.cos(a) * 330, W.cy + Math.sin(a) * 330);
        c.lineTo(W.cx + Math.cos(a) * 60, W.cy + Math.sin(a) * 60);
        c.stroke();
      }
      c.setLineDash([]);
      c.restore();
      // Lámparas del borde: parpadeo lento según la alerta
      const blink = 0.55 + 0.45 * Math.sin(t * (boss ? 3 : 1.6));
      for (let k = 0; k < 12; k++) {
        const a = Math.PI / 12 + (k * TAU) / 12,
          x = W.cx + Math.cos(a) * 325,
          y = W.cy + Math.sin(a) * 325,
          color = boss ? P.danger : P.accent;
        this.circle(x, y, 3.5, "rgba(0,0,0,0.6)");
        this.glow(color, 10);
        this.circle(x, y, 2.4, hexA(color, 0.2 + 0.7 * alert * blink));
        this.noGlow();
      }
      // Anillo del pulso: estado de carga visible por forma, no solo por color
      const cooldown = N.pulseCooldown(s.levels.pulse),
        ready = s.pulseTimer <= 0;
      c.lineWidth = 1.5;
      if (ready) {
        c.setLineDash([]);
        c.strokeStyle = hexA(P.energy, playingAlpha(s) * (0.4 + 0.2 * Math.sin(t * 2)));
        c.beginPath();
        c.arc(W.cx, W.cy, N.PULSE_RADIUS, 0, TAU);
        c.stroke();
      } else {
        c.setLineDash([2, 8]);
        c.strokeStyle = "rgba(166,181,200,0.18)";
        c.beginPath();
        c.arc(W.cx, W.cy, N.PULSE_RADIUS, 0, TAU);
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = hexA(P.energy, 0.5);
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(W.cx, W.cy, N.PULSE_RADIUS, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - s.pulseTimer / cooldown));
        c.stroke();
      }
      // Escáner perimetral
      if (!this.reduced) {
        c.strokeStyle = hexA(P.energy, 0.22);
        c.lineWidth = 2;
        c.beginPath();
        c.arc(W.cx, W.cy, W.spawnRadius, t * 0.5, t * 0.5 + 0.5);
        c.stroke();
      }
      // Partículas ambientales
      const L = this.limits;
      if (L.motes && !this.reduced) {
        while (this.motes.length < L.motes) {
          const a = Math.random() * TAU,
            r = Math.random() * 330;
          this.motes.push({
            x: W.cx + Math.cos(a) * r,
            y: W.cy + Math.sin(a) * r,
            vx: (Math.random() - 0.5) * 6,
            vy: -3 - Math.random() * 6,
            s: 0.7 + Math.random() * 1.1,
            o: Math.random() * TAU,
          });
        }
        for (const m of this.motes) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (Math.hypot(m.x - W.cx, m.y - W.cy) > 335) {
            const a = Math.random() * TAU;
            m.x = W.cx + Math.cos(a) * 320;
            m.y = W.cy + Math.sin(a) * 320;
            m.vy = -3 - Math.random() * 6;
          }
          this.circle(m.x, m.y, m.s, hexA(P.energy, 0.12 + 0.12 * Math.sin(t * 1.3 + m.o)));
        }
      } else this.motes.length = 0;
      function playingAlpha(st) {
        return st.phase === "combat" || st.phase === "paused" ? 1 : 0.6;
      }
    }
    telegraph(sp, t) {
      const c = this.ctx,
        color = N.ENEMIES[sp.type].color,
        k = 1 - sp.timer / 0.65;
      c.save();
      c.translate(sp.x, sp.y);
      c.rotate(sp.angle);
      c.strokeStyle = hexA(color, 0.35 + k * 0.5);
      c.lineWidth = 2;
      c.setLineDash([5, 6]);
      c.rotate(this.reduced ? 0 : t * 2);
      this.polygon(26 - k * 10, 6);
      c.stroke();
      c.setLineDash([]);
      c.rotate(this.reduced ? 0 : -t * 2);
      c.fillStyle = hexA(color, 0.9);
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.moveTo(-14 - i * 9, 0);
        c.lineTo(-4 - i * 9, -6);
        c.lineTo(-7 - i * 9, 0);
        c.lineTo(-4 - i * 9, 6);
        c.closePath();
        c.fill();
      }
      this.glow(color, 14);
      this.circle(0, 0, 3 + k * 4, hexA(color, 0.5 + k * 0.5));
      this.noGlow();
      c.restore();
    }
    bolt(p) {
      const c = this.ctx,
        boss = p.type === "boss",
        color = boss ? N.ENEMIES.boss.color : P.tech,
        r = Math.max(p.radius, 2.5 / this.scale);
      const dx = p.vx * 0.001,
        dy = p.vy * 0.001;
      for (let i = 3; i >= 1; i--)
        this.circle(p.x - dx * i * 28, p.y - dy * i * 28, r * (1 - i * 0.22), hexA(color, 0.14 * (4 - i)));
      this.glow(color, 12);
      this.circle(p.x, p.y, r, color);
      this.noGlow();
      this.circle(p.x, p.y, r * 0.45, "#FFFFFF");
    }
    ray(r, dt) {
      const c = this.ctx;
      r.life -= dt;
      const k = N.clamp(r.life / (r.chain ? 0.18 : 0.11), 0, 1);
      c.globalAlpha = k;
      c.lineCap = "round";
      if (r.chain) {
        c.strokeStyle = P.tech;
        c.lineWidth = 2;
        c.beginPath();
        r.pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
        c.stroke();
        c.strokeStyle = "#FFFFFF";
        c.lineWidth = 0.8;
        c.stroke();
      } else if (r.beam) {
        c.strokeStyle = hexA(P.tech, 0.8);
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(r.x, r.y);
        c.lineTo(r.toX, r.toY);
        c.stroke();
      } else {
        const sx = W.cx + Math.cos(r.angle) * 46,
          sy = W.cy + Math.sin(r.angle) * 46,
          g = c.createLinearGradient(sx, sy, r.x, r.y);
        g.addColorStop(0, hexA(P.energy, 0.2));
        g.addColorStop(0.5, hexA(P.energy, 0.9));
        g.addColorStop(1, "#FFFFFF");
        c.strokeStyle = g;
        c.lineWidth = this.low ? 2 : 3.2;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(r.x, r.y);
        c.stroke();
        c.strokeStyle = "rgba(255,255,255,0.9)";
        c.lineWidth = 1;
        c.stroke();
        this.glow(P.energy, 10);
        this.circle(r.x, r.y, 3.5, "#FFFFFF");
        this.noGlow();
      }
      c.globalAlpha = 1;
    }
    effects(dt) {
      const c = this.ctx;
      for (const r of this.rings) {
        r.life -= dt;
        const k = N.clamp(r.life / r.max, 0, 1),
          progress = this.reduced ? 1 : Math.min(1, (r.max - r.life) / (r.max * r.grow)),
          radius = r.radius * progress;
        c.globalAlpha = r.pulse ? Math.min(1, k * 1.6) : k;
        c.lineWidth = r.width;
        c.strokeStyle = r.color;
        c.beginPath();
        c.arc(r.x, r.y, Math.max(0, radius), 0, TAU);
        c.stroke();
        if (r.pulse) {
          c.globalAlpha = k * 0.22;
          const g = c.createRadialGradient(r.x, r.y, radius * 0.6, r.x, r.y, radius);
          g.addColorStop(0, "rgba(70,199,255,0)");
          g.addColorStop(1, hexA(P.energy, 0.9));
          c.fillStyle = g;
          c.fill();
          c.globalAlpha = k;
          c.lineWidth = 1;
          c.strokeStyle = "#FFFFFF";
          c.stroke();
        }
      }
      c.lineCap = "round";
      for (const p of this.sparks) {
        p.life -= dt;
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + 60 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        c.globalAlpha = N.clamp(p.life * 3, 0, 1);
        c.strokeStyle = p.color;
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        c.stroke();
      }
      for (const p of this.particles) {
        p.life -= dt;
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        c.globalAlpha = N.clamp(p.life / p.max, 0, 1);
        this.circle(p.x, p.y, p.r * (0.5 + p.life / p.max), p.color);
      }
      for (const d of this.debris) {
        d.life -= dt;
        d.vx *= 0.95;
        d.vy = d.vy * 0.95 + 40 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot += d.vr * dt;
        c.globalAlpha = N.clamp(d.life / d.max, 0, 1);
        c.save();
        c.translate(d.x, d.y);
        c.rotate(d.rot);
        this.polygon(d.size, d.sides);
        c.fillStyle = METAL.mid;
        c.fill();
        c.strokeStyle = d.color;
        c.lineWidth = 1;
        c.stroke();
        c.restore();
      }
      for (const sm of this.smoke) {
        sm.life -= dt;
        sm.x += sm.vx * dt;
        sm.y += sm.vy * dt;
        const k = N.clamp(sm.life / sm.max, 0, 1);
        c.globalAlpha = k * 0.28;
        this.circle(sm.x, sm.y, sm.r * (1.6 - k * 0.6), "#5C6B80");
      }
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (const f of this.texts) {
        f.life -= dt;
        f.y -= dt * 22;
        c.globalAlpha = N.clamp(f.life * 2, 0, 1);
        c.font = `700 ${Math.max(12, 10 / this.scale)}px ${FONT}`;
        c.fillStyle = "rgba(0,0,0,0.7)";
        c.fillText(f.text, f.x + 1, f.y + 1);
        c.fillStyle = f.color;
        c.fillText(f.text, f.x, f.y);
      }
      c.globalAlpha = 1;
      this.rings = this.rings.filter((x) => x.life > 0);
      this.sparks = this.sparks.filter((x) => x.life > 0);
      this.particles = this.particles.filter((x) => x.life > 0);
      this.debris = this.debris.filter((x) => x.life > 0);
      this.smoke = this.smoke.filter((x) => x.life > 0);
      this.texts = this.texts.filter((x) => x.life > 0);
      this.decals = this.decals.filter((x) => x.life > 0);
    }
    reticle(p, t) {
      const c = this.ctx,
        r = 12;
      c.setLineDash([4, 9]);
      c.strokeStyle = hexA(P.energy, 0.25);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(W.cx, W.cy);
      c.lineTo(p.x, p.y);
      c.stroke();
      c.setLineDash([]);
      c.strokeStyle = P.energy;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(p.x, p.y, r, 0, TAU);
      c.stroke();
      c.beginPath();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        c.moveTo(p.x + dx * (r - 4), p.y + dy * (r - 4));
        c.lineTo(p.x + dx * (r + 5), p.y + dy * (r + 5));
      }
      c.stroke();
      this.circle(p.x, p.y, 1.6, "#FFFFFF");
    }
    overlay(s, t) {
      const c = this.ctx;
      if (this.p.flashes === false || this.reduced) return;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const low = s.phase === "combat" && s.hp / s.maxHp < 0.3,
        breathe = low ? 0.1 + 0.08 * Math.sin(t * 2.2) : 0,
        a = Math.min(0.55, this.flash * 1.6 + breathe);
      if (a <= 0.005) return;
      const g = c.createRadialGradient(
        this.width / 2,
        this.height / 2,
        Math.min(this.width, this.height) * 0.35,
        this.width / 2,
        this.height / 2,
        Math.max(this.width, this.height) * 0.75,
      );
      g.addColorStop(0, "rgba(255,82,107,0)");
      g.addColorStop(1, `rgba(255,82,107,${a})`);
      c.fillStyle = g;
      c.fillRect(0, 0, this.width, this.height);
    }
    /* ---------- enemigos ---------- */
    enemy(e, marked, t) {
      const c = this.ctx,
        type = N.ENEMIES[e.type],
        size = Math.max(e.radius, 5 / this.scale),
        angle = Math.atan2(W.cy - e.y, W.cx - e.x),
        color = type.color;
      c.save();
      c.translate(e.x, e.y);
      // Aviso de ataque: línea hacia el núcleo y marcador de peligro
      if (e.warning > 0) {
        c.strokeStyle = hexA(P.danger, 0.2 + e.warning * 0.6);
        c.lineWidth = 2;
        c.setLineDash([6, 8]);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(W.cx + (e.coolantTarget ? 100 : 0) - e.x, W.cy + (e.coolantTarget ? 48 : 0) - e.y);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = hexA(P.danger, 0.6 + e.warning * 0.4);
        c.beginPath();
        c.moveTo(0, -size - 24);
        c.lineTo(6, -size - 13);
        c.lineTo(-6, -size - 13);
        c.closePath();
        c.fill();
        c.fillStyle = "#0B0F16";
        c.fillRect(-1, -size - 21, 2, 5);
        c.fillRect(-1, -size - 15, 2, 1.5);
      }
      if (e.type === "tank") {
        c.setLineDash([4, 6]);
        this.polygon(62, 6, t * 0.2);
        c.strokeStyle = hexA(color, 0.22);
        c.lineWidth = 1;
        c.stroke();
        c.setLineDash([]);
      }
      if (e.type === "support") {
        c.setLineDash([2, 7]);
        this.circle(0, 0, 80, hexA(color, 0.18), false, 1);
        c.setLineDash([]);
      }
      if (e.shielded) {
        c.setLineDash([3, 4]);
        this.polygon(size + 6, 6, t * 0.6);
        c.strokeStyle = hexA(N.ENEMIES.tank.color, 0.6);
        c.lineWidth = 1.5;
        c.stroke();
        c.setLineDash([]);
      }
      if (marked) {
        const k = this.reduced ? 0 : Math.sin(t * 5) * 2,
          b = size + 9 + k,
          l = 6;
        c.strokeStyle = P.accent;
        c.lineWidth = 2;
        c.beginPath();
        for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          c.moveTo(sx * b, sy * (b - l));
          c.lineTo(sx * b, sy * b);
          c.lineTo(sx * (b - l), sy * b);
        }
        c.stroke();
        c.fillStyle = P.accent;
        c.beginPath();
        c.moveTo(0, -b - 10);
        c.lineTo(4, -b - 4);
        c.lineTo(-4, -b - 4);
        c.closePath();
        c.fill();
      }
      c.rotate(angle);
      const hit = e.flash > 0 && !this.reduced,
        frost = e.slow > 0;
      this[e.type](e, size, color, t, hit);
      if (hit) {
        c.globalCompositeOperation = "lighter";
        c.fillStyle = "rgba(255,255,255,0.35)";
        this.polygon(size + 2, 8);
        c.fill();
        c.globalCompositeOperation = "source-over";
      }
      if (frost) {
        c.strokeStyle = "rgba(190,235,255,0.85)";
        c.lineWidth = 1.5;
        c.setLineDash([2, 3]);
        this.polygon(size + 3, 6, t);
        c.stroke();
        c.setLineDash([]);
      }
      c.restore();
      if (e.hp < e.maxHp || e.type === "boss") {
        const w = Math.max(26, size * 2.2),
          h = e.type === "boss" ? 4 : 3,
          y = e.y - size - 11;
        c.fillStyle = "rgba(0,0,0,0.7)";
        c.fillRect(e.x - w / 2 - 1, y - 1, w + 2, h + 2);
        c.fillStyle = "#2A3A4F";
        c.fillRect(e.x - w / 2, y, w, h);
        c.fillStyle = color;
        c.fillRect(e.x - w / 2, y, w * N.clamp(e.hp / e.maxHp, 0, 1), h);
      }
    }
    /* Chapa tintada: metal con el color de la unidad para que la silueta destaque sobre el suelo. */
    plate(color, span = 12) {
      const g = this.ctx.createLinearGradient(0, -span, 0, span);
      g.addColorStop(0, mix(color, "#FFFFFF", 0.3));
      g.addColorStop(0.45, mix(color, METAL.mid, 0.35));
      g.addColorStop(1, mix(color, METAL.dark, 0.65));
      return g;
    }
    hull(points, color) {
      const c = this.ctx;
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fillStyle = this.plate(color);
      c.fill();
      c.strokeStyle = "rgba(0,0,0,0.6)";
      c.lineWidth = 3;
      c.stroke();
      c.strokeStyle = mix(color, "#FFFFFF", 0.35);
      c.lineWidth = 1.5;
      c.stroke();
    }
    lamp(x, y, r, color, blur = 10) {
      this.glow(color, blur);
      this.circle(x, y, r, color);
      this.noGlow();
      this.circle(x - r * 0.3, y - r * 0.3, r * 0.4, "rgba(255,255,255,0.85)");
    }
    scout(e, s, color, t) {
      const c = this.ctx,
        spin = this.reduced ? 0 : e.age * 24;
      for (const [sx, sy] of [[0.75, 0.75], [0.75, -0.75], [-0.75, 0.75], [-0.75, -0.75]]) {
        c.strokeStyle = METAL.edge;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(sx * s, sy * s);
        c.stroke();
        this.circle(sx * s, sy * s, s * 0.42, METAL.dark);
        c.strokeStyle = hexA(color, 0.5);
        c.lineWidth = 1;
        c.beginPath();
        c.arc(sx * s, sy * s, s * 0.42, 0, TAU);
        c.stroke();
        c.strokeStyle = "rgba(220,235,255,0.55)";
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(sx * s + Math.cos(spin) * s * 0.4, sy * s + Math.sin(spin) * s * 0.4);
        c.lineTo(sx * s - Math.cos(spin) * s * 0.4, sy * s - Math.sin(spin) * s * 0.4);
        c.stroke();
      }
      this.hull([[s * 0.9, 0], [s * 0.3, -s * 0.6], [-s * 0.7, -s * 0.5], [-s * 0.7, s * 0.5], [s * 0.3, s * 0.6]], color);
      this.lamp(s * 0.4, 0, s * 0.22, color);
    }
    fast(e, s, color, t) {
      const c = this.ctx,
        charge = e.charging;
      if (charge === 2 && !this.reduced) {
        c.fillStyle = hexA(color, 0.55);
        for (const y of [-s * 0.45, s * 0.45]) {
          c.beginPath();
          c.moveTo(-s * 0.9, y - 3);
          c.lineTo(-s * 2.4 - Math.random() * s, y);
          c.lineTo(-s * 0.9, y + 3);
          c.closePath();
          c.fill();
        }
      }
      this.hull([[s * 1.5, 0], [-s * 0.4, -s], [-s * 1.1, -s * 0.55], [-s * 0.7, 0], [-s * 1.1, s * 0.55], [-s * 0.4, s]], color);
      c.fillStyle = METAL.dark;
      c.fillRect(-s * 1.15, -s * 0.65, s * 0.4, s * 0.4);
      c.fillRect(-s * 1.15, s * 0.25, s * 0.4, s * 0.4);
      const glow = charge === 1 ? 0.5 + 0.5 * Math.sin(t * 20) : charge === 2 ? 1 : 0.25;
      this.circle(-s * 0.95, -s * 0.45, s * 0.14, hexA(color, glow));
      this.circle(-s * 0.95, s * 0.45, s * 0.14, hexA(color, glow));
      c.strokeStyle = hexA(color, 0.9);
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(s * 0.9, 0);
      c.lineTo(-s * 0.2, 0);
      c.stroke();
    }
    tank(e, s, color, t) {
      const c = this.ctx,
        tread = this.reduced ? 0 : (e.age * 30) % 8;
      for (const y of [-s * 0.9, s * 0.55]) {
        this.rrect(-s * 1.1, y, s * 2.2, s * 0.38, 3);
        c.fillStyle = METAL.dark;
        c.fill();
        c.strokeStyle = METAL.edge;
        c.lineWidth = 1;
        c.stroke();
        c.fillStyle = "rgba(255,255,255,0.12)";
        for (let x = -s * 1.05 + tread; x < s * 1.05; x += 8) c.fillRect(x, y + 2, 3, s * 0.38 - 4);
      }
      this.hull([[s * 0.95, -s * 0.5], [s * 1.15, 0], [s * 0.95, s * 0.5], [-s * 0.95, s * 0.5], [-s * 0.95, -s * 0.5]], color);
      c.strokeStyle = "rgba(0,0,0,0.5)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-s * 0.3, -s * 0.5);
      c.lineTo(-s * 0.3, s * 0.5);
      c.moveTo(s * 0.35, -s * 0.5);
      c.lineTo(s * 0.35, s * 0.5);
      c.stroke();
      this.circle(0, 0, s * 0.42, this.metal(0, -s * 0.4, 0, s * 0.4, "#3A4B62", METAL.dark));
      c.strokeStyle = color;
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(0, 0, s * 0.42, 0, TAU);
      c.stroke();
      // Emisor del escudo: cúpula iluminada
      this.lamp(0, 0, s * 0.18, color, 14);
      c.strokeStyle = hexA(color, 0.5 + 0.3 * Math.sin(t * 3));
      c.lineWidth = 1;
      this.polygon(s * 0.3, 6, t * 0.4);
      c.stroke();
    }
    shooter(e, s, color, t) {
      const c = this.ctx,
        warn = e.warning,
        recoil = e.attack > 3.55 ? (e.attack - 3.55) * 12 : 0;
      c.strokeStyle = METAL.edge;
      c.lineWidth = 2.5;
      for (const a of [2.4, -2.4, Math.PI]) {
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * s * 1.15, Math.sin(a) * s * 1.15);
        c.stroke();
        this.circle(Math.cos(a) * s * 1.15, Math.sin(a) * s * 1.15, 2.2, METAL.dark);
      }
      this.polygon(s * 0.7, 6, Math.PI / 6);
      c.fillStyle = this.plate(color, s);
      c.fill();
      c.strokeStyle = "rgba(0,0,0,0.6)";
      c.lineWidth = 3;
      c.stroke();
      c.strokeStyle = mix(color, "#FFFFFF", 0.35);
      c.lineWidth = 1.5;
      c.stroke();
      c.save();
      c.translate(-recoil, 0);
      c.fillStyle = this.metal(0, -4, 0, 4, "#55608A", "#1A1D33");
      c.fillRect(s * 0.2, -3.5, s * 1.45, 7);
      c.strokeStyle = hexA(color, 0.7);
      c.lineWidth = 1;
      c.strokeRect(s * 0.2, -3.5, s * 1.45, 7);
      c.fillStyle = METAL.dark;
      c.fillRect(s * 1.4, -4.5, s * 0.3, 9);
      if (warn > 0) this.lamp(s * 1.7, 0, 2 + warn * 4, hexA(P.danger, 0.6 + warn * 0.4), 16);
      c.restore();
      this.lamp(0, 0, s * 0.2, color);
    }
    splitter(e, s, color, t) {
      const c = this.ctx,
        hurt = e.hp / e.maxHp < 0.5;
      this.rrect(-s, -s * 0.65, s * 2, s * 1.3, s * 0.6);
      c.fillStyle = this.plate(color, s);
      c.fill();
      c.strokeStyle = "rgba(0,0,0,0.6)";
      c.lineWidth = 3;
      c.stroke();
      c.strokeStyle = mix(color, "#FFFFFF", 0.35);
      c.lineWidth = 1.5;
      c.stroke();
      c.strokeStyle = hurt ? hexA(color, 0.9) : "rgba(0,0,0,0.6)";
      c.lineWidth = hurt ? 2 : 1.5;
      c.setLineDash(hurt ? [] : [3, 3]);
      c.beginPath();
      c.moveTo(0, -s * 0.65);
      c.lineTo(0, s * 0.65);
      c.stroke();
      c.setLineDash([]);
      for (const x of [-s * 0.45, s * 0.45]) {
        this.circle(x, 0, s * 0.3, METAL.dark);
        this.lamp(x, 0, s * 0.18, hexA(color, 0.7 + 0.3 * Math.sin(t * 4 + x)), 10);
      }
      if (hurt) {
        c.strokeStyle = hexA(color, 0.6);
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(s * 0.2, -s * 0.6);
        c.lineTo(s * 0.5, -s * 0.2);
        c.lineTo(s * 0.3, s * 0.1);
        c.stroke();
      }
    }
    support(e, s, color, t) {
      const c = this.ctx;
      this.polygon(s * 0.85, 6);
      c.fillStyle = this.plate(color, s);
      c.fill();
      c.strokeStyle = "rgba(0,0,0,0.6)";
      c.lineWidth = 3;
      c.stroke();
      c.strokeStyle = mix(color, "#FFFFFF", 0.35);
      c.lineWidth = 1.5;
      c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.5)";
      c.lineWidth = 1;
      this.polygon(s * 0.55, 6);
      c.stroke();
      c.save();
      c.rotate(this.reduced ? 0 : t * 1.5);
      c.strokeStyle = hexA(color, 0.9);
      c.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        c.rotate(TAU / 3);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(s * 0.95, 0);
        c.stroke();
        this.circle(s * 0.95, 0, 2.2, color);
      }
      c.restore();
      this.lamp(0, 0, s * 0.22, "#DDF0FF", 12);
      c.fillStyle = color;
      c.fillRect(-1, -s * 0.2, 2, s * 0.4);
      c.fillRect(-s * 0.2, -1, s * 0.4, 2);
    }
    fragment(e, s, color, t) {
      const c = this.ctx;
      c.rotate(this.reduced ? 0 : e.age * 5);
      this.polygon(s, 3, 0.4);
      c.fillStyle = this.plate(color, s);
      c.fill();
      c.strokeStyle = "rgba(0,0,0,0.6)";
      c.lineWidth = 2.5;
      c.stroke();
      c.strokeStyle = mix(color, "#FFFFFF", 0.35);
      c.lineWidth = 1.2;
      c.stroke();
      this.lamp(0, 0, s * 0.3, color, 6);
    }
    boss(e, s, color, t) {
      const c = this.ctx,
        phase = e.phase,
        phaseColor = phase === 1 ? N.ENEMIES.boss.color : phase === 2 ? "#FF7A4D" : P.danger,
        warn = e.warning;
      c.save();
      c.rotate(this.reduced ? 0 : t * 0.3);
      for (let i = 0; i < 6; i++) {
        c.rotate(TAU / 6);
        c.beginPath();
        c.arc(0, 0, s + 10, -0.35, 0.35);
        c.arc(0, 0, s + 3, 0.35, -0.35, true);
        c.closePath();
        c.fillStyle = mix(color, METAL.dark, 0.6);
        c.fill();
        c.strokeStyle = hexA(color, 0.8);
        c.lineWidth = 1;
        c.stroke();
      }
      c.restore();
      this.polygon(s, 6);
      c.fillStyle = this.plate(color, s);
      c.fill();
      c.strokeStyle = "rgba(0,0,0,0.65)";
      c.lineWidth = 4;
      c.stroke();
      c.strokeStyle = mix(color, "#FFFFFF", 0.35);
      c.lineWidth = 2;
      c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.55)";
      c.lineWidth = 1.2;
      this.polygon(s * 0.7, 6);
      c.stroke();
      // Cañones frontales
      for (const a of [-0.45, 0, 0.45]) {
        c.save();
        c.rotate(a);
        c.translate(-(e.attack > 3.2 ? (e.attack - 3.2) * 10 : 0), 0);
        c.fillStyle = this.metal(0, -4, 0, 4, "#6A5A5A", "#1A1212");
        c.fillRect(s * 0.4, -4, s * 1.1, 8);
        c.strokeStyle = hexA(color, 0.7);
        c.lineWidth = 1;
        c.strokeRect(s * 0.4, -4, s * 1.1, 8);
        c.fillStyle = METAL.dark;
        c.fillRect(s * 1.35, -5.5, s * 0.22, 11);
        if (warn > 0) this.lamp(s * 1.55, 0, 2 + warn * 5, hexA(P.danger, 0.5 + warn * 0.5), 18);
        c.restore();
      }
      // Núcleo del jefe y testigos de fase
      this.circle(0, 0, s * 0.42, METAL.dark);
      this.lamp(0, 0, s * 0.3, phaseColor, 22);
      for (let i = 0; i < 3; i++) {
        const a = Math.PI + (i - 1) * 0.7,
          lit = i < phase;
        this.circle(Math.cos(a) * s * 0.75, Math.sin(a) * s * 0.75, 3, "rgba(0,0,0,0.6)");
        this.circle(Math.cos(a) * s * 0.75, Math.sin(a) * s * 0.75, 2, lit ? phaseColor : "#3A3A44");
      }
      if (phase >= 2 && !this.reduced) {
        c.strokeStyle = hexA(phaseColor, 0.3 + 0.2 * Math.sin(t * 4));
        c.lineWidth = 2;
        this.polygon(s + 16, 6, -t * 0.5);
        c.stroke();
      }
    }
    /* ---------- reactor ---------- */
    core(s, t, dt, engine) {
      const c = this.ctx,
        hpRatio = N.clamp(s.hp / s.maxHp, 0, 1),
        damage = 1 - hpRatio,
        over = s.phase === "over",
        menu = s.phase === "menu",
        dying = over ? Math.min(1, this.death / 1.2) : 0,
        energy = mix(P.energy, P.danger, hpRatio < 0.3 ? 0.8 : damage * 0.4),
        angle = menu ? -Math.PI / 2 + Math.sin(t * 0.4) * 0.6 : s.angle;
      c.save();
      c.translate(W.cx, W.cy);
      // Sombra de contacto y luz sobre el suelo
      let g = c.createRadialGradient(0, 8, 10, 0, 8, 80);
      g.addColorStop(0, "rgba(0,0,0,0.55)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(0, 10, 80, 56, 0, 0, TAU);
      c.fill();
      const pulseK = 0.5 + 0.5 * Math.sin(t * 2.6);
      g = c.createRadialGradient(0, 0, 10, 0, 0, 120);
      g.addColorStop(0, hexA(P.energy, (0.18 + 0.08 * pulseK) * hpRatio * (1 - dying)));
      g.addColorStop(1, "rgba(70,199,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 120, 0, TAU);
      c.fill();
      // Anclajes
      for (let i = 0; i < 4; i++) {
        c.save();
        c.rotate(Math.PI / 4 + (i * TAU) / 4);
        c.fillStyle = this.metal(0, -9, 0, 9, "#34485F", "#0B111A");
        this.rrect(44, -9, 22, 18, 3);
        c.fill();
        c.strokeStyle = METAL.edge;
        c.lineWidth = 1;
        c.stroke();
        c.fillStyle = "rgba(0,0,0,0.6)";
        c.fillRect(50, -2, 10, 4);
        c.restore();
      }
      // Base metálica con placas
      this.polygon(52, 8, Math.PI / 8);
      c.fillStyle = this.metal(0, -52, 0, 52, "#34485F", "#0B111A");
      c.fill();
      c.strokeStyle = METAL.edge;
      c.lineWidth = 1.6;
      c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.5)";
      c.lineWidth = 1.2;
      this.polygon(44, 8, Math.PI / 8);
      c.stroke();
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * TAU) / 8;
        this.circle(Math.cos(a) * 47, Math.sin(a) * 47, 2.2, "rgba(0,0,0,0.7)");
        this.circle(Math.cos(a) * 47 - 0.6, Math.sin(a) * 47 - 0.6, 1.3, "rgba(255,255,255,0.3)");
      }
      // Lámparas de los conductos
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * TAU) / 6,
          lit = (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2.6 + k))) * hpRatio * (1 - dying);
        this.circle(Math.cos(a) * 49, Math.sin(a) * 49, 3, "rgba(0,0,0,0.6)");
        this.circle(Math.cos(a) * 49, Math.sin(a) * 49, 2, hexA(P.energy, 0.15 + lit * 0.8));
      }
      // Anillo mecánico exterior (giro lento)
      c.save();
      c.rotate(this.reduced ? 0 : t * 0.18);
      for (let i = 0; i < 16; i++) {
        const a0 = (i * TAU) / 16 + 0.04,
          a1 = ((i + 1) * TAU) / 16 - 0.04;
        c.beginPath();
        c.arc(0, 0, 41, a0, a1);
        c.arc(0, 0, 35, a1, a0, true);
        c.closePath();
        c.fillStyle = i % 4 === 0 ? "#3A5070" : this.metal(0, -41, 0, 41, "#2F4259", "#0E1622");
        c.fill();
        c.strokeStyle = "rgba(0,0,0,0.6)";
        c.lineWidth = 0.8;
        c.stroke();
      }
      c.restore();
      // Anillo interior (giro contrario) con aspas
      c.save();
      c.rotate(this.reduced ? 0 : -t * 0.32);
      c.strokeStyle = METAL.edge;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, 0, 29, 0, TAU);
      c.stroke();
      c.fillStyle = "#223246";
      for (let i = 0; i < 6; i++) {
        c.rotate(TAU / 6);
        c.beginPath();
        c.moveTo(24, -3);
        c.lineTo(32, -2);
        c.lineTo(32, 2);
        c.lineTo(24, 3);
        c.closePath();
        c.fill();
        c.strokeStyle = hexA(P.energy, 0.5 * hpRatio);
        c.lineWidth = 1;
        c.stroke();
      }
      c.restore();
      // Arco de integridad
      c.lineWidth = 3;
      c.strokeStyle = "rgba(0,0,0,0.5)";
      c.beginPath();
      c.arc(0, 0, 57, 0, TAU);
      c.stroke();
      c.strokeStyle = energy;
      c.beginPath();
      c.arc(0, 0, 57, -Math.PI / 2, -Math.PI / 2 + TAU * hpRatio);
      c.stroke();
      // Impactos recientes sobre la base
      for (const h of this.coreHits) {
        h.life -= dt;
        c.strokeStyle = hexA(P.danger, N.clamp(h.life * 1.6, 0, 1));
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, 50, h.angle - 0.45, h.angle + 0.45);
        c.stroke();
      }
      this.coreHits = this.coreHits.filter((h) => h.life > 0);
      // Deterioro: grietas, chispas y humo proporcionales al daño
      if (damage > 0.3 || over) {
        const n = over ? this.cracks.length : Math.floor((damage - 0.3) / 0.7 * this.cracks.length);
        c.strokeStyle = over ? hexA(P.danger, 0.7) : "rgba(0,0,0,0.75)";
        c.lineWidth = 1.3;
        for (let i = 0; i < n; i++) {
          const k = this.cracks[i];
          c.beginPath();
          c.moveTo(Math.cos(k.a) * k.r0, Math.sin(k.a) * k.r0);
          c.lineTo(Math.cos(k.a + k.bend * 0.2) * (k.r0 + k.len * 0.5), Math.sin(k.a + k.bend * 0.2) * (k.r0 + k.len * 0.5));
          c.lineTo(Math.cos(k.a + k.bend * 0.35) * (k.r0 + k.len), Math.sin(k.a + k.bend * 0.35) * (k.r0 + k.len));
          c.stroke();
        }
      }
      if (s.phase === "combat" && this.fx) {
        this.sparkTimer -= dt;
        this.smokeTimer -= dt;
        if (damage > 0.5 && this.sparkTimer <= 0) {
          const k = this.cracks[Math.floor(Math.random() * this.cracks.length)];
          this.spark(W.cx + Math.cos(k.a) * k.r0, W.cy + Math.sin(k.a) * k.r0, P.accent, 3, -Math.PI / 2, 2);
          this.sparkTimer = 0.4 + (1 - damage) * 1.2;
        }
        if (damage > 0.7 && this.smokeTimer <= 0) {
          this.puff(W.cx + (Math.random() - 0.5) * 30, W.cy + (Math.random() - 0.5) * 30, 1, 7);
          this.smokeTimer = 0.25 + (1 - damage) * 0.8;
        }
      }
      // Cámara de energía
      const chamberK = (0.85 + 0.15 * pulseK) * (1 - dying),
        flicker = over && !this.reduced ? 0.5 + 0.5 * Math.sin(t * 40) : 1;
      g = c.createRadialGradient(0, 0, 0, 0, 0, 23);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * chamberK * flicker})`);
      g.addColorStop(0.35, mix(P.energy, P.danger, hpRatio < 0.3 ? 0.7 : damage * 0.35, chamberK * flicker));
      g.addColorStop(1, hexA(P.energy, 0));
      this.glow(energy, 24);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 23, 0, TAU);
      c.fill();
      this.noGlow();
      c.strokeStyle = "rgba(255,255,255,0.35)";
      c.lineWidth = 1;
      c.beginPath();
      c.arc(0, 0, 20, 0, TAU);
      c.stroke();
      if (!over && !this.reduced) {
        c.strokeStyle = hexA(P.energy, 0.5 * hpRatio);
        c.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.arc(0, 0, 10 + i * 4, t * (1.2 + i * 0.4) + i, t * (1.2 + i * 0.4) + i + 1.4);
          c.stroke();
        }
      }
      // Torreta
      if (!over) {
        c.save();
        c.rotate(angle);
        c.translate(this.reduced ? 0 : -this.recoil * 4, 0);
        c.fillStyle = "rgba(0,0,0,0.45)";
        this.rrect(6, -6, 44, 16, 4);
        c.fill();
        c.fillStyle = this.metal(0, -8, 0, 8, "#4A6080", "#0F1724");
        this.rrect(8, -8, 34, 16, 4);
        c.fill();
        c.strokeStyle = METAL.edge;
        c.lineWidth = 1.2;
        c.stroke();
        c.fillStyle = this.metal(0, -5, 0, 5, "#5C7599", "#121B29");
        c.fillRect(38, -5, 14, 10);
        c.strokeStyle = energy;
        c.lineWidth = 1;
        c.strokeRect(38, -5, 14, 10);
        c.fillStyle = METAL.dark;
        c.fillRect(49, -3.5, 4, 7);
        c.fillStyle = hexA(P.energy, 0.75 * hpRatio);
        for (let i = 0; i < Math.min(5, s.levels.damage); i++) c.fillRect(13 + i * 5, -10.5, 2.4, 3);
        c.fillStyle = hexA(P.accent, 0.75);
        for (let i = 0; i < Math.min(5, s.levels.rate); i++) c.fillRect(13 + i * 5, 7.5, 2.4, 3);
        this.circle(14, 0, 7, this.metal(0, -7, 0, 7, "#55708F", "#121B29"));
        c.strokeStyle = METAL.edge;
        c.lineWidth = 1;
        c.beginPath();
        c.arc(14, 0, 7, 0, TAU);
        c.stroke();
        if (this.muzzle > 0 && !this.reduced) {
          const m = this.muzzle;
          c.globalCompositeOperation = "lighter";
          c.fillStyle = hexA(P.energy, 0.6 * m);
          c.beginPath();
          c.moveTo(53, 0);
          c.lineTo(53 + 22 * m, -9 * m);
          c.lineTo(53 + 30 * m, 0);
          c.lineTo(53 + 22 * m, 9 * m);
          c.closePath();
          c.fill();
          this.glow(P.energy, 16);
          this.circle(54, 0, 6 * m, `rgba(255,255,255,${0.9 * m})`);
          this.noGlow();
          c.globalCompositeOperation = "source-over";
        }
        c.restore();
      } else {
        c.strokeStyle = hexA(P.danger, 0.8 * (1 - dying) + 0.3);
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-12, -12);
        c.lineTo(12, 12);
        c.moveTo(12, -12);
        c.lineTo(-12, 12);
        c.stroke();
        if (this.fx && this.death < 2.5 && Math.random() < 0.25)
          this.spark(W.cx + (Math.random() - 0.5) * 40, W.cy + (Math.random() - 0.5) * 40, P.accent, 2);
        if (this.fx && this.death < 6 && Math.random() < 0.08) this.puff(W.cx, W.cy, 1, 12);
      }
      // Escudo de emergencia (módulo)
      if (s.relics.shield) {
        const readyShield = s.shieldTimer <= 0,
          max = Math.max(12, 30 - 4 * (s.relics.shield - 1)),
          r = 66;
        if (readyShield) {
          g = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r);
          g.addColorStop(0, hexA(P.tech, 0));
          g.addColorStop(1, hexA(P.tech, 0.16));
          c.fillStyle = g;
          c.beginPath();
          c.arc(0, 0, r, 0, TAU);
          c.fill();
          c.strokeStyle = hexA(P.tech, 0.75);
          c.lineWidth = 1.8;
          c.stroke();
          c.strokeStyle = hexA(P.tech, 0.25);
          c.lineWidth = 1;
          c.setLineDash([6, 10]);
          c.beginPath();
          c.arc(0, 0, r - 5, this.reduced ? 0 : t * 0.4, (this.reduced ? 0 : t * 0.4) + TAU);
          c.stroke();
          c.setLineDash([]);
        } else {
          c.setLineDash([3, 7]);
          c.strokeStyle = hexA(P.tech, 0.28);
          c.lineWidth = 1.2;
          c.beginPath();
          c.arc(0, 0, r, 0, TAU);
          c.stroke();
          c.setLineDash([]);
          c.strokeStyle = hexA(P.tech, 0.7);
          c.lineWidth = 2;
          c.beginPath();
          c.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - s.shieldTimer / max));
          c.stroke();
        }
        for (const h of this.shieldHits) {
          h.life -= dt;
          const k = N.clamp(h.life / 0.6, 0, 1);
          c.strokeStyle = hexA(P.tech, k);
          c.lineWidth = 4 + (1 - k) * 6;
          c.beginPath();
          c.arc(0, 0, r, h.angle - 0.6 * (1 + (1 - k)), h.angle + 0.6 * (1 + (1 - k)));
          c.stroke();
          c.strokeStyle = `rgba(255,255,255,${k * 0.8})`;
          c.lineWidth = 1.5;
          c.stroke();
        }
        this.shieldHits = this.shieldHits.filter((h) => h.life > 0);
      }
      // Satélite (módulo)
      if (s.relics.satellite) {
        c.save();
        c.rotate(this.reduced ? 0 : t);
        c.translate(70, 0);
        c.rotate(Math.PI / 2);
        c.fillStyle = METAL.dark;
        c.fillRect(-10, -2, 20, 4);
        c.fillStyle = hexA(P.tech, 0.7);
        c.fillRect(-10, -2, 7, 4);
        c.fillRect(3, -2, 7, 4);
        this.circle(0, 0, 4, METAL.light);
        this.lamp(0, 0, 2, P.tech, 8);
        c.restore();
      }
      c.restore();
    }
  }
  N.Renderer = Renderer;
})();
