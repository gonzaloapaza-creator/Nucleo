/* Capturas reales con Playwright en 1366×768 y 390×844 (táctil) y mediciones de interfaz.
   Uso: node tools/analisis/capturas.cjs
   Navegador: NUCLEO_BROWSER_PATH, o Edge/Chrome instalados (channel). Perfil temporal: no toca guardados reales.
   Escribe docs/analisis-capturas/*.png y docs/analisis-datos/capturas.json. */
const fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const { chromium } = require("playwright");
const { ROOT, write } = require("./cargar.cjs");
const SHOTS = path.join(ROOT, "docs", "analisis-capturas");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".webmanifest": "application/manifest+json" };

function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://x"), file = path.join(ROOT, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT)) return res.writeHead(403).end();
    fs.readFile(file, (err, buf) => { if (err) return res.writeHead(404).end(); res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" }); res.end(buf); });
  });
  return new Promise((r) => server.listen(0, "127.0.0.1", () => r(server)));
}
async function launch() {
  const args = ["--enable-unsafe-swiftshader"];
  if (process.env.NUCLEO_BROWSER_PATH) return chromium.launch({ headless: true, executablePath: process.env.NUCLEO_BROWSER_PATH, args });
  for (const channel of ["msedge", "chrome"]) { try { return await chromium.launch({ headless: true, channel, args }); } catch {} }
  return chromium.launch({ headless: true, args });
}

/* Avanza la simulación dentro de la página con puntería perfecta al enemigo más cercano.
   Equivale a jugar: usa las mismas llamadas que app.js (engine.update, engine.input, nextWave). */
const ADVANCE = ({ seconds, until, fire = true }) => {
  const e = Nucleo.app.engine, dt = 1 / 120;
  for (let i = 0; i < seconds * 120; i++) {
    if (until === "shop" && e.s.phase === "shop") break;
    const boss = e.enemies.find((x) => x.type === "boss" && x.hp > 0);
    if (until === "boss" && boss && (e.enemies.filter((x) => x.hp > 0).length >= 4 || boss.age > 7)) break;
    if (e.s.phase === "shop" && until !== "shop") { e.nextWave(); continue; }
    if (e.s.phase !== "combat") break;
    if (e.s.hp < e.s.maxHp * 0.5 && e.s.pulseTimer <= 0) e.pulse();
    const alive = e.enemies.filter((x) => x.hp > 0).sort((a, b) => (a.type === "boss") - (b.type === "boss") || Math.hypot(a.x - 450, a.y - 330) - Math.hypot(b.x - 450, b.y - 330));
    const t = alive[0];
    if (t && fire) Object.assign(e.input, { x: t.x, y: t.y, down: true }); else e.input.down = false;
    e.update(dt);
  }
  e.input.down = false;
  return { phase: e.s.phase, chapter: e.s.chapter, stage: e.s.stage, enemies: e.enemies.length };
};

