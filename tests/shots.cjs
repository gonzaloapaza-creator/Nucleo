/* Capturas de inspección visual en varias resoluciones. Uso de desarrollo. */
const fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http");
const { chromium } = require("playwright");
const { browserPath } = require("./browser-path.cjs");
const root = path.resolve(__dirname, ".."),
  out = path.resolve(process.env.NUCLEO_TEST_OUTPUT || "test-results/shots");
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".webmanifest": "application/manifest+json",
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost"),
      file = path.join(root, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
    try {
      res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "text/plain" });
      res.end(fs.readFileSync(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({
    headless: true,
    executablePath: browserPath(),
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const errors = [];
  const sizes = (process.env.SIZES || "1366x768,1920x1080,1280x720,1024x768,844x390,390x844")
    .split(",")
    .map((s) => s.split("x").map(Number));
  for (const [width, height] of sizes) {
    const mobile = width < 900;
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile });
    const p = await c.newPage();
    p.on("pageerror", (e) => errors.push(`${width}x${height}: ${e.message}`));
    p.on("console", (m) => m.type() === "error" && errors.push(`${width}x${height} console: ${m.text()}`));
    await p.goto(base);
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(out, `${width}x${height}-menu.png`) });
    await p.evaluate(() => { Nucleo.app.prefs.tutorialSeen = false; });
    await p.locator("#selectSurvival").click();
    await p.locator("#start").click();
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(out, `${width}x${height}-tutorial.png`) });
    await p.locator("#tutorialDone").click();
    await p.evaluate(() => {
      const e = Nucleo.app.engine;
      e.s.wave = 11;
      e.queue = [];
      e.spawns = [];
      e.s.relics.shield = 1;
      e.s.relics.satellite = 1;
      e.s.hp = 55;
      for (const [t, x, y] of [["scout", 650, 300], ["fast", 300, 200], ["tank", 600, 450], ["shooter", 250, 420], ["splitter", 700, 200], ["support", 230, 300], ["boss", 450, 90]])
        e.enemies.push(e.makeEnemy(t, x, y));
      e.enemies[6].hp *= 0.5;
      e.telegraph("fast");
      for (let i = 0; i < 90; i++) e.update(1 / 120);
    });
    await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(out, `${width}x${height}-combat.png`) });
    await p.locator("#pause").click();
    await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(out, `${width}x${height}-pause.png`) });
    await p.locator("#resume").click();
    await p.evaluate(() => {
      const e = Nucleo.app.engine;
      e.enemies = [];
      e.projectiles = [];
      e.s.coins = 120;
      e.update(1 / 120);
    });
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(out, `${width}x${height}-shop.png`), fullPage: false });
    await p.evaluate(() => Nucleo.app.engine.nextWave());
    await p.evaluate(() => {
      const e = Nucleo.app.engine;
      e.s.relics.shield = 0;
      e.receive(1e6, "boss");
    });
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, `${width}x${height}-over.png`) });
    await p.locator("#resultMenu").click();
    await p.locator("#settings").click();
    await p.waitForTimeout(450);
    await p.screenshot({ path: path.join(out, `${width}x${height}-settings.png`) });
    await p.locator("#settingsDialog [data-close]").last().click();
    await p.locator("#help").click();
    await p.waitForTimeout(450);
    await p.screenshot({ path: path.join(out, `${width}x${height}-help.png`) });
    await c.close();
    console.log(`✓ ${width}x${height}`);
  }
  await browser.close();
  await new Promise((r) => server.close(r));
  if (errors.length) {
    console.error("Errores:\n" + errors.join("\n"));
    process.exitCode = 1;
  } else console.log("Sin errores de consola. Capturas en " + out);
})();
