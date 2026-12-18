/* LITH: mapa único de retratos y presencia visual. Los identificadores internos "aura" se conservan
   para guardados v5 y motor; aquí solo vive el nombre visible y la imagen. Sin red: rutas relativas. */
(() => {
  const N = window.Nucleo;
  N.LITH_DIR = "assets/LITH/web/";
  // Copias alineadas de assets/LITH/web (ver tools/build-lith-portraits.cjs). "source" es el original, guardado en fuente-arte/ (no se publica).
  N.LITH_PORTRAITS = Object.freeze({
    base: { file: "lith-base.webp", source: "Retrato chibi de LITH con sonrisa serena.png", use: "Expresión base y presentación" },
    talk: { file: "lith-talk.webp", source: "Androide chibi hablando con brillo rojo.png", use: "Diálogo normal" },
    focus: { file: "lith-focus.webp", source: "Androide táctica con auriculares rojos.png", use: "Concentrada mientras controla la torreta; variante con ojos abiertos de la base para el parpadeo" },
    command: { file: "lith-command.webp", source: "Androide táctica dando órdenes.png", use: "Activación de la asistencia o amenaza que requiere acción" },
    worry: { file: "lith-worry.webp", source: "Androida preocupada ante la alerta holográfica.png", use: "Nodo u objetivo secundario en riesgo" },
    alarm: { file: "lith-alarm.webp", source: "Alarma roja_ pánico cibernético.png", use: "Peligro crítico real, con límite de repetición" },
    surprise: { file: "lith-surprise.webp", source: "Alerta en negro_ ¡sorpresa!.png", use: "Primera aparición de un enemigo importante o giro del capítulo" },
    think: { file: "lith-think.webp", source: "LITH pensativa con signo de interrogación.png", use: "Análisis de situación o breve espera narrativa" },
    idea: { file: "lith-idea.webp", source: "Chica anime con idea brillante.png", use: "Recomendación de mejora en el taller" },
    cheer: { file: "lith-cheer.webp", source: "Chibi androide gamer celebrando con energía.png", use: "Objetivo completado o victoria de capítulo" },
    peace: { file: "lith-peace.webp", source: "Chibi cibernética con signo de paz.png", use: "Saludo o despedida informal" },
    laugh: { file: "lith-laugh.webp", source: "LITH riendo con energía futurista.png", use: "Momento distendido fuera de combate" },
  });
  // Evento del motor → gesto. Prioridades, cola y enfriamientos siguen en AuraCompanion.
  N.LITH_EXPRESSIONS = Object.freeze({
    chapterStart: "think", firstEnemy: "talk", dangerousAttack: "command", critical: "alarm", objectiveDanger: "worry",
    jammerActive: "command", signalRestored: "talk", auraReady: "talk", auraActive: "command", auraWarning: "focus",
    auraEnd: "peace", linkRecovered: "cheer", heal: "think", chapterEnd: "cheer", over: "alarm",
  });
  N.LITH_ALARM_GAP = 45; // segundos entre dos alarmas rojas; entre medias se usa la preocupación.
  N.lithExpression = (type, data, companion) => {
    let e = N.LITH_EXPRESSIONS[type] || "talk";
    if (type === "firstEnemy" && data?.type === "boss") e = "surprise";
    if (e === "alarm" && companion) {
      const clock = companion.clock || 0;
      if (companion.lastAlarm !== undefined && clock - companion.lastAlarm < N.LITH_ALARM_GAP) e = "worry";
      else companion.lastAlarm = clock;
    }
    return e;
  };
  // Escena de capítulo: presentación en el primero, giro en el cuarto, análisis en el resto.
  N.lithStoryExpression = (chapter) => (chapter === 1 ? "base" : chapter === 4 ? "surprise" : "think");
  if (typeof document === "undefined") return;

  const cache = new Map();
  function load(key) {
    if (cache.has(key)) return cache.get(key);
    const img = new Image(), entry = { img, ok: null };
    img.decoding = "async";
    img.onload = () => { entry.ok = true; };
    img.onerror = () => { entry.ok = false; };
    img.src = N.LITH_DIR + N.LITH_PORTRAITS[key].file;
    cache.set(key, entry);
    return entry;
  }
  class LithPortrait {
    constructor(element, prefs) {
      this.el = element; this.p = prefs; this.current = null; this.timer = 0; this.revert = null; this.glance = 0; this.glancing = false;
      this.el.classList.add("lith-portrait");
      this.imgs = [0, 1].map(() => { const i = document.createElement("img"); i.alt = ""; i.draggable = false; this.el.append(i); return i; });
      this.active = 0;
    }
    get reduced() { return this.p.motion === "reduce" || (this.p.motion !== "full" && matchMedia("(prefers-reduced-motion: reduce)").matches); }
    /* Cambia el gesto con fundido corto. "hold" (s) vuelve al gesto anterior al terminar. */
    set(key, hold = 0) {
      if (!N.LITH_PORTRAITS[key]) key = "base";
      if (hold) { this.revert = this.current || "base"; this.timer = hold; } else { this.revert = null; this.timer = 0; }
      this.glance = 0; this.glancing = false;
      this.swap(key); this.current = key;
    }
    swap(key) {
      const entry = load(key);
      const apply = () => {
        this.el.classList.toggle("is-missing", entry.ok === false);
        if (entry.ok === false) return;
        const next = this.imgs[1 - this.active], prev = this.imgs[this.active];
        if (next.src !== entry.img.src) next.src = entry.img.src;
        next.classList.add("on"); prev.classList.remove("on"); this.active = 1 - this.active;
      };
      if (entry.ok === null) { entry.img.addEventListener("load", apply, { once: true }); entry.img.addEventListener("error", apply, { once: true }); }
      else apply();
    }
    clear() { this.current = null; this.revert = null; this.timer = 0; for (const i of this.imgs) i.classList.remove("on"); }
    update(dt) {
      if (!dt || !this.current) return;
      if (this.timer > 0) { this.timer -= dt; if (this.timer <= 0 && this.revert) { const back = this.revert; this.revert = null; this.swap(back); this.current = back; } return; }
      // Parpadeo: la base tiene los ojos cerrados; la variante "focus" comparte encuadre y abre la mirada un instante.
      if (this.current !== "base" || this.reduced) return;
      this.glance += dt;
      if (!this.glancing && this.glance > 6.5) { this.glancing = true; this.glance = 0; this.swap("focus"); }
      else if (this.glancing && this.glance > 0.9) { this.glancing = false; this.glance = -Math.random() * 3; this.swap("base"); }
    }
  }
  N.LithPortrait = LithPortrait;
  N.lithPreload = () => { for (const key of Object.keys(N.LITH_PORTRAITS)) load(key); };
  N.lithStatus = () => Object.fromEntries([...cache].map(([k, v]) => [k, v.ok]));
})();