const MEASURE = () => {
  const r = Nucleo.app.renderer, N = Nucleo, vis = (sel) => { const el = document.querySelector(sel); if (!el || !el.getClientRects().length) return null; const st = getComputedStyle(el); if (st.visibility === "hidden" || st.display === "none") return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom), right: Math.round(b.right) }; };
  const els = Object.fromEntries(["#hud", "#missionHud", "#bossHud", "#lithPanel", "#combatControls", "#joystick", "#stick", ".joystick small", ".aim-panel", "#pulse", "#toast", "#waveBanner"].map((s) => [s, vis(s)]));
  const H = innerHeight, W = innerWidth;
  const topBand = Math.max(0, ...["#hud", "#missionHud", "#bossHud"].map((s) => els[s]?.bottom || 0));
  const bottomTop = Math.min(H, ...["#combatControls", "#joystick", "#lithPanel", ".aim-panel", "#pulse"].map((s) => els[s]?.y ?? H));
  const pf = r.playfield, field = { diameter: Math.round(pf.right - pf.left) };
  const sizePx = (t) => { const rad = N.ENEMIES[t].radius; const sz = t === "fragment" ? Math.min(rad + 5, Math.max(rad * 1.3, 4 / r.scale)) : rad + Math.min(4, rad * 0.3); return Math.round(2 * sz * r.scale * 10) / 10; };
  const knob = els["#stick"], label = els[".joystick small"];
  const overlap = knob && label ? Math.max(0, Math.min(knob.bottom, label.bottom) - Math.max(knob.y, label.y)) : null;
  const font = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el).fontFamily : null; };
  return {
    viewport: [W, H], dpr: devicePixelRatio, coarse: matchMedia("(pointer: coarse)").matches, screen: document.body.dataset.screen,
    scale: Math.round(r.scale * 1000) / 1000, playfieldDiameterPx: field.diameter, playfieldShareOfHeight: Math.round((field.diameter / H) * 100),
    spawnCircleDiameterPx: Math.round(2 * N.WORLD.spawnRadius * r.scale), enemyDiameterPx: Object.fromEntries(["scout", "fast", "tank", "shooter", "splitter", "support", "fragment", "boss"].map((t) => [t, sizePx(t)])),
    uiTopBandPx: topBand, uiBottomBandPx: H - bottomTop, uiBandsShareOfHeight: Math.round(((topBand + (H - bottomTop)) / H) * 100),
    joystickLabelOverlapPx: overlap, elements: els,
    texts: { pulse: document.querySelector("#pulseText")?.textContent, hint: document.querySelector("#combatHint")?.textContent, lith: document.querySelector("#lithButtonState")?.textContent, subtitle: document.querySelector("#lithSubtitle")?.textContent, pulseTitle: document.querySelector("#pulse")?.title },
    fonts: { bahnschriftAvailable: document.fonts.check("16px Bahnschrift"), heading: font("h1"), body: font("body") },
  };
};

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = await serve(), base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await launch(), report = { browser: browser.version(), runs: [] }, errors = [];
  const viewports = [{ tag: "1366x768", width: 1366, height: 768, mobile: false }, { tag: "390x844", width: 390, height: 844, mobile: true }];
  try {
    for (const v of viewports) {
      const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.mobile ? 2 : 1, isMobile: v.mobile, hasTouch: v.mobile });
      // Perfil temporal: desbloquea capítulos solo para la captura del jefe final; no toca el guardado real.
      await ctx.addInitScript(() => { try { if (!localStorage.getItem("nucleo-v5-progress")) localStorage.setItem("nucleo-v5-progress", JSON.stringify({ completed: [1, 2, 3, 4] })); } catch {} });
      const p = await ctx.newPage();
      p.on("pageerror", (e) => errors.push(`${v.tag}: ${e.message}`));
      const run = { viewport: v.tag, shots: {}, measures: {} };
      const shot = async (name, wait = 500) => { await p.waitForTimeout(wait); const f = `${v.tag}-${name}.png`; await p.screenshot({ path: path.join(SHOTS, f) }); run.shots[name] = "docs/analisis-capturas/" + f; };
      await p.goto(base);
      await p.waitForFunction(() => !!window.Nucleo?.app);
      await shot("1-menu", 900);
      run.measures.menu = await p.evaluate(MEASURE);
      await p.locator("#newCampaign").click();
      await shot("2-historia");
      run.measures.historia = { text: await p.locator("#storyLines").innerText() };
      await p.locator("#storyGo").click();
      // Primeros 7 s sin disparar: lo que ve el jugador al empezar, con los exploradores acercándose.
      run.state1 = await p.evaluate(ADVANCE, { seconds: 7, fire: false });
      await shot("3-combate-c1", 700);
      run.measures.combateC1 = await p.evaluate(MEASURE);
      run.state2 = await p.evaluate(ADVANCE, { seconds: 90, until: "shop" });
      await shot("4-taller", 800);
      run.measures.taller = await p.evaluate(MEASURE);
      // Capítulo 5 (repetición desbloqueada en el perfil temporal): jefe final con escolta.
      await p.goto(base);
      await p.waitForFunction(() => !!window.Nucleo?.app);
      await p.locator("#chaptersButton").click();
      await p.locator("#chapterList button").nth(4).click();
      await p.locator("#storyGo").click();
      run.state3 = await p.evaluate(ADVANCE, { seconds: 240, until: "boss" });
      await shot("5-combate-c5-jefe", 900);
      run.measures.combateC5 = await p.evaluate(MEASURE);
      report.runs.push(run);
      await ctx.close();
      console.log("✓", v.tag, JSON.stringify(run.measures.combateC1.enemyDiameterPx), "HUD", run.measures.combateC1.uiBandsShareOfHeight + "%");
    }
  } finally {
    await browser.close();
    server.close();
  }
  report.errors = errors;
  write("capturas.json", JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report.runs.map((r) => ({ v: r.viewport, s: [r.state1, r.state2, r.state3], m: Object.fromEntries(Object.entries(r.measures).map(([k, m]) => [k, m.viewport ? { scale: m.scale, field: m.playfieldDiameterPx, fieldShare: m.playfieldShareOfHeight, ui: [m.uiTopBandPx, m.uiBottomBandPx, m.uiBandsShareOfHeight], joy: m.joystickLabelOverlapPx, texts: m.texts, fonts: m.fonts } : m])) })), null, 1));
  if (errors.length) console.error("Errores de página:", errors);
})();
