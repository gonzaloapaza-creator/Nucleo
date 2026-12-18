/* Mapa de módulos, dependencias, eventos, condiciones por capítulo, parches de prototipo,
   propiedades sin lectura y solapes de CSS. Análisis estático por expresiones regulares (aproximado).
   Uso: node tools/analisis/arquitectura.cjs → docs/analisis-datos/arquitectura.md */
const fs = require("node:fs"), path = require("node:path");
const { ROOT, table, write } = require("./cargar.cjs");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const lineOf = (text, index) => text.slice(0, index).split("\n").length;
const html = read("index.html");
const order = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
const files = Object.fromEntries(order.map((f) => [f, read(f)]));
let md = "# Arquitectura (generado por tools/analisis/arquitectura.cjs)\n\nAnálisis estático aproximado (expresiones regulares). Comprobar a mano antes de borrar nada.\n\n";

/* Definiciones y usos de window.Nucleo (N.*) */
const defs = {}, uses = {};
for (const [f, t] of Object.entries(files)) {
  for (const m of t.matchAll(/\bN\.([A-Za-z_][\w]*)\s*=(?!=)/g)) (defs[m[1]] ||= []).push(f + ":" + lineOf(t, m.index));
  for (const m of t.matchAll(/\bwindow\.Nucleo\.([A-Za-z_][\w]*)\s*=(?!=)/g)) (defs[m[1]] ||= []).push(f + ":" + lineOf(t, m.index));
}
for (const [f, t] of Object.entries(files)) {
  const set = new Set();
  for (const m of t.matchAll(/\b(?:N|Nucleo)\.([A-Za-z_][\w]*)/g)) if (defs[m[1]] && !defs[m[1]].some((d) => d.startsWith(f + ":"))) set.add(m[1]);
  uses[f] = [...set];
}
const owner = (k) => defs[k][0].split(":")[0];
md += "## Orden de carga (index.html:21-31) y dependencias\n\n" + table(["#", "Archivo", "Líneas", "Define (N.*)", "Depende de"],
  order.map((f, i) => {
    const own = Object.keys(defs).filter((k) => owner(k) === f);
    const dep = [...new Set(uses[f].map(owner))].filter((x) => x !== f);
    return [i + 1, f, files[f].split("\n").length, own.join(", ") || "—", dep.join(", ") || "—"];
  })) + "\n\n";

