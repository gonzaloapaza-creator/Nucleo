/* Tablas de balance a partir de js/config.js, js/campaign.js y js/engine.js, sin navegador.
   Uso: node tools/analisis/numeros.cjs   (ejecutar antes simular.cjs para usar los niveles típicos)
   Escribe docs/analisis-datos/numeros.md. */
const fs = require("node:fs"), path = require("node:path");
const { load, table, f0, f1, f2, write, OUT } = require("./cargar.cjs");
const { N } = load();
const MODOS = ["relaxed", "normal", "hard"], NM = { relaxed: "Relax", normal: "Normal", hard: "Intenso" };
const TYPES = ["scout", "fast", "tank", "shooter", "splitter", "support", "fragment"];
let md = "# Números de balance (generado por tools/analisis/numeros.cjs)\n\nFórmulas leídas de js/config.js:251-262 y js/engine.js:191-210, 337-372, 804-823.\n\n";

/* ---------- B1. DPS ---------- */
const dps = (d, r) => N.damage(d) / N.interval(r);
md += "## B1. Arma del jugador por nivel\n\n" + table(["Nivel", "Daño/disparo (Potencia)", "Disparos/s (Cadencia)", "Precio Potencia", "Precio Cadencia", "Precio Blindaje", "Precio Amplificador", "Daño pulso (A=n, P=0)", "Recarga pulso"],
  Array.from({ length: 13 }, (_, l) => [l, f1(N.damage(l)), f2(1 / N.interval(l)), N.price("damage", { levels: { damage: l } }), N.price("rate", { levels: { rate: l } }), N.price("armor", { levels: { armor: l } }), N.price("pulse", { levels: { pulse: l } }), f0(N.pulseDamage({ levels: { pulse: l, damage: 0 } })), f1(N.pulseCooldown(l)) + " s"])) + "\n\n";
const cols = [0, 2, 4, 6, 8, 10, 12];
md += "### DPS teórico (100 % de aciertos) por Potencia (filas) y Cadencia (columnas)\n\n" + table(["P \\ C", ...cols], Array.from({ length: 11 }, (_, d) => [d, ...cols.map((r) => f0(dps(d, r)))])) + "\n\n";
const capRate = Array.from({ length: 30 }, (_, l) => l).find((l) => N.interval(l) <= 0.075);
md += `Cadencia llega a su tope (0,075 s) en el nivel ${capRate} (js/config.js:252, engine.js:303). Potencia y Blindaje solo tienen el tope genérico de nivel 120 (engine.js:302).\n\n`;

/* ---------- B2. Enemigos ---------- */
const diff = (mode, chapter, stage, playlist = "campaign", wave = 0) => {
  const e = new N.Engine(() => {}, () => 0.5); e.reset(mode); Object.assign(e.s, { playlist, chapter, stage, wave });
  return e.difficulty();
};
md += "## B2. Enemigos en campaña\n\n### Base por capítulo y fase (antes del multiplicador de tipo)\n\n";
md += table(["Cap.", "Fase", ...MODOS.map((m) => "Vida " + NM[m]), ...MODOS.map((m) => "Vel. " + NM[m]), "Daño contacto (N)", "Intervalo aparición (N)"],
  [1, 2, 3, 4, 5].flatMap((ch) => [1, 2, 3].map((st) => [ch, st, ...MODOS.map((m) => f1(diff(m, ch, st).hp)), ...MODOS.map((m) => f1(diff(m, ch, st).speed)), f1(diff("normal", ch, st).damage), f2(diff("normal", ch, st).interval) + " s"]))) + "\n\n";
md += "### Multiplicadores por tipo (js/config.js:43-140) y valores en Normal, capítulo 1 fase 1 → capítulo 5 fase 3\n\n";
const reach = (speed, radius) => (N.WORLD.spawnRadius - 34 - radius) / speed;
md += table(["Tipo", "×Vida", "×Vel.", "×Daño", "Radio", "Vida C1F1 → C5F3", "Vel. C1 → C5 (u/s)", "Segundos hasta el núcleo C1 → C5", "Recompensa C1 → C5"],
  TYPES.map((t) => { const T = N.ENEMIES[t], a = diff("normal", 1, 1), b = diff("normal", 5, 3);
    return [t, T.hp, T.speed, T.damage, T.radius, f0(a.hp * T.hp) + " → " + f0(b.hp * T.hp), f1(a.speed * T.speed) + " → " + f1(b.speed * T.speed),
      f1(reach(a.speed * T.speed, T.radius)) + " → " + f1(reach(b.speed * T.speed, T.radius)), Math.round((5 + 1 * 0.6) * T.reward) + " → " + Math.round((5 + 15 * 0.6) * T.reward)]; })) + "\n\n";
