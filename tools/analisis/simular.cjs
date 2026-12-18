/* Simulación sin navegador: campaña y supervivencia con perfiles de jugador.
   Uso: node tools/analisis/simular.cjs [semillas=5]
   Escribe docs/analisis-datos/simulacion.json y simulacion.md. No modifica el juego. */
const { load, rng, table, f0, f1, write } = require("./cargar.cjs");
const DT = 1 / 120, CX = 450, CY = 330;
const SEEDS = Number(process.argv[2] || 5);

/* Perfiles. "acierto" es la probabilidad de que un disparo manual pase por el radio de impacto
   del objetivo (el motor acepta |distancia perpendicular| <= radio + 6). "reaccion" es el tiempo
   sin disparar al cambiar de objetivo. LITH apunta perfecto durante 8 s cuando el perfil la activa. */
const PERFILES = {
  buena: { nombre: "Buena (90 %)", acierto: 0.9, reaccion: 0.2, pulso: "tactico", lith: "tactico", prioridad: "amenaza" },
  media: { nombre: "Media (60 %)", acierto: 0.6, reaccion: 0.35, pulso: "reactivo", lith: "lista", prioridad: "cercano" },
  mala: { nombre: "Mala (35 %)", acierto: 0.35, reaccion: 0.55, pulso: "panico", lith: "lista", prioridad: "cercano" },
  malaSinLith: { nombre: "Mala (35 %) sin LITH", acierto: 0.35, reaccion: 0.55, pulso: "panico", lith: "nunca", prioridad: "cercano" },
};
const MODOS = ["relaxed", "normal", "hard"];

/* Estrategias de taller. "equilibrada" es la de tests/campaign.test.cjs (jugador típico). */
const ESTRATEGIAS = {
  equilibrada: (s) => (s.levels.rate < s.levels.damage ? ["rate", "damage", "armor"] : ["damage", "rate", "armor"]),
  potencia: () => ["damage"],
  cadencia: () => ["rate"],
  blindaje: (s) => (s.levels.armor <= s.levels.damage ? ["armor", "damage"] : ["damage", "armor"]),
  amplificador: (s) => (s.levels.pulse <= s.levels.damage ? ["pulse", "damage"] : ["damage", "pulse"]),
  sinBlindaje: (s) => (s.levels.rate < s.levels.damage ? ["rate", "damage"] : ["damage", "rate"]),
};

function comprar(e, estrategia, log) {
  const s = e.s, antes = s.coins, compras = [];
  if (s.pendingRelic) {
    const k = s.relicOptions[0];
    if (e.chooseRelic(k)) compras.push("módulo:" + k);
  }
  if (s.hp < s.maxHp * 0.65 && e.purchase("repair").ok) compras.push("repair");
  for (let i = 0; i < 20; i++) {
    const order = ESTRATEGIAS[estrategia](s);
    const k = order.find((id) => e.purchase(id).ok);
    if (!k) break;
    compras.push(k);
  }
  log?.push({ capitulo: s.chapter, fase: s.stage, oleada: s.wave, creditos: antes, gastado: antes - s.coins, compras, niveles: { ...s.levels }, modulosPendientes: s.pendingRelic });
  e.captureCheckpoint(); // app.js guarda checkpoint tras cada compra
}

