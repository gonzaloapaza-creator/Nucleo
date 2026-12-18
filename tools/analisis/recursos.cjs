/* Inventario de recursos: tamaño, dimensiones, referencias, metadatos de procedencia (C2PA) y
   qué se distribuye realmente (lista del Service Worker). Uso: node tools/analisis/recursos.cjs */
const fs = require("node:fs"), path = require("node:path");
const { ROOT, table, write } = require("./cargar.cjs");
const IGNORE = new Set(["node_modules", "respaldos", "test-results", ".git"]);
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE.has(e.name)) continue;
    const p = path.join(dir, e.name);
    e.isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const sources = ["index.html", "sw.js", "manifest.webmanifest", ...fs.readdirSync(path.join(ROOT, "js")).map((f) => "js/" + f), ...fs.readdirSync(path.join(ROOT, "css")).map((f) => "css/" + f), "tools/build-lith-portraits.cjs"]
  .map((f) => [f, fs.readFileSync(path.join(ROOT, f), "utf8")]);
function dims(buf, file) {
  if (file.endsWith(".png")) return buf.readUInt32BE(16) + "×" + buf.readUInt32BE(20);
  if (file.endsWith(".webp")) {
    const tag = buf.toString("latin1", 12, 16);
    if (tag === "VP8 ") return (buf.readUInt16LE(26) & 0x3fff) + "×" + (buf.readUInt16LE(28) & 0x3fff);
    if (tag === "VP8L") { const b = buf.readUInt32LE(21); return ((b & 0x3fff) + 1) + "×" + (((b >> 14) & 0x3fff) + 1); }
    if (tag === "VP8X") return (1 + buf.readUIntLE(24, 3)) + "×" + (1 + buf.readUIntLE(27, 3));
  }
  return "";
}
function provenance(buf, file) {
  const s = buf.toString("latin1", 0, Math.min(buf.length, 200000));
  if (!/c2pa/.test(s)) return file.match(/\.(png|webp|jpg)$/) ? "sin metadatos C2PA" : "";
  // El manifiesto va en CBOR: se buscan cadenas literales en lugar de decodificarlo.
  const found = ["ChatGPT", "gpt-image", "trainedAlgorithmicMedia", "OpenAI Media Service API", "OpenAI OpCo", "c2pa.watermarked"].filter((k) => s.includes(k));
  const when = /c2pa\.created.{0,8}when.{0,3}(\d{4}-\d\d-\d\d)/.exec(s);
  return `C2PA: ${found.join(", ")}${when ? " · creado " + when[1] : ""}`;
}
const swList = (fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").match(/"[^"]+\.(?:html|css|js|webmanifest|svg|png|webp)"/g) || []).map((s) => s.slice(1, -1));
const assets = walk(path.join(ROOT, "assets")).map((p) => {
  const f = rel(p), buf = fs.readFileSync(p), base = path.basename(f);
  const refs = sources.filter(([, t]) => t.includes(base) || (base.startsWith("lith-") && t.includes("lith-\" + k + \".webp")) || (base.startsWith("lith-") && t.includes(`"${base.replace("lith-", "").replace(".webp", "")}"`) && t.includes("LITH_PORTRAITS"))).map(([n]) => n);
  return { file: f, bytes: buf.length, dims: dims(buf, f), refs, inSW: swList.some((x) => f.endsWith(x)) || (base.startsWith("lith-") && fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").includes("assets/LITH/web/lith-")), provenance: provenance(buf, f) };
});
const kb = (b) => (b / 1024).toFixed(1).replace(".", ",") + " KB";
let md = "# Recursos (generado por tools/analisis/recursos.cjs)\n\nSe ignoran node_modules/, respaldos/ y test-results/. «Distribuido» = en la lista de caché de sw.js o cargado por el juego.\n\n";
md += table(["Archivo", "Tamaño", "Dimensiones", "Referenciado en", "Distribuido", "Procedencia (metadatos)"],
  assets.map((a) => [a.file, kb(a.bytes), a.dims, a.refs.join(", ") || "—", a.inSW ? "sí" : "no", a.provenance])) + "\n\n";
const sum = (arr) => arr.reduce((x, a) => x + a.bytes, 0);
const shipped = assets.filter((a) => a.inSW), unused = assets.filter((a) => !a.inSW);
md += `Total assets/: ${kb(sum(assets))}. Distribuido: ${kb(sum(shipped))}. No distribuido (solo fuente de tools/build-lith-portraits.cjs): ${kb(sum(unused))} en ${unused.length} archivos.\n\n`;
const code = sources.filter(([f]) => /^(index\.html|sw\.js|manifest\.webmanifest|js\/|css\/)/.test(f)).reduce((x, [, t]) => x + Buffer.byteLength(t), 0);
md += `Código distribuido (HTML, CSS, JS, manifiesto, SW) sin comprimir: ${kb(code)}. Carga total de la primera visita ≈ ${kb(code + sum(shipped))}.\n\n`;
const dirs = ["test-results", "respaldos", "node_modules"].map((d) => { let b = 0, n = 0; const w = (x) => { for (const e of fs.readdirSync(x, { withFileTypes: true })) { const p = path.join(x, e.name); if (e.isDirectory()) w(p); else { b += fs.statSync(p).size; n++; } } }; try { w(path.join(ROOT, d)); } catch {} return [d, kb(b).replace(" KB", "") + " KB (" + (b / 1048576).toFixed(1).replace(".", ",") + " MB)", n]; });
md += "Carpetas fuera del juego:\n\n" + table(["Carpeta", "Tamaño", "Archivos"], dirs) + "\n";
write("recursos.md", md);
console.log(md);
