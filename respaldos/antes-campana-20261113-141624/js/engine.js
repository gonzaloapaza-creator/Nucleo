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
      this.reset("normal", true, "danger");
    }
    reset(mode, auto = true, priority = "danger") {
      this.s = {
        phase: "menu",
        mode,
        auto,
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
    }
    clear() {
      this.enemies = [];
      this.projectiles = [];
      this.spawns = [];
      this.queue = [];
      this.shotTimer = 0;
      this.satelliteTimer = 0;
      this.spawnTimer = 0;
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
      this.s.phase = "shop";
      this.s.angle = -Math.PI / 2;
      this.emit("phase", "shop");
    }
    difficulty() {
      const m = N.MODES[this.s.mode],
        w = this.s.wave;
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
        boss: this.s.wave % 5 === 0,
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
      return {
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
      const actual = amount * (e.shielded && kind === "shot" ? 0.6 : 1);
      this.s.damageDealt += Math.min(actual, e.hp);
      e.hp -= actual;
      e.flash = 0.11;
      this.emit("hit", {
        x: e.x,
        y: e.y,
        color: N.ENEMIES[e.type].color,
        kind,
        shielded: e.shielded && kind === "shot",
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
      if (s.hp <= 0) {
        s.phase = "over";
        this.input.down = false;
        this.emit("over", s);
      }
    }
    projectile(e, multiplier = 1) {
      const angle = Math.atan2(W.cy - e.y, W.cx - e.x);
      this.projectiles.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(angle) * 105,
        vy: Math.sin(angle) * 105,
        damage: e.damage * multiplier,
        type: e.type,
        life: 7,
        radius: e.type === "boss" ? 7 : 4,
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
      if (s.phase !== "combat") return;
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
        const batch = s.wave < 4 ? 1 : s.wave < 12 ? 2 : s.wave < 24 ? 3 : 4;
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
        e.flash = Math.max(0, e.flash - dt);
        e.slow = Math.max(0, e.slow - dt);
        let d = dist(e, center),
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
          if (e.attack <= 0) {
            this.projectile(e);
            e.attack = 3.8;
            e.warning = 0;
          }
        }
        if (e.type === "boss") {
          const phase =
            e.hp / e.maxHp > 0.66 ? 1 : e.hp / e.maxHp > 0.33 ? 2 : 3;
          if (phase !== e.phase) {
            e.phase = phase;
            e.attack = Math.max(e.attack, 1.3);
            this.emit("bossPhase", phase);
          }
          const stop = phase === 1 ? 230 : phase === 2 ? 175 : 125;
          if (d <= stop) move = false;
          e.attack -= dt;
          e.warning = e.attack < 1 ? Math.max(0, 1 - e.attack) : 0;
          if (e.attack <= 0) {
            this.projectile(e, phase === 3 ? 1.25 : 1);
            e.attack = phase === 1 ? 3.4 : phase === 2 ? 2.8 : 2.1;
            e.warning = 0;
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
        if (move && d > 34 + e.radius) {
          e.x += ((W.cx - e.x) / (d || 1)) * speed * dt;
          e.y += ((W.cy - e.y) / (d || 1)) * speed * dt;
        } else if (move && d <= 34 + e.radius) {
          this.emit("crash", { x: e.x, y: e.y, type: e.type });
          this.receive(e.damage, e.type, e);
          this.enemies.splice(i, 1);
        }
        if (s.phase !== "combat") return;
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (dist(p, center) < 35) {
          this.projectiles.splice(i, 1);
          this.receive(p.damage, p.type, p);
          if (s.phase !== "combat") return;
        } else if (p.life <= 0) this.projectiles.splice(i, 1);
      }
      if (!this.remaining() && !this.projectiles.length) this.finishWave();
    }
    finishWave() {
      const s = this.s;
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
      this.emit("waveEnd", s);
      this.emit("phase", "shop");
    }
  }
  N.Engine = Engine;
})();