class Bot {
  constructor(e, perfil, r) { this.e = e; this.p = perfil; this.r = r; this.reset(); }
  reset() { this.target = null; this.wait = this.p.reaccion; this.reeval = 0; }
  dist(en) { return Math.hypot(en.x - CX, en.y - CY); }
  goalDist(en) { const g = en.coolantTarget ? this.e.auxPosition() : { x: CX, y: CY }; return Math.hypot(en.x - g.x, en.y - g.y); }
  score(en) {
    if (this.p.prioridad !== "amenaza") return this.dist(en);
    let t = this.goalDist(en) / Math.max(1, en.speed);
    if (en.jammer) t -= 1000;
    if (en.type === "shooter" && this.goalDist(en) < 200) t -= 30;
    if (en.type === "support") t -= 8;
    if (en.type === "boss") t += 15; // el jefe no se acerca: limpiar escolta primero
    return t;
  }
  pick() {
    let best = null, bs = Infinity;
    for (const en of this.e.enemies) if (en.hp > 0) { const sc = this.score(en); if (sc < bs) { bs = sc; best = en; } }
    return best;
  }
  step() {
    const e = this.e, s = e.s;
    if (s.auto) { e.input.down = false; this.target = null; return; }
    const alive = this.target && this.target.hp > 0 && e.enemies.includes(this.target);
    if (!alive) {
      if (this.target) this.wait = this.p.reaccion;
      this.target = this.pick();
      if (!this.target) { e.input.down = false; return; }
    } else if (this.p.prioridad === "amenaza" && (this.reeval -= DT) <= 0) {
      this.reeval = 0.5;
      const better = this.pick();
      if (better && better !== this.target && this.score(better) < this.score(this.target) - 2) { this.target = better; this.wait = this.p.reaccion; }
    }
    if (this.wait > 0) { this.wait -= DT; e.input.down = false; return; }
    const t = this.target;
    e.input.down = true;
    if (e.shotTimer - DT <= 0) {
      if (this.r() < this.p.acierto) { e.input.x = t.x; e.input.y = t.y; }
      else {
        // Fallo: el rayo pasa a un lado del objetivo, fuera de su radio de impacto.
        const a = Math.atan2(t.y - CY, t.x - CX), side = this.r() < 0.5 ? -1 : 1, off = t.radius + 9 + this.r() * 25;
        e.input.x = t.x + Math.cos(a + Math.PI / 2) * off * side;
        e.input.y = t.y + Math.sin(a + Math.PI / 2) * off * side;
      }
    }
  }
  abilities() {
    const e = this.e, s = e.s, alive = e.enemies.filter((x) => x.hp > 0);
    if (s.pulseTimer <= 0 && alive.length + e.projectiles.length) {
      const near = (r) => alive.filter((x) => this.dist(x) < r || this.goalDist(x) < r - 140).length;
      const proj = (r) => e.projectiles.some((p) => Math.hypot(p.x - CX, p.y - CY) < r);
      const use = this.p.pulso === "tactico" ? near(210) >= 3 || proj(130) || alive.some((x) => this.goalDist(x) < 75)
        : this.p.pulso === "reactivo" ? alive.some((x) => this.goalDist(x) < 90) || proj(90)
        : alive.some((x) => this.goalDist(x) < 60) || proj(60);
      if (use) e.pulse();
    }
    if (s.lith.state === "ready" && !s.auto && this.p.lith !== "nunca") {
      const use = this.p.lith === "tactico" ? alive.length >= 4 || alive.some((x) => x.type === "boss") : alive.length >= 1;
      if (use) e.activateLith();
    }
  }
}

function nuevoMotor(N, seed, mode) {
  const stats = { shots: 0, hits: 0, autoShots: 0, damage: 0, spawns: 0, waveSpawn: 0, extra: 0 };
  let flag = false, engine;
  engine = new N.Engine((type, d) => {
    if (type === "hit" && d.kind === "shot") flag = true;
    if (type === "shot") { if (engine.s.auto) stats.autoShots++; else { stats.shots++; if (flag) stats.hits++; } flag = false; }
    if (type === "damage") stats.damage += d.amount;
    if (type === "wave") stats.waveSpawn = 0;
    if (type === "spawn") {
      stats.spawns++;
      // Lo que aparece por encima de la composición escrita son refuerzos (o invocaciones del controlador).
      if (++stats.waveSpawn > engine.waveInitial) { engine.enemies[engine.enemies.length - 1].extra = true; stats.extra++; }
    }
  }, rng(seed * 7919 + 17));
  engine.reset(mode);
  return { engine, stats };
}

