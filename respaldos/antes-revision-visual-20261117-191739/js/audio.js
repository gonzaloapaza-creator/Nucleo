/* Música, ambiente y efectos sintetizados originales. Sin archivos externos ni peticiones de red.
   Buses: master → música / efectos / ambiente. El audio arranca solo tras una interacción. */
(() => {
  class AudioEngine {
    constructor(prefs) {
      this.p = prefs;
      this.ctx = null;
      this.mood = "menu";
      this.voices = 0;
      this.step = 0;
      this.lastShot = 0;
      this.lastHit = 0;
      this.timer = null;
      this.pending = null;
      this.hum = null;
      document.addEventListener("visibilitychange", () => this.apply());
    }
    async unlock() {
      if (!this.p.sound) return false;
      try {
        if (!this.ctx) {
          const Audio = window.AudioContext || window.webkitAudioContext;
          if (!Audio) return false;
          this.ctx = new Audio();
          this.masterGain = this.ctx.createGain();
          this.compressor = this.ctx.createDynamicsCompressor();
          this.compressor.threshold.value = -18;
          this.compressor.ratio.value = 6;
          this.compressor.knee.value = 12;
          this.masterGain.connect(this.compressor);
          this.compressor.connect(this.ctx.destination);
          this.music = this.ctx.createGain();
          this.sfx = this.ctx.createGain();
          this.ambient = this.ctx.createGain();
          for (const bus of [this.music, this.sfx, this.ambient])
            bus.connect(this.masterGain);
          this.noise = this.ctx.createBuffer(
            1,
            this.ctx.sampleRate,
            this.ctx.sampleRate,
          );
          const data = this.noise.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
          this.nextNote = this.ctx.currentTime + 0.05;
          this.timer = setInterval(() => this.schedule(), 100);
          this.startHum();
        }
        if (this.ctx.state === "suspended") {
          this.pending ||= this.ctx
            .resume()
            .finally(() => (this.pending = null));
          await this.pending;
        }
        this.apply();
        return this.ctx.state === "running";
      } catch {
        return false;
      }
    }
    /* Ambiente del reactor: zumbido grave con modulación lenta y aire filtrado. */
    startHum() {
      const c = this.ctx,
        out = c.createGain();
      out.gain.value = 0.0001;
      out.connect(this.ambient);
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 180;
      lp.connect(out);
      for (const [f, type, g] of [
        [55, "sawtooth", 0.16],
        [55.6, "triangle", 0.22],
        [110, "sine", 0.1],
      ]) {
        const o = c.createOscillator(),
          og = c.createGain();
        o.type = type;
        o.frequency.value = f;
        og.gain.value = g;
        o.connect(og);
        og.connect(lp);
        o.start();
      }
      const lfo = c.createOscillator(),
        lfoGain = c.createGain();
      lfo.frequency.value = 0.21;
      lfoGain.gain.value = 60;
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);
      lfo.start();
      const air = c.createBufferSource(),
        airFilter = c.createBiquadFilter(),
        airGain = c.createGain();
      air.buffer = this.noise;
      air.loop = true;
      airFilter.type = "bandpass";
      airFilter.frequency.value = 900;
      airFilter.Q.value = 0.6;
      airGain.gain.value = 0.045;
      air.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(out);
      air.start();
      this.hum = { out, lp };
    }
    apply() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime,
        on = this.p.sound && !document.hidden,
        paused = this.mood === "paused",
        master = (this.p.master ?? 80) / 100;
      this.masterGain.gain.setTargetAtTime(on ? master : 0, t, 0.08);
      this.music.gain.setTargetAtTime(
        (this.p.music / 100) * 0.38 * (paused ? 0.25 : 1),
        t,
        0.15,
      );
      this.sfx.gain.setTargetAtTime((this.p.sfx / 100) * 0.6, t, 0.03);
      const combat = this.mood === "combat" || this.mood === "boss";
      this.ambient.gain.setTargetAtTime(
        ((this.p.ambient ?? 45) / 100) *
          (paused ? 0.25 : combat ? 0.9 : this.mood === "menu" ? 0.6 : 0.45),
        t,
        0.4,
      );
      if (this.hum) {
        this.hum.out.gain.setTargetAtTime(0.5, t, 1.2);
        this.hum.lp.frequency.setTargetAtTime(
          this.mood === "boss" ? 260 : combat ? 210 : 150,
          t,
          1,
        );
      }
    }
    setMood(mood) {
      if (mood === this.mood) return;
      this.mood = mood;
      this.step = 0;
      if (this.ctx) this.nextNote = this.ctx.currentTime + 0.08;
      this.apply();
    }
    voice(
      freq,
      duration,
      {
        type = "sine",
        gain = 0.15,
        end = freq,
        bus = "sfx",
        time = null,
        noise = false,
        filter = 2500,
        filterEnd = null,
        filterType = "lowpass",
        attack = 0.008,
      } = {},
    ) {
      if (
        !this.ctx ||
        this.ctx.state !== "running" ||
        !this.p.sound ||
        this.voices >= 40
      )
        return;
      const t = time ?? this.ctx.currentTime,
        g = this.ctx.createGain();
      let source, lp;
      if (noise) {
        source = this.ctx.createBufferSource();
        source.buffer = this.noise;
        lp = this.ctx.createBiquadFilter();
        lp.type = filterType;
        lp.frequency.setValueAtTime(filter, t);
        if (filterEnd)
          lp.frequency.exponentialRampToValueAtTime(
            Math.max(40, filterEnd),
            t + duration,
          );
        source.connect(lp);
        lp.connect(g);
      } else {
        source = this.ctx.createOscillator();
        source.type = type;
        source.frequency.setValueAtTime(Math.max(20, freq), t);
        source.frequency.exponentialRampToValueAtTime(
          Math.max(20, end),
          t + duration,
        );
        source.connect(g);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      g.connect(this[bus]);
      source.start(t);
      source.stop(t + duration + 0.02);
      this.voices++;
      source.onended = () => {
        source.disconnect();
        lp?.disconnect();
        g.disconnect();
        this.voices = Math.max(0, this.voices - 1);
      };
    }
    effect(name) {
      if (
        !this.ctx ||
        this.ctx.state !== "running" ||
        !this.p.sound ||
        this.p.sfx === 0
      )
        return;
      const t = this.ctx.currentTime,
        v = (f, d, o) => this.voice(f, d, o);
      switch (name) {
        case "shot":
          if (t - this.lastShot < 0.055) return;
          this.lastShot = t;
          v(920 + Math.random() * 160, 0.09, { type: "square", gain: 0.05, end: 180 });
          v(0, 0.05, { noise: true, gain: 0.06, filter: 5200, filterEnd: 900 });
          break;
        case "hit":
          if (t - this.lastHit < 0.04) return;
          this.lastHit = t;
          v(0, 0.06, { noise: true, gain: 0.05, filter: 2600, filterEnd: 700 });
          break;
        case "hitArmor":
          if (t - this.lastHit < 0.04) return;
          this.lastHit = t;
          v(1800 + Math.random() * 400, 0.07, { type: "triangle", gain: 0.05, end: 600 });
          v(0, 0.05, { noise: true, gain: 0.04, filter: 4000, filterType: "bandpass" });
          break;
        case "hitShield":
          if (t - this.lastHit < 0.04) return;
          this.lastHit = t;
          v(620, 0.09, { type: "sine", gain: 0.05, end: 420 });
          break;
        case "destroy":
          v(140, 0.16, { type: "triangle", gain: 0.1, end: 40 });
          v(0, 0.18, { noise: true, gain: 0.09, filter: 2200, filterEnd: 300 });
          break;
        case "destroyBig":
          v(90, 0.4, { type: "triangle", gain: 0.22, end: 30 });
          v(0, 0.45, { noise: true, gain: 0.16, filter: 1800, filterEnd: 150 });
          v(0, 0.12, { noise: true, gain: 0.08, filter: 6000, filterEnd: 2000, time: t + 0.02 });
          break;
        case "damage":
          v(100, 0.26, { type: "triangle", gain: 0.25, end: 38 });
          v(0, 0.2, { noise: true, gain: 0.14, filter: 700, filterEnd: 200 });
          v(2400, 0.05, { type: "square", gain: 0.03, end: 1200 });
          break;
        case "crash":
          v(0, 0.14, { noise: true, gain: 0.08, filter: 1400, filterEnd: 300 });
          break;
        case "pulse":
          v(60, 0.6, { type: "sine", gain: 0.42, end: 190, attack: 0.02 });
          v(0, 0.4, { noise: true, gain: 0.16, filter: 400, filterEnd: 2600 });
          v(880, 0.3, { type: "sine", gain: 0.06, end: 1760, time: t + 0.05 });
          break;
        case "shield":
          v(420, 0.22, { type: "sine", gain: 0.14, end: 840 });
          v(0, 0.3, { noise: true, gain: 0.07, filter: 3000, filterType: "bandpass" });
          break;
        case "purchase":
          [0, 4, 7].forEach((n, i) =>
            v(440 * Math.pow(2, n / 12), 0.22, { gain: 0.09, time: t + i * 0.06 }),
          );
          v(0, 0.08, { noise: true, gain: 0.05, filter: 3500, filterType: "bandpass", time: t + 0.02 });
          break;
        case "relic":
          [0, 7, 12, 16].forEach((n, i) =>
            v(330 * Math.pow(2, n / 12), 0.35, { gain: 0.09, time: t + i * 0.08, type: "triangle" }),
          );
          break;
        case "denied":
          v(220, 0.12, { type: "square", gain: 0.04, end: 180 });
          v(180, 0.14, { type: "square", gain: 0.04, end: 150, time: t + 0.1 });
          break;
        case "waveEnd":
          [0, 7, 12].forEach((n, i) =>
            v(330 * Math.pow(2, n / 12), 0.35, { gain: 0.11, time: t + i * 0.12 }),
          );
          break;
        case "wave":
          v(330, 0.18, { type: "triangle", gain: 0.08 });
          v(440, 0.3, { type: "triangle", gain: 0.08, time: t + 0.16 });
          break;
        case "boss":
          v(130, 0.7, { type: "sawtooth", gain: 0.07, end: 65 });
          v(65, 0.9, { type: "triangle", gain: 0.14, end: 50, time: t + 0.1 });
          v(0, 0.5, { noise: true, gain: 0.05, filter: 500, filterEnd: 120 });
          break;
        case "alert":
          v(660, 0.14, { type: "square", gain: 0.035 });
          v(660, 0.14, { type: "square", gain: 0.035, time: t + 0.22 });
          break;
        case "over":
          [220, 165, 110].forEach((f, i) =>
            v(f, 0.7, { type: "triangle", gain: 0.15, time: t + i * 0.18, end: f * 0.7 }),
          );
          v(0, 1.4, { noise: true, gain: 0.14, filter: 1600, filterEnd: 80 });
          break;
        case "ready":
          v(660, 0.14, { gain: 0.09 });
          v(990, 0.22, { gain: 0.07, time: t + 0.08 });
          break;
        case "enemyShot":
          v(290, 0.13, { type: "triangle", gain: 0.06, end: 140 });
          break;
        case "ui":
          v(1200, 0.04, { type: "sine", gain: 0.03, end: 900 });
          break;
      }
    }
    schedule() {
      if (
        !this.ctx ||
        this.ctx.state !== "running" ||
        !this.p.sound ||
        !this.p.music ||
        this.mood === "paused" ||
        document.hidden
      )
        return;
      const t = this.ctx.currentTime;
      if (this.nextNote < t - 0.3) this.nextNote = t + 0.04;
      const active = this.mood === "combat" || this.mood === "boss",
        boss = this.mood === "boss",
        bpm = boss ? 132 : active ? 108 : 78,
        stepTime = 60 / bpm / 2;
      while (this.nextNote < t + 0.18) {
        const time = this.nextNote,
          index = this.step % 64,
          bar = Math.floor(index / 16),
          root = [45, 41, 48, 43][bar];
        const hz = (m) => 440 * Math.pow(2, (m - 69) / 12),
          notes = [0, 7, 12, 15, 12, 7, 10, 7],
          note = root + notes[index % 8];
        if (index % 4 === 0)
          this.voice(hz(root - 12), stepTime * 3.5, {
            type: "sine",
            gain: active ? 0.13 : 0.07,
            bus: "music",
            time,
          });
        if (active || index % 2 === 0)
          this.voice(hz(note + 12), stepTime * 1.5, {
            type: "triangle",
            gain: boss ? 0.065 : active ? 0.05 : 0.033,
            bus: "music",
            time,
          });
        if (index % 16 === 0)
          for (const offset of [0, 3, 7])
            this.voice(hz(root + offset), stepTime * 12, {
              gain: 0.028,
              bus: "music",
              time,
            });
        if (active) {
          if (index % 4 === 0)
            this.voice(105, 0.18, { gain: 0.24, end: 36, bus: "music", time });
          if (index % 4 === 2)
            this.voice(0, 0.1, {
              noise: true,
              filter: 1800,
              gain: 0.055,
              bus: "music",
              time,
            });
          this.voice(0, 0.035, {
            noise: true,
            filter: 6500,
            gain: boss ? 0.023 : 0.014,
            bus: "music",
            time,
          });
        }
        this.step++;
        this.nextNote += stepTime;
      }
    }
  }
  window.Nucleo.AudioEngine = AudioEngine;
})();