md += "Jefes de campaña: Centinela C4 = vida base × 16 (" + MODOS.map((m) => NM[m] + " " + f0(diff(m, 4, 3).hp * 16)).join(", ") + "); Controlador C5 = × 34 (" + MODOS.map((m) => NM[m] + " " + f0(diff(m, 5, 3).hp * 34)).join(", ") + ") (engine.js:366-369).\n\n";
const h11 = diff("normal", 1, 1).hp, h53 = diff("normal", 5, 3).hp, v1 = diff("normal", 1, 1).speed, v5 = diff("normal", 5, 3).speed;
md += `Crecimiento total de la campaña en Normal: vida base ×${f2(h53 / h11)}, velocidad ×${f2(v5 / v1)}, daño ×${f2(diff("normal", 5, 3).damage / diff("normal", 1, 1).damage)}. Diferencia Relax→Intenso en vida: ×${f2(1.2 / 0.8)}; en velocidad: ×${f2(1.16 / 0.82)}.\n\n`;

md += "### Supervivencia por oleada (Normal)\n\n" + table(["Oleada", "Vida base", "Vel. base", "Daño base", "Intervalo", "Lote", "Presupuesto", "Jefe (vida)"],
  [1, 3, 5, 8, 10, 15, 20, 25, 30, 35, 40].map((w) => { const d = diff("normal", 1, 0, "survival", w);
    return [w, f0(d.hp), f1(d.speed), f1(d.damage), f2(d.interval), w < 4 ? 1 : w < 12 ? 2 : w < 24 ? 3 : 4, f1(6 + w * 2.5), w % 5 === 0 ? f0(d.hp * 30) : "—"]; })) + "\n\n";

/* ---------- B3. Tiempo para eliminar ---------- */
let sim = null;
try { sim = JSON.parse(fs.readFileSync(path.join(OUT, "simulacion.json"), "utf8")); } catch {}
const typical = {};
if (sim) for (const l of sim.tallerTipico) { const k = l.capitulo + "-" + (l.fase + 1); typical[k] ||= l.niveles; }
const levelsAt = (ch, st) => {
  if (ch === 1 && st === 1) return { damage: 0, rate: 0 };
  if (st === 1) return typical[(ch - 1) + "-4"] || typical[(ch - 1) + "-3"] || { damage: 0, rate: 0 };
  return typical[ch + "-" + st] || { damage: 0, rate: 0 };
};
md += "## B3. Tiempo para eliminar (TTK) con los niveles del jugador típico\n\nNiveles tomados del taller típico de la simulación (perfil medio, Normal). TTK = (disparos − 1) × intervalo, con 100 % y con 60 % de aciertos. «Margen» = segundos que tarda el tipo en llegar al núcleo ÷ TTK al 60 %.\n\n";
const rows = [];
for (const [ch, st] of [[1, 1], [1, 3], [2, 2], [3, 2], [4, 2], [5, 2], [5, 3]]) {
  const lv = levelsAt(ch, st), d = diff("normal", ch, st), dmg = N.damage(lv.damage), iv = N.interval(lv.rate);
  for (const t of ["scout", "fast", "tank", "shooter", "support"]) {
    const T = N.ENEMIES[t], hp = d.hp * T.hp, shots = Math.ceil(hp / dmg - 1e-9), ttk = (shots - 1) * iv, ttk60 = (shots / 0.6 - 1) * iv;
    rows.push([`C${ch}F${st}`, `${lv.damage}/${lv.rate}`, t, f0(hp), f1(dmg), shots, f2(ttk) + " s", f2(ttk60) + " s", f0(reach(d.speed * T.speed, T.radius) / Math.max(ttk60, iv))]);
  }
}
md += table(["Momento", "P/C", "Tipo", "Vida", "Daño/disparo", "Disparos", "TTK 100 %", "TTK 60 %", "Margen"], rows) + "\n\n";
md += "### Puntos de corte: disparos necesarios para un Explorador según Potencia (Normal)\n\n" + table(["Momento", ...Array.from({ length: 11 }, (_, l) => "P" + l)],
  [[1, 1], [2, 2], [3, 2], [4, 2], [5, 3]].map(([ch, st]) => [`C${ch}F${st} (vida ${f0(diff("normal", ch, st).hp)})`, ...Array.from({ length: 11 }, (_, l) => Math.ceil(diff("normal", ch, st).hp / N.damage(l) - 1e-9))])) + "\n\n";