function campaign(perfilKey, mode, seed, estrategia = "equilibrada", log = null) {
  const { N } = load(), { engine: e, stats } = nuevoMotor(N, seed, mode);
  const bot = new Bot(e, PERFILES[perfilKey], rng(seed * 104729 + 3));
  e.startCampaign();
  const caps = [], LIMIT = 12;
  let cap = null, relicChoices = 0;
  const open = () => { cap = { capitulo: e.s.chapter, tiempo: 0, tiempoEspera: 0, derrotas: 0, hpMin: 1, auxMin: 100, bajasIni: e.s.kills, extra: 0, nivelesIni: { ...e.s.levels }, creditosIni: e.s.coins, bloqueado: false }; };
  open();
  let guard = 0, faseMin = 1, auxFase = 100;
  while (guard++ < 120 * 3600 * 2) {
    const s = e.s;
    if (s.phase === "combat") {
      bot.step(); bot.abilities();
      e.update(DT);
      cap.tiempo += DT;
      const vivos = e.enemies.filter((x) => x.hp > 0);
      cap.maxVivos = Math.max(cap.maxVivos || 0, vivos.length);
      if (vivos.some((x) => x.type === "boss")) cap.jefeSeg = (cap.jefeSeg || 0) + DT;
      const originals = vivos.some((x) => !x.extra);
      if (e.s.phase === "combat" && !e.queue.length && !originals && !e.stageObjectiveReady()) cap.tiempoEspera += DT;
      faseMin = Math.min(faseMin, e.s.hp / e.s.maxHp);
      if (e.s.mission) auxFase = Math.min(auxFase, e.s.mission.auxHp);
      // Solo cuentan las fases superadas; un intento perdido se registra como derrota.
      if (e.s.phase === "shop" || e.s.phase === "chapterEnd") { cap.hpMin = Math.min(cap.hpMin, faseMin); cap.auxMin = Math.min(cap.auxMin, auxFase); faseMin = 1; auxFase = 100; }
      if (e.s.phase === "over") { faseMin = 1; auxFase = 100; }
      continue;
    }
    if (s.phase === "over") {
      cap.derrotas++;
      if (cap.derrotas > LIMIT) { cap.bloqueado = true; caps.push(cap); break; }
      e.retryCheckpoint(); bot.reset();
      continue;
    }
    if (s.phase === "shop") {
      if (s.pendingRelic) relicChoices++;
      comprar(e, estrategia, log);
      if (s.mission?.completed) { e.s.phase = "chapterEnd"; e.advanceChapter(); open(); }
      else e.nextWave();
      bot.reset();
      continue;
    }
    if (s.phase === "chapterEnd") {
      cap.limpio = s.elapsed; cap.bajas = s.kills - cap.bajasIni; cap.hpFinal = s.hp / s.maxHp;
      caps.push(cap);
      if (s.chapter >= 5) break;
      e.enterChapterWorkshop();
      continue;
    }
    break;
  }
  // elapsed es acumulado: convertir en tiempo limpio por capítulo
  let prev = 0;
  for (const c of caps) { if (c.limpio !== undefined) { const v = c.limpio; c.limpio = v - prev; prev = v; } }
  return {
    perfil: perfilKey, modo: mode, semilla: seed, estrategia, capitulos: caps,
    completada: caps.length === 5 && !caps.some((c) => c.bloqueado),
    precision: stats.shots ? stats.hits / stats.shots : 0, disparosManual: stats.shots, disparosLith: stats.autoShots,
    eleccionesModulo: relicChoices, modulosFinal: { ...e.s.relics }, nivelesFinal: { ...e.s.levels },
    pendienteSinElegir: e.s.pendingRelic, bajas: e.s.kills, jefes: e.s.bossKills,
  };
}

function survival(perfilKey, mode, seed, estrategia = "equilibrada", maxWave = 80) {
  const { N } = load(), { engine: e, stats } = nuevoMotor(N, seed, mode);
  const bot = new Bot(e, PERFILES[perfilKey], rng(seed * 104729 + 5));
  e.start();
  let guard = 0, t = 0;
  while (guard++ < 120 * 3600 * 4) {
    const s = e.s;
    if (s.phase === "combat") { bot.step(); bot.abilities(); e.update(DT); t += DT; continue; }
    if (s.phase === "shop") { if (s.wave >= maxWave) break; comprar(e, estrategia); e.nextWave(); bot.reset(); continue; }
    break;
  }
  return { perfil: perfilKey, modo: mode, semilla: seed, estrategia, oleada: e.s.wave, perdio: e.s.phase === "over", tiempo: t, niveles: { ...e.s.levels }, modulos: { ...e.s.relics }, precision: stats.shots ? stats.hits / stats.shots : 0 };
}