/* Eventos del motor */
const engine = files["js/engine.js"];
const emitted = {};
for (const m of engine.matchAll(/emit\(\s*(?:([a-zA-Z]+)\s*\?\s*)?"([a-zA-Z]+)"(?:\s*:\s*"([a-zA-Z]+)")?/g)) for (const k of [m[2], m[3]].filter(Boolean)) (emitted[k] ||= []).push(lineOf(engine, m.index));
const consumers = {
  "app.js": files["js/app.js"], "renderer.js": files["js/renderer.js"], "lith-companion.js+campaign.js (diálogo)": files["js/campaign.js"], "lith.js (gesto)": files["js/lith.js"],
};
const consumed = (src, ev) => new RegExp(`(type\\s*===\\s*"${ev}"|"${ev}"\\s*[,\\]]|\\b${ev}\\s*:)`).test(src);
md += "## Eventos emitidos por el motor y quién los consume\n\n" + table(["Evento", "Líneas en engine.js", ...Object.keys(consumers)],
  Object.keys(emitted).sort().map((ev) => [ev, emitted[ev].join(", "), ...Object.values(consumers).map((src) => (consumed(src, ev) ? "sí" : ""))])) + "\n\n";
const orphan = Object.keys(emitted).filter((ev) => !Object.values(consumers).some((src) => consumed(src, ev)));
md += `Eventos sin consumidor detectado: ${orphan.join(", ") || "ninguno"}.\n\n`;

/* Reglas por capítulo */
md += "## Condiciones por número de capítulo\n\n";
const chapterRx = /chapter\s*(===|!==|>=|<=|<|>)\s*\d|\[\s*""\s*,|\[0,0,2,-2,5,0\]/g;
const chapterRows = [];
for (const [f, t] of Object.entries(files)) {
  const lines = t.split("\n"), hits = [];
  lines.forEach((l, i) => { const n = (l.match(/chapter\s*(===|!==|>=|<=|<|>)\s*\d/g) || []).length; if (n) hits.push([i + 1, n]); });
  if (hits.length) chapterRows.push([f, hits.reduce((a, h) => a + h[1], 0), hits.map((h) => h[0]).join(", ")]);
}
md += table(["Archivo", "Comparaciones `chapter <op> N`", "Líneas"], chapterRows) + "\n\n";

/* Parches de prototipo */
const pres = files["js/presentation.js"], rend = files["js/renderer.js"], aud = files["js/audio.js"];
const patches = [...pres.matchAll(/\b(R|A)\.([A-Za-z_]\w*)\s*=\s*function/g)].map((m) => {
  const cls = m[1] === "R" ? "Renderer" : "AudioEngine", base = m[1] === "R" ? rend : aud;
  const exists = new RegExp(`^\\s{4}${m[2]}\\s*\\(`, "m").test(base);
  return [cls + ".prototype." + m[2], "presentation.js:" + lineOf(pres, m.index), exists ? "reemplaza un método existente" : "añade un método nuevo"];
});
md += "## Parches sobre prototipos en js/presentation.js\n\n" + table(["Método", "Dónde", "Efecto"], patches) + "\n\n";
const replacedAudio = patches.filter((p) => p[0].startsWith("AudioEngine") && p[2].startsWith("reemplaza")).map((p) => p[0].split(".").pop());
md += `Métodos de audio.js cuyo cuerpo original deja de ejecutarse porque presentation.js los sustituye sin llamar al original: ${replacedAudio.filter((m) => !new RegExp(`\\b${m}\\.call\\(`).test(pres)).join(", ")}.\n\n`;

/* Propiedades asignadas y nunca leídas */
const all = Object.values(files).join("\n");
const unread = [];
for (const [f, t] of Object.entries(files)) {
  const props = new Set([...t.matchAll(/this\.([A-Za-z_]\w*)\s*=(?!=)/g)].map((m) => m[1]));
  for (const p of props) {
    const reads = (all.match(new RegExp(`\\.${p}\\b(?!\\s*=(?!=))`, "g")) || []).length;
    const writes = (all.match(new RegExp(`\\.${p}\\s*=(?!=)`, "g")) || []).length;
    if (reads === 0) unread.push([f, p, writes]);
  }
}
md += "## Propiedades asignadas que nunca se leen (candidatas a código muerto)\n\n" + table(["Archivo", "Propiedad", "Escrituras"], unread) + "\n\n";

/* CSS */
const sheets = ["css/styles.css", "css/campaign.css", "css/visual.css"];
const selectorMap = {};
const cssRows = sheets.map((s) => {
  const t = read(s).replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...t.matchAll(/([^{}@;]+)\{[^{}]*\}/g)];
  for (const r of rules) for (const sel of r[1].split(",").map((x) => x.trim()).filter(Boolean)) (selectorMap[sel] ||= new Set()).add(s);
  return [s, t.split("\n").length, rules.length, (t.match(/!important/g) || []).length, (t.match(/@media/g) || []).length];
});
const shared = Object.entries(selectorMap).filter(([, v]) => v.size > 1);
md += "## Hojas de estilo\n\n" + table(["Hoja", "Líneas", "Reglas", "!important", "@media"], cssRows) + "\n\n";
md += `Selectores definidos en más de una hoja: ${shared.length} de ${Object.keys(selectorMap).length}. Ejemplos: ${shared.slice(0, 25).map(([k, v]) => "`" + k + "` (" + [...v].map((x) => x.split("/")[1]).join(" + ") + ")").join(", ")}.\n\n`;
const joy = [];
for (const s of sheets) read(s).split("\n").forEach((l, i) => { if (/\.touch-manual \.joystick\s*\{|\.joystick\s*\{/.test(l)) joy.push(s + ":" + (i + 1) + " → " + l.trim().slice(0, 90)); });
md += "Reglas de tamaño o posición del joystick repartidas entre hojas:\n\n" + joy.map((x) => "- " + x).join("\n") + "\n";
write("arquitectura.md", md);
console.log(md);