md += "### El pulso contra cada tipo (Normal, sin niveles de Amplificador ni Potencia: 40 de daño)\n\n" + table(["Momento", ...["scout", "fast", "tank", "shooter", "splitter", "support"].map((t) => t)],
  [[1, 1], [2, 2], [3, 2], [5, 3]].map(([ch, st]) => [`C${ch}F${st}`, ...["scout", "fast", "tank", "shooter", "splitter", "support"].map((t) => { const hp = diff("normal", ch, st).hp * N.ENEMIES[t].hp; return hp <= 40 ? "muere" : f0((40 / hp) * 100) + " %"; })])) + "\n\n";

/* ---------- B4. Créditos ---------- */
md += "## B4. Créditos ganados frente a precios (campaña, Normal)\n\nIngreso escrito = recompensa de la composición (engine.js:351) + bonificación de fase 22 + 5·oleada + 12 si no se recibe daño (engine.js:808). No incluye refuerzos ni fragmentos.\n\n";
let acc = 0;
const inc = [];
for (const c of N.CHAPTERS) c.stages.forEach((q, i) => {
  const wave = (c.id - 1) * 3 + i + 1;
  let kills = 0;
  for (const t of q) { kills += Math.round((5 + wave * 0.6) * N.ENEMIES[t].reward); if (t === "splitter") kills += 2 * Math.round((5 + wave * 0.6) * N.ENEMIES.fragment.reward); }
  const bonus = 22 + wave * 5, total = kills + bonus + 12; acc += total;
  inc.push([c.id, i + 1, q.length, kills, bonus + " (+12)", total, acc]);
});
md += table(["Cap.", "Fase", "Enemigos", "Por bajas", "Bonificación", "Total fase", "Acumulado"], inc) + "\n\n";
const costTo = (id, n) => Array.from({ length: n }, (_, l) => N.price(id, { levels: { [id]: l } })).reduce((a, b) => a + b, 0);
md += "Coste acumulado de llevar una mejora al nivel n: " + ["damage", "rate", "armor", "pulse"].map((id) => `${id}: n5=${costTo(id, 5)}, n8=${costTo(id, 8)}, n10=${costTo(id, 10)}`).join(" · ") + ".\n\n";
if (sim) {
  const tot = sim.tallerTipico.reduce((a, l) => a + l.gastado, 0);
  md += `En la simulación típica el jugador gasta ${tot} ¢ en ${sim.tallerTipico.length} talleres y llega al capítulo 5 con P/C/B/A = ${Object.values(sim.tallerTipico.at(-1).niveles).slice(0, 4).join("/")}. Nunca compra Amplificador.\n\n`;
}

/* ---------- B5. Valor por crédito ---------- */
md += "## B5. Valor por crédito de cada mejora\n\nDPS% = aumento relativo del DPS por cada 100 ¢. Blindaje: puntos de vida máximos por 100 ¢ y aumento relativo de la vida máxima. Amplificador: aumento relativo del daño del pulso por 100 ¢.\n\n";
md += table(["Nivel actual", "Potencia: +DPS % /100 ¢", "Cadencia: +DPS % /100 ¢", "Blindaje: +PV /100 ¢", "Blindaje: +vida % /100 ¢", "Amplificador: +daño pulso % /100 ¢", "Reparación: PV por 100 ¢ (C3, Blindaje = nivel)"],
  Array.from({ length: 11 }, (_, l) => {
    const pd = N.price("damage", { levels: { damage: l } }), pr = N.price("rate", { levels: { rate: l } }), pa = N.price("armor", { levels: { armor: l } }), pp = N.price("pulse", { levels: { pulse: l } });
    const rateGain = N.interval(l) / N.interval(l + 1) - 1;
    return [l, f1((27 / pd) * 100), l >= capRate ? "tope" : f1((rateGain * 100 / pr) * 100), f0((45 / pa) * 100), f1((45 / (100 + 45 * l)) * 100 / pa * 100), f1((24 / pp) * 100), f0((0.45 * (100 + 45 * l)) / Math.ceil(24 + 8 * 2) * 100)];
  })) + "\n\n";
md += "Potencia aporta +27 % de DPS por nivel y Cadencia +16 % (js/config.js:251-252). Potencia es más barata en los niveles 0-10 y su precio crece más despacio (×1,31 frente a ×1,36). Además, sube el daño del pulso ×1,08 y el del satélite (config.js:254, engine.js:632). Potencia domina a Cadencia en todos los niveles; Cadencia solo compensa cuando Potencia ya supera los cortes de un disparo.\n";
write("numeros.md", md);
console.log(md);
