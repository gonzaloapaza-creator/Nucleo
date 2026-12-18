/* Dibujo Canvas 2D. Campo ilustrado cacheado, reactor, enemigos y efectos.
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
    high: { particles: 110, sparks: 90, debris: 32, smoke: 8, decals: 14, motes: 0, texts: 6 },
    medium: { particles: 65, sparks: 55, debris: 16, smoke: 4, decals: 10, motes: 0, texts: 4 },
    low: { particles: 30, sparks: 24, debris: 0, smoke: 0, decals: 5, motes: 0, texts: 3 },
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
      this.noticeHeight = 50;
      this.layout();
    }
    layout() {
      const portrait = this.height > this.width;
      const menu = (document.body.dataset.screen || "menu") === "menu";
      const short = !portrait && (this.height < 600 || (this.width <= 1100 && this.height <= 700));
      const box = id => {
        const el = document.getElementById(id);
        return el && !el.hidden ? el.getBoundingClientRect() : null;
      };
      const hud = box("hud"), mission = box("missionHud");
      const hudBottom = hud ? hud.bottom : 60;
      document.documentElement.style.setProperty("--hud-bottom", `${Math.round(hudBottom)}px`);
      document.documentElement.style.setProperty("--mission-bottom", `${Math.round(mission ? mission.bottom : hudBottom)}px`);
      let top = hudBottom + 12, bottom = 20;
      let left = portrait ? 12 : short ? 224 : 274, right = portrait ? 12 : short ? 192 : 20;
      // El carril de misión y LITH se refleja junto con los controles para zurdos.
      if (short && this.p.leftHanded) [left, right] = [right, left];
      if (portrait) {
        top = Math.max(top, mission ? mission.bottom + 8 : 145);
        const boss = box("bossHud");
        if (boss) top = Math.max(top, boss.bottom + 8);
        bottom = 212;
        const companion = box("lithPanel");
        if (companion) {
          const companionBottom=this.height-companion.top;
          document.documentElement.style.setProperty("--companion-bottom",`${companionBottom}px`);
          const notice = box("toast");
          // Conserva la reserva al retirarse un aviso para evitar saltos de cámara.
          this.noticeHeight=Math.max(this.noticeHeight || 50,notice ? notice.height : 0);
          bottom = Math.max(bottom,companionBottom+this.noticeHeight+14);
        }
      }
      if (short) { top = hudBottom + 5; bottom = 12; }
      if (menu) {
        top = 90; bottom = 50;
        left = this.width >= 900 ? this.width * .48 : this.width * .52;
        right = 24;
        if (portrait) {left = 16;right = 16;top = 70;bottom = this.height * .5;}
      }
      const width = Math.max(64, this.width - left - right);
      const height = Math.max(64, this.height - top - bottom);
      // Aparición 294 + casco del jefe, salud y margen. Un único factor isotrópico.
      const fieldRadius = W.spawnRadius + 50;
      let centerX = left + width / 2, centerY = top + height / 2;
      let radius = Math.min(width / 2, height / 2);
      if (!menu) {
        // Cajas reales: incluye escudo, panel completo de asistencia y base del joystick.
        // Son reservas estables; los subtítulos y avisos usan el carril de interfaz.
        const canvasBox = this.canvas.getBoundingClientRect();
        const obstacles=[];
        for (const id of ["bossHud", "joystick", "shieldStatus", "pulse"]) {
          const b = box(id);
          if (!b) continue;
          obstacles.push(b);
        }
        const aim = document.querySelector(".aim-panel");
        if (aim && !document.getElementById("combatControls").hidden) obstacles.push(aim.getBoundingClientRect());
        const available=(x,y)=>Math.min(x-left,this.width-right-x,y-top,this.height-bottom-y,
          ...obstacles.map(b=>Math.hypot(
            Math.max(b.left-canvasBox.left-x,0,x-(b.right-canvasBox.left)),
            Math.max(b.top-canvasBox.top-y,0,y-(b.bottom-canvasBox.top)))-8));
        const initialRadius=radius;
        radius=available(centerX,centerY);
        if (!portrait && !short && radius<initialRadius-.5) {
          // Si un control ocupa una esquina, desplaza el campo antes de reducirlo.
          // Se evalúa solo al cambiar la distribución, nunca por cada fotograma.
          const preferredX=centerX,preferredY=centerY;
          const consider=(x,y)=>{
            const next=available(x,y),distance=Math.hypot(x-preferredX,y-preferredY);
            if(next>radius+.01 || (Math.abs(next-radius)<=.01&&distance<Math.hypot(centerX-preferredX,centerY-preferredY))){
              centerX=x;centerY=y;radius=next;
            }
          };
          for(let iy=0;iy<=16;iy++)for(let ix=0;ix<=16;ix++)consider(left+width*ix/16,top+height*iy/16);
          for(let step=Math.max(width,height)/32;step>.25;step/=2){
            const x=centerX,y=centerY;
            for(let iy=-1;iy<=1;iy++)for(let ix=-1;ix<=1;ix++)consider(x+ix*step,y+iy*step);
          }
        }
      }
      this.fieldRadius = fieldRadius;
      this.scale = Math.max(.08, radius / fieldRadius);
      this.ox = centerX - W.cx * this.scale;
      this.oy = centerY - W.cy * this.scale;
      this.playfield = {left:centerX - fieldRadius*this.scale, top:centerY - fieldRadius*this.scale,
        right:centerX + fieldRadius*this.scale,bottom:centerY + fieldRadius*this.scale};
      this.bgKey = "";
    }
    screen(x, y) {
      const r = this.canvas.getBoundingClientRect();
      return {x:r.left + this.ox + (this.shakeX || 0) + x*this.scale, y:r.top + this.oy + (this.shakeY || 0) + y*this.scale};
    }
    world(clientX, clientY) {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: (clientX - r.left - this.ox - (this.shakeX || 0)) / this.scale,
        y: (clientY - r.top - this.oy - (this.shakeY || 0)) / this.scale,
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
      this.shakeX = this.shakeY = 0;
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
      this.decals.push({ x, y, r, life: 7, max: 7 });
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
        this.spark(d.x, d.y, d.type === "boss" ? N.ENEMIES.boss.color : "#ffcf86", 3);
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
      // Las fases del jefe se leen en sus testigos y HUD, sin un círculo sobre todo el campo.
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
      // Superficie continua: contraste bajo y detalle fuera de las trayectorias.
      c.fillStyle = "#0e1926";
      c.fillRect(x0, y0, x1-x0, y1-y0);
      const g = c.createRadialGradient(W.cx,W.cy,30,W.cx,W.cy,560);
      g.addColorStop(0,"rgba(55,99,119,.12)");
      g.addColorStop(1,"rgba(3,8,15,.3)");
      c.fillStyle=g;c.fillRect(x0,y0,x1-x0,y1-y0);
      c.strokeStyle="rgba(154,190,211,.035)";c.lineWidth=1;
      for(let y=Math.floor(y0/150)*150;y<y1;y+=150){
        c.beginPath();c.moveTo(x0,y);c.lineTo(x1,y);c.stroke();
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
      const shaking = !this.reduced && this.p.shake !== false;
      this.shakeX = shaking ? Math.sin(t * 93) * this.shake : 0;
      this.shakeY = shaking ? Math.cos(t * 71) * this.shake : 0;
      c.translate(this.ox + this.shakeX, this.oy + this.shakeY);
      c.scale(this.scale, this.scale);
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
      const s=engine.s, c=this.ctx;
      // El alcance solo aparece al pedirlo o durante el pulso; la recarga vive en el boton.
      if (s.phase === "combat" && this.pulsePreview) {
        c.save();c.setLineDash([4,9]);c.lineWidth=1.4/this.scale;
        this.circle(W.cx,W.cy,N.PULSE_RADIUS,"rgba(118,225,255,.35)",false,1.4/this.scale);
        c.restore();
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
        color = boss ? "#ff986b" : "#ffcf86",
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
        c.globalAlpha = k * 0.12;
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
        r = Math.max(12, 8 / this.scale);
      c.setLineDash([4, 9]);
      c.strokeStyle = hexA(P.energy, 0.25);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(W.cx, W.cy);
      c.lineTo(p.x, p.y);
      c.stroke();
      c.setLineDash([]);
      c.strokeStyle = P.energy;
      c.lineWidth = Math.max(1.6, 1.2 / this.scale);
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
        size = e.type === "fragment"
          ? Math.min(e.radius + 5, Math.max(e.radius * 1.3, 4 / this.scale))
          : e.radius + Math.min(4, e.radius * .3),
        angle = Math.atan2(W.cy + (e.coolantTarget ? 48 : 0) - e.y, W.cx + (e.coolantTarget ? 100 : 0) - e.x),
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
      if (e.type === "tank" && (marked || e.warning > 0)) {
        c.setLineDash([4, 6]);
        this.polygon(62, 6, t * 0.2);
        c.strokeStyle = hexA(color, 0.22);
        c.lineWidth = 1;
        c.stroke();
        c.setLineDash([]);
      }
      if (e.type === "support" && marked) {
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
        c.lineWidth = Math.max(2, 1.2 / this.scale);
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
      c.lineWidth = Math.max(3, 1.8 / this.scale);
      c.stroke();
      c.strokeStyle = mix(color, "#FFFFFF", 0.35);
      c.lineWidth = Math.max(1.5, 1 / this.scale);
      c.stroke();
    }
    lamp(x, y, r, color, blur = 10) {
      this.glow(color, blur);
      this.circle(x, y, r, color);
      this.noGlow();
      this.circle(x - r * 0.3, y - r * 0.3, r * 0.4, "rgba(255,255,255,0.85)");
    }
    scout(e, r, color, t) {
      const c=this.ctx;
      for(const y of [-1,1]) {c.fillStyle="#192a37";this.rrect(-r*.7,y*r*.7-r*.22,r*1.4,r*.44,3);c.fill();}
      this.hull([[r,0],[r*.45,-r*.82],[-r*.7,-r*.75],[-r,0],[-r*.7,r*.75],[r*.45,r*.82]],color);
      c.fillStyle="#35232b";this.rrect(-r*.3,-r*.4,r*.8,r*.8,3);c.fill();
      this.circle(r*.45,0,Math.max(2,r*.22),"#fff0dc");
    }
    fast(e, r, color, t) {
      const c=this.ctx;
      if(e.charging===2&&!this.reduced){c.strokeStyle=color;c.lineWidth=2;for(const y of [-.5,.5]){c.beginPath();c.moveTo(-r,y*r);c.lineTo(-r*2,y*r);c.stroke();}}
      this.hull([[r+3,0],[-r*.65,-r*.85],[-r,-r*.45],[-r*.55,0],[-r,r*.45],[-r*.65,r*.85]],color);
      c.strokeStyle="#fff0dc";c.lineWidth=2;c.beginPath();c.moveTo(-r*.3,0);c.lineTo(r*.5,0);c.stroke();
      if(e.charging===1){this.circle(-r*.8,0,3,"#fff0dc");}
    }
    tank(e, r, color, t) {
      const c=this.ctx;
      for(const y of [-.82,.5]) {c.fillStyle="#30272b";this.rrect(-r,y*r,r*2,r*.36,3);c.fill();c.strokeStyle="#d7a16f";c.lineWidth=1;c.stroke();}
      this.hull([[r,0],[r*.7,-r*.7],[-r*.85,-r*.65],[-r*.85,r*.65],[r*.7,r*.7]],color);
      c.fillStyle="#483132";this.rrect(-r*.55,-r*.4,r*1.1,r*.8,3);c.fill();
      c.strokeStyle="#ffe0aa";c.lineWidth=2;c.stroke();this.circle(0,0,r*.2,"#fff2cc");
    }
    shooter(e, r, color, t) {
      const c=this.ctx;
      this.hull([[r*.8,0],[r*.45,-r*.85],[-r*.75,-r*.8],[-r,0],[-r*.75,r*.8],[r*.45,r*.85]],color);
      c.fillStyle="#492c35";this.rrect(0,-3,r+4,6,2);c.fill();c.strokeStyle="#ffe2b9";c.lineWidth=1.3;c.stroke();
      this.circle(r+3,0,e.warning>0?3.5:2,e.warning>0?"#fff0d0":color);
    }
    splitter(e, r, color, t) {
      const c=this.ctx;
      for(const x of [-.5,.5]) {c.save();c.translate(x*r,0);this.hull([[r*.48,0],[r*.35,-r*.65],[-r*.35,-r*.65],[-r*.48,0],[-r*.35,r*.65],[r*.35,r*.65]],color);this.circle(0,0,r*.22,"#ffe6cf");c.restore();}
      c.strokeStyle="#3c2433";c.lineWidth=3;c.beginPath();c.moveTo(0,-r*.65);c.lineTo(0,r*.65);c.stroke();
    }
    support(e, r, color, t) {
      const c=this.ctx;
      this.hull([[r,0],[r*.5,-r*.8],[-r*.7,-r*.8],[-r,0],[-r*.7,r*.8],[r*.5,r*.8]],color);
      c.strokeStyle=color;c.lineWidth=2;
      for(const y of [-1,1]) {c.beginPath();c.moveTo(-r*.4,y*r*.5);c.lineTo(-r*.7,y*(r+4));c.lineTo(r*.2,y*(r+4));c.stroke();}
      c.fillStyle="#ffedf4";
      if(e.jammer){
        // Señal cortada: se distingue del signo de reparación del soporte.
        c.strokeStyle="#ffe3f6";c.lineWidth=2;c.beginPath();
        c.moveTo(-r*.45,-r*.35);c.lineTo(0,r*.35);c.lineTo(r*.45,-r*.35);c.stroke();
        this.circle(0,-r*.48,1.6,"#ffe3f6");
      } else {c.fillRect(-2,-r*.45,4,r*.9);c.fillRect(-r*.45,-2,r*.9,4);}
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
        this.polygon(s + 6, 6, -t * 0.5);
        c.stroke();
      }
    }
    /* ---------- reactor ---------- */
    core(s, t, dt, engine) {
      const c=this.ctx, ratio=N.clamp(s.hp/s.maxHp,0,1), over=s.phase==="over";
      if(s.phase==="menu" && this.height>this.width)return;
      const color=ratio<.3?"#ff8b92":"#79e8e7";
      const angle=s.phase==="menu"?-.45:s.angle;
      c.save();c.translate(W.cx,W.cy);
      if(s.phase==="menu")c.scale(1.8,1.8);
      // Plataforma decorativa tenue. La camara central corresponde al contacto (34).
      this.polygon(59,8,Math.PI/8);c.fillStyle="#172e40";c.fill();c.strokeStyle="#3a6073";c.lineWidth=1.5;c.stroke();
      for(let i=0;i<4;i++){c.save();c.rotate(i*TAU/4+Math.PI/4);c.fillStyle="#315269";this.rrect(42,-8,16,16,3);c.fill();c.restore();}
      this.circle(0,0,42,"#0a1825");this.circle(0,0,37,"#214556");
      const g=c.createRadialGradient(-9,-10,2,0,0,34);
      g.addColorStop(0,over?"#48313d":"#e0ffff");g.addColorStop(.45,over?"#30212e":"#73e5e1");g.addColorStop(1,"#1b5667");
      this.circle(0,0,34,g);c.lineWidth=2;c.strokeStyle=color;c.stroke();
      c.lineWidth=3;c.strokeStyle="#22394c";this.circle(0,0,48,"#22394c",false,3);
      c.beginPath();c.arc(0,0,48,-Math.PI/2,-Math.PI/2+TAU*ratio);c.strokeStyle=color;c.stroke();
      if(!over){c.save();c.rotate(angle);c.fillStyle="#25495d";this.rrect(8,-8,42,16,4);c.fill();c.strokeStyle="#b3f7fa";c.lineWidth=1.5;c.stroke();c.fillStyle="#071b29";c.fillRect(46,-5,7,10);
        for(let i=0;i<Math.min(5,s.levels.damage);i++){c.fillStyle=color;c.fillRect(13+i*5,-11,3,3);}
        for(let i=0;i<Math.min(5,s.levels.rate);i++){c.fillStyle="#b7d9ff";c.fillRect(13+i*5,8,3,3);}
        if(this.muzzle>0&&!this.reduced)this.circle(55,0,4*this.muzzle,"#e4ffff");c.restore();
      }else{c.strokeStyle="#ff8796";c.lineWidth=4;c.beginPath();c.moveTo(-13,-13);c.lineTo(13,13);c.moveTo(-13,13);c.lineTo(13,-13);c.stroke();}
      if(s.relics.shield){c.setLineDash(s.shieldTimer>0?[3,8]:[]);this.circle(0,0,65,s.shieldTimer>0?"#385a76":"#a2e4ff",false,1.5);c.setLineDash([]);}
      if(s.relics.satellite){const a=this.reduced?0:t;this.circle(Math.cos(a)*70,Math.sin(a)*70,5,"#c3f2ff");}
      for(const h of this.coreHits){h.life-=dt;c.beginPath();c.arc(0,0,50,h.angle-.3,h.angle+.3);c.strokeStyle=hexA(P.danger,Math.max(0,h.life));c.lineWidth=3;c.stroke();}
      this.coreHits=this.coreHits.filter(h=>h.life>0);
      c.restore();
    }
  }
  N.Renderer = Renderer;
})();
