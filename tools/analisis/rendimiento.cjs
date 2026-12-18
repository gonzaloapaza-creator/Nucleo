/* Rendimiento en navegador sin interfaz: FPS y tiempo por fotograma con 30, 60 y 110 enemigos.
   Uso: node tools/analisis/rendimiento.cjs
   Instrumenta en memoria (dentro de la página) renderer.draw, engine.update y los métodos de dibujo;
   no modifica archivos. Escribe docs/analisis-datos/rendimiento.json y rendimiento.md. */
const fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const { chromium } = require("playwright");
const { ROOT, write, table, f1, f2, f0 } = require("./cargar.cjs");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".webmanifest": "application/manifest+json" };
function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://x"), file = path.join(ROOT, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT)) return res.writeHead(403).end();
    fs.readFile(file, (err, buf) => { if (err) return res.writeHead(404).end(); res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" }); res.end(buf); });
  });
  return new Promise((r) => server.listen(0, "127.0.0.1", () => r(server)));
}
async function launch(gpu) {
  const args = gpu ? ["--enable-unsafe-swiftshader"] : ["--disable-gpu"];
  if (process.env.NUCLEO_BROWSER_PATH) return chromium.launch({ headless: true, executablePath: process.env.NUCLEO_BROWSER_PATH, args });
  for (const channel of ["msedge", "chrome"]) { try { return await chromium.launch({ headless: true, channel, args }); } catch {} }
  return chromium.launch({ headless: true, args });
}

const SETUP = ({ count, firing, quality }) => {
  const { engine: e, renderer: r, prefs } = Nucleo.app;
  prefs.quality = quality; r.autoDrop = 0; r.resize();
  e.queue = []; e.spawns = []; e.projectiles = []; e.enemies = [];
  e.s.hp = e.s.maxHp = 1e9;
  const types = ["scout", "fast", "tank", "shooter", "splitter", "support", "scout", "fast"];
  // Pasivo: enemigos inmortales y quietos. Combate: enemigos mortales que se reponen al morir,
  // cadencia máxima, Arco y Perforación al máximo (peor caso de efectos: impactos, explosiones, restos).
  e.s.levels.rate = firing ? 12 : 0; e.s.relics.chain = firing ? 3 : 0; e.s.relics.pierce = firing ? 3 : 0; e.s.levels.damage = firing ? 3 : 0;
  const spawn = (i, rad) => {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.2;
    const en = e.makeEnemy(types[i % types.length], 450 + Math.cos(a) * rad, 330 + Math.sin(a) * rad);
    if (!firing) { en.hp = en.maxHp = 1e9; en.hp = en.maxHp * 0.6; }
    en.speed = firing ? en.speed : 0.5;
    e.enemies.push(en);
  };
  for (let i = 0; i < count; i++) spawn(i, 130 + (i % 5) * 35);
  // Mantiene el número de enemigos y la fase de combate durante la medición.
  e.finishWave = () => {};
  window.__refill = firing ? () => { let i = 0; while (e.enemies.length < count) spawn(i++, 240 + Math.random() * 50); } : null;
  window.__aim = 0;
  window.__firing = firing;
  return e.enemies.length;
};
const MEASURE = ({ seconds, profile }) => new Promise((resolve) => {
  const { engine: e, renderer: r } = Nucleo.app, now = () => performance.now();
  const acc = { draw: [], update: 0, frames: [], methods: {} };
  const origDraw = r.draw, origUpdate = e.update;
  let upd = 0;
  e.update = function (dt) { const t = now(); origUpdate.call(this, dt); upd += now() - t; };
  r.draw = function (...a) {
    if (window.__firing) { window.__aim += 0.05; Object.assign(e.input, { x: 450 + Math.cos(window.__aim) * 250, y: 330 + Math.sin(window.__aim) * 250, down: true }); window.__refill?.(); e.s.hp = e.s.maxHp; }
    const t = now(); origDraw.apply(this, a); acc.draw.push(now() - t); acc.frames.push(upd); upd = 0;
  };
  const wrapped = [];
  if (profile) for (const m of ["buildBackground", "stage", "telegraph", "shadow", "enemy", "bolt", "core", "ray", "effects", "reticle", "overlay", "hull", "plate", "glow"]) {
    const orig = r[m]; if (typeof orig !== "function") continue;
    acc.methods[m] = { ms: 0, calls: 0 };
    r[m] = function (...a) { const t = now(); try { return orig.apply(this, a); } finally { acc.methods[m].ms += now() - t; acc.methods[m].calls++; } };
    wrapped.push([m, orig]);
  }
  const stamps = [];
  const tick = (t) => { stamps.push(t); if (t - stamps[0] < seconds * 1000) requestAnimationFrame(tick); else finish(); };
  const finish = () => {
    r.draw = origDraw; e.update = origUpdate; for (const [m, o] of wrapped) r[m] = o;
    const iv = stamps.slice(1).map((t, i) => t - stamps[i]).sort((a, b) => a - b);
    const d = [...acc.draw].sort((a, b) => a - b), n = acc.draw.length || 1;
    const pct = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(arr.length * p))] || 0;
    resolve({
      fps: (stamps.length - 1) / ((stamps.at(-1) - stamps[0]) / 1000), frameMsAvg: iv.reduce((a, b) => a + b, 0) / (iv.length || 1), frameMsP95: pct(iv, 0.95),
      drawMsAvg: acc.draw.reduce((a, b) => a + b, 0) / n, drawMsP95: pct(d, 0.95), updateMsAvg: acc.frames.reduce((a, b) => a + b, 0) / n,
      methods: Object.fromEntries(Object.entries(acc.methods).map(([k, v]) => [k, { msPerFrame: v.ms / n, callsPerFrame: v.calls / n }])),
      enemies: e.enemies.length, shots: e.s.shots, kills: e.s.kills, particles: r.particles.length + r.sparks.length + r.debris.length + r.smoke.length, rings: r.rings.length, decals: r.decals.length, dpr: r.dpr, quality: r.quality, canvas: [r.canvas.width, r.canvas.height],
    });
  };
  requestAnimationFrame(tick);
});

