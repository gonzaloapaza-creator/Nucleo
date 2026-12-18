/* Requiere Playwright solo para pruebas, nunca para jugar. */
const fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http"),
  assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { browserPath } = require("./browser-path.cjs");
const root = path.resolve(__dirname, ".."),
  out = path.resolve(process.env.NUCLEO_TEST_OUTPUT || "test-results");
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
      file = path.join(
        root,
        url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname),
      );
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    try {
      res.writeHead(200, {
        "Content-Type": mime[path.extname(file)] || "text/plain",
        "Cache-Control": "no-cache",
      });
      res.end(fs.readFileSync(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const executablePath = browserPath();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath
      ? {
          executablePath,
          args: [
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
          ],
        }
      : {}),
  });
  let count = 0;
  const errors = [];
  const log = (name) => {
    count++;
    console.log("✓ " + name);
  };
  try {
    const context = await browser.newContext({
        viewport: { width: 1366, height: 768 },
      }),
      page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base);
    await page.locator("#selectSurvival").waitFor({ state: "visible" });
    await page.screenshot({ path: path.join(out, "desktop-menu.png") });
    assert.equal(
      await page.locator("body").getAttribute("data-screen"),
      "menu",
    );
    log("Inicio sin errores de JavaScript");
    await page.locator("#selectSurvival").click();
    await page.locator("#start").click();
    assert(await page.locator("#tutorialDialog").isVisible());
    await page.locator("#tutorialDone").click();
    assert.equal(
      await page.locator("body").getAttribute("data-screen"),
      "combat",
    );
    log("Tutorial inicial omisible y marcado como visto");
    await page.evaluate(() => {
      Nucleo.app.engine.setAssisted(true);
      for (let i = 0; i < 8 * 120; i++) Nucleo.app.engine.update(1 / 120);
    });
    await page.screenshot({ path: path.join(out, "desktop-combat.png") });
    await page.locator("#pause").click();
    assert.equal(
      await page.locator("body").getAttribute("data-screen"),
      "paused",
    );
    const frozen = await page.evaluate(() => Nucleo.app.engine.s.elapsed);
    await page.waitForTimeout(180);
    assert.equal(
      await page.evaluate(() => Nucleo.app.engine.s.elapsed),
      frozen,
    );
    await page.locator("#pauseSettings").click();
    await page.locator("#sound").uncheck();
    await page.locator("#settingsDialog [data-close]").last().click();
    assert.equal(
      await page.locator("body").getAttribute("data-screen"),
      "paused",
    );
    await page.locator("#resume").click();
    log("Pausa y ajustes sin reanudación accidental");
    await page.evaluate(() => {
      for (let i = 0; i < 50 * 120; i++) Nucleo.app.engine.update(1 / 120);
    });
    assert.equal(
      await page.locator("body").getAttribute("data-screen"),
      "shop",
    );
    assert(await page.locator("#saveStatus").textContent());
    await page.screenshot({ path: path.join(out, "desktop-shop.png") });
    await page.locator("#buy-damage").click();
    assert.equal(
      await page.evaluate(() => Nucleo.app.engine.s.levels.damage),
      1,
    );
    const coins = await page.evaluate(() => Nucleo.app.engine.s.coins);
    await page.reload();
    await page.locator("#selectSurvival").click();
    await page.locator("#continue").click();
    assert.equal(await page.evaluate(() => Nucleo.app.engine.s.coins), coins);
    assert.equal(
      await page.evaluate(() => Nucleo.app.engine.s.levels.damage),
      1,
    );
    log("Taller, compra y recuperación tras recargar");
    await page.locator("#next").click();
    await page.evaluate(() => Nucleo.app.engine.setAssisted(false));
    const canvas = await page.locator("#game").boundingBox();
    await page.mouse.move(canvas.width * 0.7, canvas.height * 0.5);
    await page.mouse.down();
    assert.equal(await page.evaluate(() => Nucleo.app.engine.input.down), true);
    await page.mouse.up();
    assert.equal(
      await page.evaluate(() => Nucleo.app.engine.input.down),
      false,
    );
    await page.locator("#auto").click();
    log("Apuntado manual con ratón");
    // Se acelera únicamente el motor para inspeccionar la siguiente fase sin esperas artificiales.
    await page.evaluate(() => {
      const e = Nucleo.app.engine;
      e.s.wave = 5;
      e.queue = [];
      e.spawns = [];
      e.projectiles = [];
      e.enemies = [e.makeEnemy("boss", 600, 330)];
      e.enemies[0].hp = 0;
      e.update(1 / 120);
    });
    assert.equal(await page.locator("#relicChoice").isVisible(), true);
    assert.equal(await page.locator("#next").isDisabled(), true);
    await page.locator("#relicOptions button").first().click();
    assert.equal(await page.locator("#next").isEnabled(), true);
    log("Elección única de módulo tras jefe");
    await page.locator("#next").click();
    await page.evaluate(() => {
      const e = Nucleo.app.engine;
      e.s.relics.shield = 0;
      e.receive(1e6, "boss");
    });
    assert.equal(
      await page.locator("body").getAttribute("data-screen"),
      "over",
    );
    await page.screenshot({ path: path.join(out, "desktop-results.png") });
    await page.locator("#resultMenu").click();
    assert.equal(await page.locator("#continue").isVisible(), false);
    await page.locator("#historyButton").click();
    assert.equal(await page.locator(".history-row").count(), 1);
    await page.locator("#historyDialog [data-close]").click();
    log("Resultados, historial y borrado del checkpoint al perder");
    await page.locator("#fullscreen").click();
    await page.waitForFunction(
      () =>
        !!document.fullscreenElement ||
        document
          .getElementById("toast")
          .textContent.includes("No se pudo activar pantalla completa") ||
        document
          .getElementById("toast")
          .textContent.includes("no permite pantalla completa"),
    );
    if (await page.evaluate(() => !!document.fullscreenElement)) {
      await page.locator("#fullscreen").click();
      await page.waitForFunction(() => !document.fullscreenElement);
      log("Entrada y salida de pantalla completa");
    } else
      log("Alternativa segura cuando pantalla completa no está disponible");
    await context.close();
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [360, 640],
      [640, 360],
      [768, 1024],
      [320, 568],
    ]) {
      const c = await browser.newContext({
        viewport: { width, height },
        hasTouch: true,
        isMobile: width < 900,
      });
      const p = await c.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(base);
      await p.evaluate(() => (Nucleo.app.prefs.tutorialSeen = true));
      await p.locator("#selectSurvival").click();
    await p.locator("#start").click();
      await p.evaluate(() => {
        for (let i = 0; i < 4 * 120; i++) Nucleo.app.engine.update(1 / 120);
      });
      const bounds = await p.evaluate(() => {
        const r = Nucleo.app.renderer,
          w = Nucleo.WORLD;
        return {
          left: r.ox + (w.cx - 324) * r.scale,
          right: r.ox + (w.cx + 324) * r.scale,
          top: r.oy + (w.cy - 324) * r.scale,
          bottom: r.oy + (w.cy + 324) * r.scale,
          width: innerWidth,
          height: innerHeight,
        };
      });
      assert(
        bounds.left >= 0 &&
          bounds.right <= width &&
          bounds.top >= 0 &&
          bounds.bottom <= height,
        JSON.stringify(bounds),
      );
      const button = await p.locator("#pulse").boundingBox();
      assert(
        button &&
          button.x >= 0 &&
          button.x + button.width <= width + 1 &&
          button.y + button.height <= height + 1,
      );
      await p.screenshot({
        path: path.join(out, `combat-${width}x${height}.png`),
      });
      // Las reglas estándar ya comienzan en manual.
      assert(await p.locator("#joystick").isVisible());
      const joy = await p.locator("#joystick").boundingBox();
      const touch = await c.newCDPSession(p);
      const point = {
        x: joy.x + joy.width * 0.8,
        y: joy.y + joy.height / 2,
        id: 1,
      };
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [point],
      });
      assert(await p.evaluate(() => Nucleo.app.engine.input.down));
      const pulse = await p.locator("#pulse").boundingBox();
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [
          point,
          {
            x: pulse.x + pulse.width / 2,
            y: pulse.y + pulse.height / 2,
            id: 2,
          },
        ],
      });
      assert(await p.evaluate(() => Nucleo.app.engine.s.pulseTimer > 0));
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      assert.equal(await p.evaluate(() => Nucleo.app.engine.input.down), false);
      await p.locator("#pause").click();
      await p.locator("#pauseSettings").click();
      await p.locator("#leftHanded").check();
      await p.locator("#settingsDialog [data-close]").last().click();
      await p.locator("#resume").click();
      await p.screenshot({
        path: path.join(out, `manual-${width}x${height}.png`),
      });
      await p.evaluate(() => {
        const e = Nucleo.app.engine;
        e.queue = [];
        e.spawns = [];
        e.enemies = [];
        e.projectiles = [];
        e.update(1 / 120);
      });
      await p.locator("#next").scrollIntoViewIfNeeded();
      assert(await p.locator("#next").isVisible());
      await p.screenshot({
        path: path.join(out, `shop-${width}x${height}.png`),
      });
      log(`Controles, campo completo y taller a ${width} × ${height}`);
      await c.close();
    }
    const c = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const p = await c.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base);
    await p.evaluate(() => (Nucleo.app.prefs.tutorialSeen = true));
    await p.locator("#selectSurvival").click();
    await p.locator("#start").click();
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForFunction(() => document.body.dataset.screen === "paused");
    log("Girar durante combate pausa de forma segura");
    await c.close();
    const offline = await browser.newContext();
    const op = await offline.newPage();
    op.on("pageerror", (e) => errors.push(e.message));
    await op.goto(base + "/?offline=1");
    await op.evaluate(() => navigator.serviceWorker.ready);
    await op.waitForFunction(() => !!navigator.serviceWorker.controller);
    await offline.setOffline(true);
    await op.reload();
    await op.evaluate(() => (Nucleo.app.prefs.tutorialSeen = true));
    await op.locator("#selectSurvival").click();
    await op.locator("#start").click();
    assert.equal(
      await op.locator("body").getAttribute("data-screen"),
      "combat",
    );
    log("Recarga offline con Service Worker y archivos en caché");
    await offline.close();
    assert.deepEqual(errors, []);
    log("Sin excepciones de ejecución en todas las pantallas probadas");
    console.log(
      `\n${count} grupos de pruebas de navegador completados. Capturas en ${out}`,
    );
  } finally {
    await browser.close();
    await new Promise((r) => server.close(r));
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
