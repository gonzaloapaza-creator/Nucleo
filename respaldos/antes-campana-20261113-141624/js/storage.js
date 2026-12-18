(() => {
  const N = window.Nucleo,
    PREFIX = "nucleo-v4-";
  const defaults = {
    mode: "normal",
    auto: true,
    priority: "danger",
    sound: true,
    master: 80,
    music: 28,
    sfx: 65,
    ambient: 45,
    quality: "auto",
    motion: "system",
    shake: true,
    flashes: true,
    particles: true,
    reticle: true,
    leftHanded: false,
    touchStick: true,
    wakeLock: true,
    tutorialSeen: false,
  };
  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };
  const remove = (key) => {
    try {
      localStorage.removeItem(PREFIX + key);
      return true;
    } catch {
      return false;
    }
  };
  function preferences() {
    const p = { ...defaults },
      raw = read("preferences", null);
    let source = raw;
    if (!source) {
      try {
        const old = JSON.parse(localStorage.getItem("nucleo-preferences-v1"));
        if (old)
          source = {
            mode: old.mode,
            auto: old.auto,
            sound: old.sound,
            sfx: old.volume,
            motion: old.motion,
          };
      } catch {}
    }
    if (source && typeof source === "object") {
      for (const key of [
        "auto",
        "sound",
        "shake",
        "flashes",
        "particles",
        "reticle",
        "leftHanded",
        "touchStick",
        "wakeLock",
        "tutorialSeen",
      ])
        if (typeof source[key] === "boolean") p[key] = source[key];
      for (const key of ["master", "music", "sfx", "ambient"])
        if (Number.isFinite(source[key])) p[key] = N.clamp(source[key], 0, 100);
      for (const [key, values] of Object.entries({
        mode: Object.keys(N.MODES),
        priority: ["danger", "near", "weak"],
        quality: ["auto", "high", "medium", "low"],
        motion: ["system", "reduce", "full"],
      }))
        if (values.includes(source[key])) p[key] = source[key];
    }
    return p;
  }
  function checkpoint() {
    const data = read("checkpoint", null);
    if (!data || data.version !== 4 || !data.state) return null;
    const s = data.state,
      finite = (x, min, max) => Number.isFinite(x) && x >= min && x <= max;
    if (
      !Object.hasOwn(N.MODES, s.mode) ||
      !Number.isInteger(s.wave) ||
      !finite(s.wave, 1, 10000) ||
      !finite(s.hp, 0.001, 1e12) ||
      !finite(s.maxHp, 100, 1e12) ||
      s.hp > s.maxHp ||
      !finite(s.coins, 0, 1e15) ||
      !finite(s.score, 0, 1e15)
    )
      return null;
    if (
      !s.levels ||
      !s.relics ||
      !N.UPGRADES.every(
        (u) =>
          Number.isInteger(s.levels[u.id]) && finite(s.levels[u.id], 0, 120),
      )
    )
      return null;
    if (
      !Object.keys(N.RELICS).every(
        (k) => Number.isInteger(s.relics[k]) && finite(s.relics[k], 0, 3),
      )
    )
      return null;
    for (const k of [
      "kills",
      "elapsed",
      "pulseTimer",
      "shieldTimer",
      "waveKills",
      "waveBonus",
      "bossKills",
      "shots",
      "damageDealt",
    ])
      if (!finite(s[k], 0, 1e15)) return null;
    if (
      !s.damageTaken ||
      !Object.keys(s.damageTaken).every(
        (k) => Object.hasOwn(N.ENEMIES, k) && finite(s.damageTaken[k], 0, 1e15),
      )
    )
      return null;
    if (
      !Array.isArray(s.relicOptions) ||
      !s.relicOptions.every((k) => Object.hasOwn(N.RELICS, k))
    )
      return null;
    if (s.pendingRelic && s.relicOptions.length === 0) return null;
    return data;
  }
  N.storage = {
    read,
    write,
    remove,
    preferences,
    checkpoint,
    saveCheckpoint(s) {
      return write("checkpoint", {
        version: 4,
        savedAt: new Date().toISOString(),
        state: JSON.parse(JSON.stringify(s)),
      });
    },
    records() {
      const r = read("records", {}),
        safe = {};
      for (const k of Object.keys(N.MODES))
        safe[k] = Number.isFinite(r?.[k]) && r[k] >= 0 ? r[k] : 0;
      return safe;
    },
    history() {
      const h = read("history", []);
      return Array.isArray(h)
        ? h
            .filter(
              (x) =>
                x &&
                Number.isFinite(x.score) &&
                Number.isFinite(x.wave) &&
                Object.hasOwn(N.MODES, x.mode),
            )
            .slice(0, 10)
        : [];
    },
    finish(s) {
      const records = this.records(),
        isBest = s.score > records[s.mode];
      records[s.mode] = Math.max(records[s.mode], s.score);
      const a = write("records", records);
      const h = this.history();
      h.unshift({
        date: new Date().toISOString(),
        mode: s.mode,
        wave: s.wave,
        score: s.score,
        kills: s.kills,
        time: s.elapsed,
      });
      const b = write("history", h.slice(0, 10));
      const c = remove("checkpoint");
      return { isBest, saved: a && b && c, best: records[s.mode] };
    },
  };
})();
