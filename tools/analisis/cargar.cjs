/* Carga config.js, campaign.js, storage.js y engine.js en un contexto aislado de Node,
   igual que tests/campaign.test.cjs. No modifica ningún archivo del juego. */
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const ROOT = path.resolve(__dirname, "..", "..");
const OUT = path.join(ROOT, "docs", "analisis-datos");

function load() {
  const memory = new Map(), document = { hidden: false };
  const context = {
    window: {}, document, console, Math, JSON, Date,
    localStorage: { getItem: (k) => memory.get(k) || null, setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) },
  };
  vm.createContext(context);
  for (const f of ["config", "campaign", "storage", "engine"])
    vm.runInContext(fs.readFileSync(path.join(ROOT, "js", f + ".js"), "utf8"), context, { filename: f + ".js" });
  return { N: context.window.Nucleo, memory, document };
}

// Generador congruencial determinista (mismo que usan las pruebas del proyecto).
function rng(seed = 19) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

// Tabla Markdown a partir de cabecera y filas.
function table(head, rows) {
  const line = (r) => "| " + r.map((x) => String(x)).join(" | ") + " |";
  return [line(head), line(head.map(() => "---")), ...rows.map(line)].join("\n");
}
const f1 = (x) => (Math.round(x * 10) / 10).toString().replace(".", ",");
const f2 = (x) => (Math.round(x * 100) / 100).toString().replace(".", ",");
const f0 = (x) => Math.round(x).toString();

function write(name, text) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), text);
  return path.join(OUT, name);
}

module.exports = { load, rng, table, f0, f1, f2, write, ROOT, OUT };
