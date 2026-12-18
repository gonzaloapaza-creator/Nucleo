/* Simulación independiente del DOM y del sonido. Eventos conectan lógica, vista y audio. */
(() => {
  const N = window.Nucleo,
    W = N.WORLD,
    TAU = Math.PI * 2;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    center = { x: W.cx, y: W.cy };
  class Engine {
    constructor(onEvent = () => {}, rng = Math.random) {
      this.emit = onEvent;
      this.rng = rng;
      this.serial = 0;
      this.reset("normal", false, "danger");
    }
    reset(mode, auto = false, priority = "danger") {
      this.s = {
        phase: "menu",
        runId: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10),
        mode,
        auto: false,
        playlist: "survival",
        chapter: 1,
        stage: 0,
        replay: false,
        assisted: !!auto,
        permanentAssist: !!auto,
        lith: { charge: 100, remaining: 0, state: "ready", warned: false },
        priority,
        wave: 0,
        coins: 0,
        score: 0,
        hp: 100,
        maxHp: 100,
        levels: { damage: 0, rate: 0, armor: 0, pulse: 0, repair: 0 },
        relics: { pierce: 0, chain: 0, freeze: 0, satellite: 0, shield: 0 },
        kills: 0,
        bossKills: 0,
        elapsed: 0,
        shots: 0,
        damageDealt: 0,
        damageTaken: {},
        pulseTimer: 0,
        shieldTimer: 0,
        waveKills: 0,
        waveBonus: 0,
        pendingRelic: false,
        relicOptions: [],
        angle: -Math.PI / 2,
      };
      this.clear();
      this.checkpoint = null;
      this.seenEnemies = new Set();
    }
    setAssisted(enabled) {
      this.s.permanentAssist = !!enabled;
      if (enabled) this.s.assisted = true;
      this.s.auto = !!enabled || this.s.lith.remaining > 0;
      this.input.down = false;
    }
    activateLith() {
      const s = this.s, a = s.lith;
      if (s.phase !== "combat" || s.permanentAssist || a.remaining > 0 || a.charge < N.LITH.capacity - 0.00001) return false;
      a.charge = 0;
      a.remaining = N.LITH.duration;
      a.state = "active";
      a.warned = false;
      s.auto = true;
      this.input.down = false;
      this.emit("lithActive");
      return true;
    }
    cancelLith() {
      const a = this.s.lith;
      if (!a.remaining) return false;
      a.remaining = 0;
      a.state = "charging";
      this.s.auto = !!this.s.permanentAssist;
      this.input.down = false;
      this.emit("lithEnd");
      return true;
    }
    updateLith(dt) {
      const s = this.s, a = s.lith;
      if (s.permanentAssist) { s.auto = true; return; }
      if (a.remaining > 0) {
        a.remaining = Math.max(0, a.remaining - dt);
        if (a.remaining <= N.LITH.warning && !a.warned) { a.warned = true; this.emit("lithWarning"); }
        if (a.remaining <= 0.000001) this.cancelLithEnd();
      } else {
        a.charge = Math.min(N.LITH.capacity, a.charge + dt * N.LITH.capacity / N.LITH.recharge);
        if (a.charge >= N.LITH.capacity - 0.000001 && a.state !== "ready") {
          a.charge = N.LITH.capacity; a.state = "ready"; this.emit("lithReady");
        }
        s.auto = false;
      }
    }
    cancelLithEnd() {
      this.s.lith.remaining = 0;
      this.s.lith.state = "charging";
      this.s.auto = !!this.s.permanentAssist;
      this.input.down = false;
      this.emit("lithEnd");
    }
    captureCheckpoint() {
      this.checkpoint = { version: 5, state: JSON.parse(JSON.stringify(this.s)) };
      return this.checkpoint;
    }
    retryCheckpoint() {
      if (!this.checkpoint) return false;
      this.restore(this.checkpoint);
      return true;
    }
    startCampaign(chapter = 1, replay = false) {
      if (!Number.isInteger(chapter) || chapter < 1 || chapter > 5) return false;
      const { mode, priority, permanentAssist } = this.s;
      this.reset(mode, permanentAssist, priority);
      const s = this.s;
      s.playlist = "campaign";
      s.chapter = chapter;
      s.replay = !!replay;
      s.wave = (chapter - 1) * 3;
      // Una repetición usa un equipo fijo; nunca modifica la economía de la campaña.
      if (replay) {
        s.levels.damage = chapter - 1; s.levels.rate = Math.max(0, chapter - 2);
        s.levels.armor = Math.floor(chapter / 2); s.maxHp = 100 + 45 * s.levels.armor;
        s.hp = s.maxHp; s.coins = 40 + 25 * chapter;
      }
      this.initChapter();
      this.captureCheckpoint();
      this.emit("checkpoint", this.checkpoint);
      return this.nextWave();
    }
    initChapter() {
      this.s.stage = 0;
      this.s.mission = { phase: 1, progress: 0, target: 100, blocked: false, completed: false, links: 0, bossDefeated: false, auxHp: 100, auxMaxHp: 100, elapsed: 0 };
      this.emit("chapterStart", { chapter: this.s.chapter });
    }
    advanceChapter() {
      if (this.s.phase !== "chapterEnd" || this.s.chapter >= 5 || this.s.replay) return false;
      this.clear();
      this.s.chapter++;
      this.s.phase = "menu";
      this.initChapter();
      this.captureCheckpoint();
      this.emit("checkpoint", this.checkpoint);
      return this.nextWave();
    }
    enterChapterWorkshop() {
      if (this.s.phase !== "chapterEnd" || this.s.chapter >= 5 || this.s.replay) return false;
      this.s.phase = "shop";
      this.captureCheckpoint();
      this.emit("checkpoint", this.checkpoint);
      this.emit("phase", "shop");
      return true;
    }
    clear() {
      this.enemies = [];
      this.projectiles = [];
      this.spawns = [];
      this.queue = [];
      this.shotTimer = 0;
      this.satelliteTimer = 0;
      this.spawnTimer = 0;
      this.reinforcementTimer = 0;
      this.marked = null;
      this.input = { down: false, x: W.cx, y: W.cy - 100 };
      this.resumePhase = "combat";
      this.waveInitial = 0;
      this.visualEvents = [];
    }
    start() {
      if (this.s.phase !== "menu") return false;
      this.nextWave();
      return true;
    }
    restore(data) {
      this.clear();
      this.s = JSON.parse(JSON.stringify(data.state));
      this.s.playlist ||= "survival";
      // Estados guardados antes del renombrado aura -> lith (storage.js ya los traduce al leer).
      if (!this.s.lith && this.s.aura) this.s.lith = this.s.aura;
      delete this.s.aura;
      this.s.lith ||= { charge: 100, remaining: 0, state: "ready", warned: false };
      this.s.assisted = !!this.s.assisted;
      this.s.permanentAssist = !!this.s.permanentAssist;
      this.s.auto = this.s.permanentAssist || this.s.lith.remaining > 0;
      const start = this.s.playlist === "campaign" && this.s.stage === 0;
      this.s.phase = data.state.phase === "chapterEnd" ? "chapterEnd" : start ? "menu" : "shop";
      if (!Number.isFinite(this.s.angle)) this.s.angle = -Math.PI / 2;
      this.captureCheckpoint();
      if (start) this.nextWave();
      else this.emit("phase", this.s.phase);
    }
    difficulty() {
      const m = N.MODES[this.s.mode],
        w = this.s.wave;
      if (this.s.playlist === "campaign") return {
        hp: (20 + (this.s.chapter - 1) * 5 + this.s.stage * 2) * m.hp,
        speed: (23 + this.s.chapter * 2.2) * m.speed,
        damage: (5 + this.s.chapter * 1.25) * m.damage,
        interval: (this.s.chapter === 1 ? 1.75 : 1.35) / m.speed,
      };
      return {
        hp:
          22 *
          Math.pow(1.12, Math.min(w - 1, 4)) *
          Math.pow(1.17, Math.max(0, w - 5)) *
          m.hp,
        speed: Math.min(80, 25 + w * 1.35) * m.speed,
        damage: (6 + w * 1.1) * m.damage,
        interval: Math.max(0.3, 1.2 * Math.pow(0.976, w - 1)) / m.speed,
      };
    }
    buildQueue() {
      if (this.s.playlist === "campaign") {
        const c = N.CHAPTERS[this.s.chapter - 1];
        return c.stages[this.s.stage - 1].slice();
      }
      const w = this.s.wave,
        queue = [],
        pattern = w % 4;
      let budget = 6 + w * 2.5;
      if (w % 5 === 0) {
        queue.push("boss");
        budget *= 0.7;
      }
      let pool = ["scout", "scout", "scout"];
      if (w >= 3) pool.push("fast", ...(pattern === 0 ? ["fast", "fast"] : []));
      if (w >= 4) pool.push("shooter", ...(pattern === 2 ? ["shooter"] : []));
      if (w >= 6) pool.push("tank", ...(pattern === 1 ? ["tank"] : []));
      if (w >= 8) pool.push("splitter");
      if (w >= 10) pool.push("support");
      while (budget >= 1) {
        const affordable = pool.filter((k) => N.ENEMIES[k].cost <= budget);
        const k =
          affordable[Math.floor(this.rng() * affordable.length)] || "scout";
        queue.push(k);
        budget -= N.ENEMIES[k].cost;
      }
      return queue;
    }
    nextWave() {
      if (!["menu", "shop"].includes(this.s.phase) || this.s.pendingRelic)
        return false;
      this.s.wave++;
      if (this.s.playlist === "campaign") {
        this.s.stage++;
        this.s.mission.phase = this.s.stage;
      }
      this.s.phase = "combat";
      this.s.waveKills = 0;
      this.s.waveStartHp = this.s.hp;
      this.enemies = [];
      this.spawns = [];
      this.projectiles = [];
      this.queue = this.buildQueue();
      this.waveInitial = this.queue.length;
      this.spawnTimer = 1.7;
      this.shotTimer = 0;
      this.input.down = false;
      this.marked = null;
      this.emit("phase", "combat");
      this.emit("wave", {
        wave: this.s.wave,
        boss: this.queue.includes("boss"),
        count: this.queue.length,
      });
      return true;
    }
    remaining() {
      return this.queue.length + this.spawns.length + this.enemies.length;
    }
    pause() {
      if (!["combat", "shop"].includes(this.s.phase)) return;
      this.resumePhase = this.s.phase;
      this.s.phase = "paused";
      this.input.down = false;
      this.emit("phase", "paused");
    }
    resume() {
      if (this.s.phase !== "paused") return;
      this.s.phase = this.resumePhase;
      this.input.down = false;
      this.emit("phase", this.s.phase);
    }
    purchase(id) {
      const s = this.s,
        u = N.UPGRADES.find((x) => x.id === id);
      if (!u) return { ok: false, reason: "Mejora desconocida." };
      const reason = this.block(id);
      if (reason) return { ok: false, reason };
      s.coins -= N.price(id, s);
      s.levels[id]++;
      if (id === "armor") {
        s.maxHp += 45;
        s.hp += 45;
      }
      if (id === "repair") s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.45);
      this.emit("purchase", id);
      return { ok: true };
    }
    block(id) {
      const s = this.s;
      if (s.phase !== "shop") return "Disponible en el taller.";
      if (s.levels[id] >= 120) return "Nivel máximo.";
      if (id === "rate" && N.interval(s.levels.rate) <= 0.075)
        return "Cadencia máxima.";
      if (id === "pulse" && s.levels.pulse >= 20)
        return "Amplificador al máximo.";
      if (id === "repair" && s.hp >= s.maxHp) return "Integridad completa.";
      if (s.coins < N.price(id, s))
        return `Faltan ${N.fmt(N.price(id, s) - s.coins)} ¢`;
      return "";
    }
    chooseRelic(key) {
      const s = this.s;
      if (
        s.phase !== "shop" ||
        !s.pendingRelic ||
        !s.relicOptions.includes(key) ||
        s.relics[key] >= 3
      )
        return false;
      s.relics[key]++;
      s.pendingRelic = false;
      s.relicOptions = [];
      this.emit("relic", key);
      return true;
    }
    telegraph(type) {
      const angle = this.rng() * TAU;
      this.spawns.push({
        type,
        angle,
        timer: 0.65,
        x: W.cx + Math.cos(angle) * W.spawnRadius,
        y: W.cy + Math.sin(angle) * W.spawnRadius,
      });
    }
    makeEnemy(type, x, y) {
      const d = this.difficulty(),
        t = N.ENEMIES[type],
        hp = d.hp * t.hp;
      const enemy = {
        id: ++this.serial,
        type,
        x,
        y,
        hp,
        maxHp: hp,
        radius: t.radius,
        speed: d.speed * t.speed,
        damage: d.damage * t.damage,
        reward: Math.round((5 + this.s.wave * 0.6) * t.reward),
        age: 0,
        flash: 0,
        slow: 0,
        attack: 2.5 + this.rng(),
        warning: 0,
        phase: 1,
        healTimer: 2.5,
        burstTimer: 3 + this.rng(),
        charging: 0,
        shielded: false,
      };
      if (this.s.playlist === "campaign") {
        enemy.jammer = this.s.chapter === 3 && type === "support";
        enemy.coolantTarget = this.s.chapter === 2 && (type === "fast" || type === "shooter");
        if (type === "boss") {
          enemy.maxHp = enemy.hp = d.hp * (this.s.chapter === 5 ? 34 : 16);
          enemy.controller = this.s.chapter === 5;
        }
      }
      return enemy;
    }
    markAt(x, y, radius = 28) {
      let near = null,
        min = radius;
      for (const e of this.enemies) {
        const d = Math.hypot(x - e.x, y - e.y);
        if (e.hp > 0 && d < min + e.radius) {
          min = d;
          near = e;
        }
      }
      this.marked = near?.id || null;
      return near;
    }
    target() {
      const alive = this.enemies.filter((e) => e.hp > 0);
      const marked = alive.find((e) => e.id === this.marked);
      if (marked) return marked;
      let found = null,
        best = Infinity;
      for (const e of alive) {
        const d = dist(e, center);
        let p = d;
        if (this.s.priority === "weak") p = e.hp;
        else if (this.s.priority === "danger")
          p =
            (((d - 35) / Math.max(1, e.speed)) *
              (e.type === "shooter" ? 0.55 : e.type === "support" ? 0.5 : 1)) /
            (e.damage / 10 + 0.7);
        if (p < best) {
          best = p;
          found = e;
        }
      }
      return found;
    }
    hit(e, amount, kind = "shot") {
      if (e.hp <= 0) return;
      const guarded = e.controller && e.phaseGuard > 0;
      let actual = guarded ? 0 : amount * (e.shielded && kind === "shot" ? 0.6 : 1);
      if (e.controller && e.phase < 3) {
        const boundary = e.maxHp * (e.phase === 1 ? .66 : .33);
        actual = Math.min(actual, Math.max(0, e.hp - boundary));
      }
      this.s.damageDealt += Math.min(actual, e.hp);
      e.hp -= actual;
      e.flash = 0.11;
      this.emit("hit", {
        x: e.x,
        y: e.y,
        color: N.ENEMIES[e.type].color,
        kind,
        shielded: guarded || e.shielded && kind === "shot",
        armored: e.type === "tank" || e.type === "boss",
        amount: actual,
        radius: e.radius,
      });
    }
    fire() {
      const s = this.s;
      let targets = [];
      if (s.auto) {
        const e = this.target();
        if (!e) return false;
        s.angle = Math.atan2(e.y - W.cy, e.x - W.cx);
      } else s.angle = Math.atan2(this.input.y - W.cy, this.input.x - W.cx);
      const dx = Math.cos(s.angle),
        dy = Math.sin(s.angle);
      targets = this.enemies
        .filter((e) => {
          const x = e.x - W.cx,
            y = e.y - W.cy;
          return (
            e.hp > 0 &&
            Math.hypot(x, y) <= N.CAMPAIGN_BALANCE.weaponRange + e.radius &&
            x * dx + y * dy > 0 &&
            Math.abs(x * dy - y * dx) <= e.radius + 6
          );
        })
        .sort((a, b) => dist(a, center) - dist(b, center))
        .slice(0, 1 + s.relics.pierce);
      const damage = N.damage(s.levels.damage);
      s.shots++;
      for (const e of targets) this.hit(e, damage);
      let last = targets[targets.length - 1];
      this.emit("shot", {
        x: last?.x ?? W.cx + dx * 470,
        y: last?.y ?? W.cy + dy * 470,
        angle: s.angle,
      });
      if (last && s.relics.chain) {
        const seen = new Set(targets.map((e) => e.id));
        for (let i = 0; i < s.relics.chain; i++) {
          let next = null,
            nearest = 110;
          for (const e of this.enemies) {
            const d = dist(e, last);
            if (e.hp > 0 && !seen.has(e.id) && d < nearest) {
              next = e;
              nearest = d;
            }
          }
          if (!next) break;
          this.hit(next, damage * 0.5, "chain");
          this.emit("chain", {
            x: last.x,
            y: last.y,
            toX: next.x,
            toY: next.y,
          });
          seen.add(next.id);
          last = next;
        }
      }
      return true;
    }
    pulse() {
      const s = this.s;
      if (s.phase !== "combat" || s.pulseTimer > 0) return false;
      s.pulseTimer = N.pulseCooldown(s.levels.pulse);
      let hits = 0,
        blocked = 0;
      for (const e of this.enemies) {
        const d = dist(e, center);
        if (e.hp > 0 && d <= 210 + e.radius) {
          this.hit(e, N.pulseDamage(s), "pulse");
          const k = e.type === "boss" ? 18 : 55;
          e.x += ((e.x - W.cx) / (d || 1)) * k;
          e.y += ((e.y - W.cy) / (d || 1)) * k;
          if (s.relics.freeze) e.slow = 2 + s.relics.freeze;
          hits++;
        }
      }
      this.projectiles = this.projectiles.filter((p) => {
        if (dist(p, center) <= 215) {
          blocked++;
          return false;
        }
        return true;
      });
      this.emit("pulse", { hits, blocked, radius: N.PULSE_RADIUS });
      return true;
    }
    receive(amount, type, from = null) {
      const s = this.s;
      const angle = from
        ? Math.atan2(from.y - W.cy, from.x - W.cx)
        : this.rng() * TAU;
      if (s.relics.shield && s.shieldTimer <= 0) {
        s.shieldTimer = Math.max(12, 30 - 4 * (s.relics.shield - 1));
        this.emit("shield", { angle });
        return;
      }
      s.damageTaken[type] = (s.damageTaken[type] || 0) + Math.min(s.hp, amount);
      s.hp = Math.max(0, s.hp - amount);
      this.emit("damage", { amount, angle, type });
      if (s.hp / s.maxHp < 0.3) this.emit("critical");
      if (s.hp <= 0) {
        s.phase = "over";
        this.input.down = false;
        this.emit("over", s);
      }
    }
    projectile(e, multiplier = 1) {
      const goal = e.coolantTarget ? this.auxPosition() : center;
      const angle = Math.atan2(goal.y - e.y, goal.x - e.x);
      this.projectiles.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(angle) * 105,
        vy: Math.sin(angle) * 105,
        damage: e.damage * multiplier,
        type: e.type,
        life: 7,
        radius: e.type === "boss" ? 7 : 4,
        coolantTarget: !!e.coolantTarget,
      });
      this.emit("enemyShot", { type: e.type, x: e.x, y: e.y });
    }
    kill(e) {
      const s = this.s;
      s.kills++;
      s.waveKills++;
      s.coins += e.reward;
      s.score += e.reward * 10;
      if (e.type === "boss") {
        s.bossKills++;
        s.earnedRelic = true;
        if (s.mission) s.mission.bossDefeated = true;
      }
      this.emit("destroy", { x: e.x, y: e.y, type: e.type, reward: e.reward });
      if (e.type === "splitter" && this.enemies.length < 118) {
        for (let i = 0; i < 2; i++)
          this.enemies.push(
            this.makeEnemy(
              "fragment",
              e.x + (i ? 10 : -10),
              e.y + (i ? -8 : 8),
            ),
          );
      }
    }
    update(dt) {
      const s = this.s;
      if (s.phase !== "combat" || (typeof document !== "undefined" && document.hidden)) return;
      if (!Number.isFinite(dt) || dt <= 0) return;
      this.updateLith(dt);
      if (!s.auto) s.angle = Math.atan2(this.input.y - W.cy, this.input.x - W.cx);
      this.updateMission(dt);
      s.elapsed += dt;
      const previousPulse = s.pulseTimer;
      s.pulseTimer = Math.max(0, s.pulseTimer - dt);
      s.shieldTimer = Math.max(0, s.shieldTimer - dt);
      if (previousPulse > 0 && s.pulseTimer === 0) this.emit("pulseReady");
      this.spawnTimer -= dt;
      if (
        this.queue.length &&
        this.spawnTimer <= 0 &&
        this.enemies.length + this.spawns.length < 110
      ) {
        const batch = s.playlist === "campaign" ? 1 : s.wave < 4 ? 1 : s.wave < 12 ? 2 : s.wave < 24 ? 3 : 4;
        for (
          let j = 0;
          j < batch &&
          this.queue.length &&
          this.enemies.length + this.spawns.length < 110;
          j++
        )
          this.telegraph(this.queue.shift());
        this.spawnTimer = this.difficulty().interval;
      }
      for (let i = this.spawns.length - 1; i >= 0; i--) {
        const sp = this.spawns[i];
        sp.timer -= dt;
        if (sp.timer <= 0) {
          this.enemies.push(this.makeEnemy(sp.type, sp.x, sp.y));
          this.spawns.splice(i, 1);
          this.emit("spawn", { x: sp.x, y: sp.y, type: sp.type });
        }
      }
      // Los tanques protegen a sus aliados, pero no se protegen entre sí.
      const tanks = this.enemies.filter((e) => e.type === "tank" && e.hp > 0);
      for (const e of this.enemies)
        e.shielded =
          e.type !== "tank" &&
          e.type !== "boss" &&
          tanks.some((t) => dist(t, e) < 62);
      this.shotTimer -= dt;
      if (this.shotTimer <= 0) {
        if (s.auto || this.input.down) {
          if (this.fire()) this.shotTimer += N.interval(s.levels.rate);
          else this.shotTimer = 0;
        } else this.shotTimer = 0;
      }
      this.satelliteTimer -= dt;
      if (s.relics.satellite && this.satelliteTimer <= 0) {
        const e = this.target();
        if (e) {
          this.hit(
            e,
            N.damage(s.levels.damage) * 0.6 * s.relics.satellite,
            "satellite",
          );
          this.emit("satellite", { x: e.x, y: e.y });
          this.satelliteTimer = 1.4;
        }
      }
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.hp <= 0) {
          this.enemies.splice(i, 1);
          this.kill(e);
          continue;
        }
        e.age += dt;
        if (!this.seenEnemies.has(e.type)) {
          this.seenEnemies.add(e.type);
          this.emit("firstEnemy", { type: e.type });
        }
        e.flash = Math.max(0, e.flash - dt);
        e.slow = Math.max(0, e.slow - dt);
        e.phaseGuard = Math.max(0, (e.phaseGuard || 0) - dt);
        const goal = e.coolantTarget ? this.auxPosition() : center;
        const contactRadius = e.coolantTarget ? N.CAMPAIGN_BALANCE.auxiliaryRadius : 34;
        let d = dist(e, goal),
          move = true,
          speed = e.speed * (e.slow > 0 ? 0.45 : 1);
        if (e.type === "support") {
          e.healTimer -= dt;
          if (e.healTimer <= 0) {
            let healed = false;
            for (const other of this.enemies)
              if (
                other !== e &&
                other.hp > 0 &&
                dist(e, other) < 80 &&
                other.hp < other.maxHp
              ) {
                other.hp = Math.min(other.maxHp, other.hp + other.maxHp * 0.06);
                healed = true;
              }
            e.healTimer = 2.5;
            if (healed) this.emit("heal", { x: e.x, y: e.y });
          }
        }
        if (e.type === "fast") {
          e.burstTimer -= dt;
          if (e.burstTimer < 0.6 && e.burstTimer > 0) e.charging = 1;
          if (e.burstTimer <= 0) {
            speed *= 2;
            e.charging = 2;
            if (e.burstTimer <= -0.6) {
              e.burstTimer = 3.5;
              e.charging = 0;
            }
          }
        }
        if (e.type === "shooter" && d <= 190) {
          move = false;
          e.attack -= dt;
          e.warning = e.attack < 0.7 ? Math.max(0, 0.7 - e.attack) / 0.7 : 0;
          if (e.warning && !e.warned) { e.warned = true; this.emit("dangerousAttack", { type: e.type, coolantTarget: e.coolantTarget }); }
          if (e.attack <= 0) {
            this.projectile(e);
            e.attack = 3.8;
            e.warning = 0;
            e.warned = false;
          }
        }
        if (e.type === "boss") {
          const phase =
            e.hp / e.maxHp > 0.66 ? 1 : e.hp / e.maxHp > 0.33 ? 2 : 3;
          if (phase !== e.phase) {
            e.phase = phase;
            e.attack = Math.max(e.attack, 1.3);
            if (e.controller) { e.phaseGuard = N.CAMPAIGN_BALANCE.controllerGuardSeconds; e.attack = 1.3; }
            this.emit("bossPhase", phase);
          }
          const stop = phase === 1 ? 230 : phase === 2 ? 175 : 125;
          if (d <= stop) move = false;
          e.attack -= dt;
          e.warning = e.attack < 1 ? Math.max(0, 1 - e.attack) : 0;
          if (e.warning && !e.warned) { e.warned = true; this.emit("dangerousAttack", { type: "boss" }); }
          if (e.attack <= 0) {
            this.projectile(e, phase === 3 ? 1.25 : 1);
            if (e.controller && phase === 2) e.volleyTimer = .5;
            if (e.controller && phase === 3 && this.remaining() < 100) { this.telegraph("fast"); this.telegraph("fast"); }
            e.attack = phase === 1 ? 3.4 : phase === 2 ? 2.8 : 2.1;
            e.warning = 0;
            e.warned = false;
          }
          if (e.controller && e.volleyTimer > 0) {
            e.volleyTimer -= dt;
            e.warning = Math.max(e.warning, 1 - Math.max(0, e.volleyTimer) / .5);
            if (e.volleyTimer <= 0) { this.projectile(e, .7); e.warning = 0; }
          }
          // El jefe permanece en combate. No desaparece al contactar con el núcleo.
          if (d < 58) {
            move = false;
            e.attack -= dt;
            if (e.attack <= 0) {
              this.receive(e.damage, "boss", e);
              e.attack = 2;
            }
          }
        }
        if (move && d > contactRadius + e.radius) {
          e.x += ((goal.x - e.x) / (d || 1)) * speed * dt;
          e.y += ((goal.y - e.y) / (d || 1)) * speed * dt;
        } else if (move && d <= contactRadius + e.radius) {
          this.emit("crash", { x: e.x, y: e.y, type: e.type });
          if (e.coolantTarget) this.receiveAux(e.damage);
          else this.receive(e.damage, e.type, e);
          this.enemies.splice(i, 1);
        }
        if (s.phase !== "combat") return;
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        const goal = p.coolantTarget ? this.auxPosition() : center;
        if (dist(p, goal) < (p.coolantTarget ? N.CAMPAIGN_BALANCE.auxiliaryRadius : 35)) {
          this.projectiles.splice(i, 1);
          if (p.coolantTarget) this.receiveAux(p.damage);
          else this.receive(p.damage, p.type, p);
          if (s.phase !== "combat") return;
        } else if (p.life <= 0) this.projectiles.splice(i, 1);
      }
      if (!this.remaining() && !this.projectiles.length && this.stageObjectiveReady()) this.finishWave();
      else if (s.playlist === "campaign" && !this.remaining() && !this.stageObjectiveReady()) {
        this.reinforcementTimer -= dt;
        if (this.reinforcementTimer <= 0) {
          this.telegraph(s.chapter === 3 ? "support" : s.chapter === 5 && this.rng() > .5 ? "shooter" : "fast");
          this.reinforcementTimer = N.CAMPAIGN_BALANCE.reinforcementSeconds;
        }
      }
    }
    auxPosition() { return { x: W.cx + 100, y: W.cy + 48 }; }
    receiveAux(amount) {
      const m = this.s.mission;
      if (!m || this.s.phase !== "combat") return;
      m.auxHp = Math.max(0, m.auxHp - amount);
      this.emit("objectiveDanger", { hp: m.auxHp });
      if (m.auxHp <= 0) {
        this.s.failure = "El equipo de refrigeración ha quedado destruido.";
        this.s.phase = "over"; this.input.down = false; this.emit("over", this.s);
      }
    }
    updateMission(dt) {
      const s = this.s, m = s.mission;
      if (s.playlist !== "campaign" || !m) return;
      m.elapsed += dt;
      if (s.chapter === 1) m.progress = Math.min(s.stage * 100 / 3, m.progress + dt * 100 / N.CAMPAIGN_BALANCE.startupSeconds);
      if (s.chapter === 2) m.progress = ((s.stage - 1) / 3) * 100;
      if (s.chapter === 3) {
        const blocked = this.enemies.some(e => e.jammer && e.hp > 0);
        if (blocked !== m.blocked) { m.blocked = blocked; this.emit(blocked ? "jammerActive" : "signalRestored"); }
        if (!blocked) m.progress = Math.min(100, m.progress + dt * 100 / N.CAMPAIGN_BALANCE.transmissionSeconds);
      }
      if (s.chapter === 4) m.progress = Math.min(s.stage * 100 / 3, m.progress + dt * 100 / N.CAMPAIGN_BALANCE.linksSeconds);
      if (s.chapter === 5) m.progress = Math.min(100, m.progress + dt * 100 / N.CAMPAIGN_BALANCE.evacuationSeconds);
    }
    stageObjectiveReady() {
      const s = this.s, m = s.mission;
      if (s.playlist !== "campaign") return true;
      if (s.chapter === 1 || s.chapter === 4) return m.progress + 0.0001 >= s.stage * 100 / 3;
      if (s.chapter === 3) return s.stage < 3 || m.progress >= 100;
      if (s.chapter === 5) return s.stage < 3 || (m.progress >= 100 && m.bossDefeated);
      return true;
    }
    finishWave() {
      const s = this.s;
      if (s.phase !== "combat") return;
      s.phase = "shop";
      s.waveBonus = 22 + s.wave * 5 + (s.hp === s.waveStartHp ? 12 : 0);
      s.coins += s.waveBonus;
      s.score += s.wave * 100;
      s.pulseTimer = Math.max(0, s.pulseTimer - 5);
      this.input.down = false;
      this.marked = null;
      if (s.earnedRelic) {
        s.earnedRelic = false;
        const available = Object.keys(N.RELICS).filter((k) => s.relics[k] < 3);
        for (let i = available.length - 1; i > 0; i--) {
          const j = Math.floor(this.rng() * (i + 1));
          [available[i], available[j]] = [available[j], available[i]];
        }
        s.relicOptions = available.slice(0, 3);
        s.pendingRelic = available.length > 0;
      }
      if (s.playlist === "campaign") {
        const m = s.mission;
        if (s.chapter === 4) { m.links = s.stage; this.emit("linkRecovered", { links: m.links }); }
        if (s.chapter === 2) m.progress = s.stage * 100 / 3;
        if (s.stage >= 3) {
          m.completed = true; m.progress = 100; s.phase = "chapterEnd";
          this.emit("chapterEnd", s);
          this.emit("phase", s.phase);
          return;
        }
      }
      this.captureCheckpoint();
      this.emit("waveEnd", s);
      this.emit("phase", "shop");
    }
  }
  N.Engine = Engine;
})();