(async () => {
  const server = await serve(), base = `http://127.0.0.1:${server.address().port}/`;
  const results = { runs: [] };
  for (const gpu of [true, false]) {
    const browser = await launch(gpu);
    results.browser = browser.version();
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.goto(base);
    await p.waitForFunction(() => !!window.Nucleo?.app);
    await p.evaluate(() => { Nucleo.app.prefs.tutorialSeen = true; });
    await p.locator("#selectSurvival").click();
    await p.locator("#start").click();
    await p.waitForTimeout(300);
    const scenarios = gpu
      ? [[30, false, "high"], [60, false, "high"], [110, false, "high"], [30, true, "high"], [60, true, "high"], [110, true, "high"], [110, true, "low"]]
      : [[30, true, "high"], [110, true, "high"], [110, true, "low"]];
    for (const [count, firing, quality] of scenarios) {
      await p.evaluate(SETUP, { count, firing, quality });
      await p.evaluate(MEASURE, { seconds: 1, profile: false }); // calentamiento
      const m = await p.evaluate(MEASURE, { seconds: 4, profile: false });
      const prof = await p.evaluate(MEASURE, { seconds: 3, profile: true });
      results.runs.push({ gpu: gpu ? "SwiftShader (GPU software)" : "sin GPU (--disable-gpu)", count, firing, quality, ...m, methods: prof.methods });
      console.log(gpu ? "gpu" : "cpu", count, firing ? "disparando" : "pasivo", quality, "→", f1(m.fps), "fps · draw", f2(m.drawMsAvg), "ms (p95", f2(m.drawMsP95) + ") · update", f2(m.updateMsAvg), "ms");
    }
    await browser.close();
  }
  server.close();
  write("rendimiento.json", JSON.stringify(results, null, 1));
  let md = `# Rendimiento (generado por tools/analisis/rendimiento.cjs)\n\nNavegador ${results.browser}, sin interfaz, 1366×768, DPR 1. Sin disparar: enemigos inmortales y casi inmóviles. Disparando: enemigos mortales que se reponen al morir, cadencia nivel 12, Arco 3 y Perforación 3. El headless limita requestAnimationFrame a 60 Hz: el FPS no puede superar 60 y la medida útil es el tiempo de draw. «draw» = renderer.draw; «update» = suma de engine.update del fotograma (120 Hz).\n\n`;
  md += table(["Render", "Enemigos", "Disparando", "Calidad", "FPS", "Fotograma medio (ms)", "Fotograma p95 (ms)", "draw medio (ms)", "draw p95 (ms)", "update/fotograma (ms)", "Partículas", "Bajas acumuladas"],
    results.runs.map((r) => [r.gpu, r.count, r.firing ? "sí" : "no", r.quality, f1(r.fps), f2(r.frameMsAvg), f2(r.frameMsP95), f2(r.drawMsAvg), f2(r.drawMsP95), f2(r.updateMsAvg), r.particles, r.kills])) + "\n\n";
  for (const r of results.runs.filter((x) => x.count === 110 && x.firing)) {
    md += `### Perfil por método · ${r.gpu} · 110 enemigos · disparando · calidad ${r.quality} (inclusivo: enemy incluye hull/plate/glow)\n\n` +
      table(["Método", "ms/fotograma", "llamadas/fotograma"], Object.entries(r.methods).sort((a, b) => b[1].msPerFrame - a[1].msPerFrame).map(([k, v]) => [k, f2(v.msPerFrame), f0(v.callsPerFrame)])) + "\n\n";
  }
  write("rendimiento.md", md);
  console.log(md);
})();