const median = (a) => { const b = [...a].sort((x, y) => x - y); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

/* ---------- ejecución ---------- */
const t0 = Date.now();
const resultados = { semillas: SEEDS, campana: [], supervivencia: [], estrategias: [], tallerTipico: [] };
for (const modo of MODOS)
  for (const perfil of Object.keys(PERFILES))
    for (let seed = 1; seed <= SEEDS; seed++) resultados.campana.push(campaign(perfil, modo, seed));
for (const modo of MODOS)
  for (const perfil of Object.keys(PERFILES))
    for (let seed = 1; seed <= SEEDS; seed++) resultados.supervivencia.push(survival(perfil, modo, seed));
for (const est of Object.keys(ESTRATEGIAS))
  for (const perfil of ["media", "buena"])
    for (let seed = 1; seed <= SEEDS; seed++) resultados.estrategias.push(survival(perfil, "normal", seed, est));
// Campaña por estrategia (perfil medio, normal) para ver si alguna rompe o resuelve la campaña
resultados.estrategiasCampana = [];
for (const est of Object.keys(ESTRATEGIAS))
  for (let seed = 1; seed <= SEEDS; seed++) resultados.estrategiasCampana.push(campaign("media", "normal", seed, est));
const log = [];
campaign("media", "normal", 1, "equilibrada", log);
resultados.tallerTipico = log;
resultados.segundos = (Date.now() - t0) / 1000;
write("simulacion.json", JSON.stringify(resultados, null, 1));

/* ---------- tablas ---------- */
const NOMBRE_MODO = { relaxed: "Relax", normal: "Normal", hard: "Intenso" };
let md = `# Simulación de partidas (generado por tools/analisis/simular.cjs)\n\n` +
  `Semillas por combinación: ${SEEDS}. Paso fijo 1/120 s, como app.js. Tiempo de cálculo: ${f1(resultados.segundos)} s.\n` +
  `Valores: mediana entre semillas salvo indicación. "Derrotas" = media de derrotas por partida (reintento desde el checkpoint, como el botón Reintentar).\n\n`;

md += "## Precisión medida (disparos manuales que impactan)\n\n" + table(["Perfil", "Precisión medida", "Disparos LITH / total"],
  Object.keys(PERFILES).map((p) => {
    const rs = resultados.campana.filter((r) => r.perfil === p && r.modo === "normal");
    return [PERFILES[p].nombre, f0(mean(rs.map((r) => r.precision)) * 100) + " %", f0(mean(rs.map((r) => r.disparosLith / (r.disparosLith + r.disparosManual))) * 100) + " %"];
  })) + "\n\n";

md += "## Campaña: resumen por dificultad y perfil\n\n" + table(["Dificultad", "Perfil", "Completada", "Combate total (s)", "Con reintentos (s)", "Derrotas/partida", "Vida mínima", "Bajas", "Elecciones de módulo"],
  MODOS.flatMap((m) => Object.keys(PERFILES).map((p) => {
    const rs = resultados.campana.filter((r) => r.perfil === p && r.modo === m);
    return [NOMBRE_MODO[m], PERFILES[p].nombre, rs.filter((r) => r.completada).length + "/" + rs.length,
      f0(median(rs.map((r) => r.capitulos.reduce((a, c) => a + (c.limpio || 0), 0)))),
      f0(median(rs.map((r) => r.capitulos.reduce((a, c) => a + c.tiempo, 0)))),
      f1(mean(rs.map((r) => r.capitulos.reduce((a, c) => a + c.derrotas, 0)))),
      f0(median(rs.map((r) => Math.min(...r.capitulos.map((c) => c.hpMin)))) * 100) + " %",
      f0(median(rs.map((r) => r.bajas))),
      rs.map((r) => r.eleccionesModulo).join("/")];
  }))) + "\n\n";

for (const m of MODOS) {
  md += `## Campaña ${NOMBRE_MODO[m]}: por capítulo (duración limpia s · vida mínima · derrotas medias)\n\n`;
  md += table(["Capítulo", ...Object.keys(PERFILES).map((p) => PERFILES[p].nombre)],
    [1, 2, 3, 4, 5].map((ch) => [ch, ...Object.keys(PERFILES).map((p) => {
      const cs = resultados.campana.filter((r) => r.perfil === p && r.modo === m).map((r) => r.capitulos[ch - 1]).filter(Boolean);
      if (!cs.length) return "—";
      const blocked = cs.filter((c) => c.bloqueado).length;
      const ok = cs.filter((c) => c.limpio !== undefined);
      return (ok.length ? f0(median(ok.map((c) => c.limpio))) + " s" : "—") + " · " + f0(median(cs.map((c) => c.hpMin)) * 100) + " % · " + f1(mean(cs.map((c) => c.derrotas))) + (blocked ? ` · ${blocked} bloq.` : "") + (ch === 2 ? " · aux≥" + f0(Math.min(...cs.map((c) => c.auxMin))) : "");
    })])) + "\n\n";
}

md += "## Tiempo de espera por objetivo y densidad (perfil medio, Normal)\n\n«Espera» = segundos en combate sin enemigos de la composición escrita, con el objetivo aún sin cumplir (solo refuerzos cada 3,5 s, engine.js:762-768).\n\n" +
  table(["Capítulo", "Espera (s, mediana)", "Duración (s)", "% del capítulo", "Máx. enemigos vivos a la vez", "Jefe vivo (s)"], [1, 2, 3, 4, 5].map((ch) => {
    const cs = resultados.campana.filter((r) => r.perfil === "media" && r.modo === "normal").map((r) => r.capitulos[ch - 1]).filter(Boolean);
    const w = median(cs.map((c) => c.tiempoEspera)), d = median(cs.map((c) => c.tiempo));
    return [ch, f1(w), f0(d), f0((w / d) * 100) + " %", f0(median(cs.map((c) => c.maxVivos || 0))), f1(median(cs.map((c) => c.jefeSeg || 0)))];
  })) + "\n\n";
md += "### Mismo cuadro, perfil malo (35 %) en Intenso\n\n" +
  table(["Capítulo", "Espera (s)", "Duración (s)", "Máx. enemigos vivos", "Jefe vivo (s)"], [1, 2, 3, 4, 5].map((ch) => {
    const cs = resultados.campana.filter((r) => r.perfil === "mala" && r.modo === "hard").map((r) => r.capitulos[ch - 1]).filter(Boolean);
    return [ch, f1(median(cs.map((c) => c.tiempoEspera))), f0(median(cs.map((c) => c.tiempo))), f0(median(cs.map((c) => c.maxVivos || 0))), f1(median(cs.map((c) => c.jefeSeg || 0)))];
  })) + "\n\n";

md += "## Supervivencia: oleada en la que pierde cada perfil (mediana, mín–máx; tope 80)\n\n" + table(["Perfil", ...MODOS.map((m) => NOMBRE_MODO[m])],
  Object.keys(PERFILES).map((p) => [PERFILES[p].nombre, ...MODOS.map((m) => {
    const rs = resultados.supervivencia.filter((r) => r.perfil === p && r.modo === m), w = rs.map((r) => r.oleada);
    return `${f0(median(w))} (${Math.min(...w)}–${Math.max(...w)}) · ${f0(median(rs.map((r) => r.tiempo)) / 60)} min`;
  })])) + "\n\n";

md += "## Estrategias de taller en Supervivencia Normal (oleada alcanzada, mediana)\n\n" + table(["Estrategia", "Perfil medio", "Perfil bueno"],
  Object.keys(ESTRATEGIAS).map((est) => [est, ...["media", "buena"].map((p) => {
    const w = resultados.estrategias.filter((r) => r.estrategia === est && r.perfil === p).map((r) => r.oleada);
    return `${f0(median(w))} (${Math.min(...w)}–${Math.max(...w)})`;
  })])) + "\n\n";

md += "## Estrategias de taller en Campaña Normal, perfil medio\n\n" + table(["Estrategia", "Completadas", "Derrotas/partida", "Vida mínima", "Combate (s)"],
  Object.keys(ESTRATEGIAS).map((est) => {
    const rs = resultados.estrategiasCampana.filter((r) => r.estrategia === est);
    return [est, rs.filter((r) => r.completada).length + "/" + rs.length, f1(mean(rs.map((r) => r.capitulos.reduce((a, c) => a + c.derrotas, 0)))),
      f0(median(rs.map((r) => Math.min(...r.capitulos.map((c) => c.hpMin)))) * 100) + " %", f0(median(rs.map((r) => r.capitulos.reduce((a, c) => a + (c.limpio || 0), 0))))];
  })) + "\n\n";

md += "## Taller típico (perfil medio, Normal, estrategia equilibrada, semilla 1)\n\n" + table(["Cap.", "Fase", "Créditos", "Gastado", "Compras", "Niveles tras compra (P/C/B/A)"],
  log.map((l) => [l.capitulo, l.fase, l.creditos, l.gastado, l.compras.join(", ") || "nada", `${l.niveles.damage}/${l.niveles.rate}/${l.niveles.armor}/${l.niveles.pulse}`])) + "\n";
write("simulacion.md", md);
console.log(md);
