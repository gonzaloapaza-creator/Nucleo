/* node tests/engine.test.cjs — sin dependencias ni navegador. */
const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const root = path.resolve(__dirname, "..");
const memory = new Map();
const context = {
  window: {},
  console,
  localStorage: {
    getItem: (k) => memory.get(k) || null,
    setItem: (k, v) => memory.set(k, v),
    removeItem: (k) => memory.delete(k),
  },
};
vm.createContext(context);
for (const f of ["config", "campaign", "storage", "engine"])
  vm.runInContext(
    fs.readFileSync(path.join(root, "js", f + ".js"), "utf8"),
    context,
  );
const N = context.window.Nucleo;
let tests = 0;
function test(name, fn) {
  fn();
  tests++;
  console.log("✓ " + name);
}
function rng(seed = 123) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function make() {
  const e = new N.Engine(() => {}, rng());
  // Esta batería conserva los supuestos de tiro automático de las mecánicas v4.
  // El control estándar manual y la carga temporal se comprueban en campaign.test.cjs.
  e.reset("normal", true);
  return e;
}
function steps(e, seconds) {
  for (let i = 0; i < seconds * 120; i++) e.update(1 / 120);
}
function solitary(type, x = 650, y = 330) {
  const e = make();
  e.start();
  e.queue = [];
  e.spawns = [];
  e.setAssisted(false);
  e.enemies = [e.makeEnemy(type, x, y)];
  return e;
}
test("Inicio, primera oleada y transición al taller", () => {
  const e = make();
  assert(e.start());
  steps(e, 50);
  assert.equal(e.s.phase, "shop");
  assert.equal(e.s.wave, 1);
  assert.equal(e.s.hp, 100);
  assert(e.s.coins >= 34);
  assert(e.s.kills > 0);
});
test("La pausa congela enemigos, recargas y tiempo", () => {
  const e = solitary("scout");
  e.pulse();
  e.pause();
  const before = JSON.stringify([e.s, e.enemies]);
  steps(e, 20);
  assert.equal(JSON.stringify([e.s, e.enemies]), before);
  e.resume();
  assert.equal(e.s.phase, "combat");
});
test("Compras bloqueadas, precio descontado y reparación proporcional", () => {
  const e = make();
  e.start();
  assert(!e.purchase("damage").ok);
  steps(e, 50);
  e.s.coins = 1000;
  const before = e.s.coins,
    p = N.price("damage", e.s);
  assert(e.purchase("damage").ok);
  assert.equal(e.s.coins, before - p);
  assert.equal(e.s.levels.damage, 1);
  assert(!e.purchase("repair").ok);
  e.s.hp = 20;
  e.purchase("armor");
  assert.equal(e.s.maxHp, 145);
  assert.equal(e.s.hp, 65);
  const price = N.price("repair", e.s);
  e.purchase("repair");
  assert.equal(e.s.hp, 130.25);
  assert.equal(N.price("repair", e.s), price);
});
test("Pulso: alcance, empuje, recarga y destrucción de proyectiles", () => {
  const e = solitary("tank", 600);
  e.enemies.push(e.makeEnemy("scout", 735, 330));
  e.projectiles = [
    { x: 580, y: 330 },
    { x: 740, y: 330 },
  ];
  const hp = e.enemies[0].hp,
    far = e.enemies[1].hp;
  assert(e.pulse());
  assert(!e.pulse());
  assert(e.enemies[0].hp < hp);
  assert.equal(e.enemies[1].hp, far);
  assert(e.enemies[0].x > 600);
  assert.equal(e.projectiles.length, 1);
});
test("Tirador se detiene y dispara; no desaparece", () => {
  const e = solitary("shooter", 635);
  steps(e, 3.8);
  assert.equal(e.enemies.length, 1);
  assert.equal(e.enemies[0].x, 635);
  assert(e.projectiles.length > 0 || e.s.hp < 100);
});
test("Tanque protege aliados, sin invulnerabilidad circular", () => {
  const e = solitary("tank", 640);
  const scout = e.makeEnemy("scout", 650, 345);
  e.enemies.push(scout);
  e.update(1 / 120);
  assert(scout.shielded);
  assert(!e.enemies[0].shielded);
  const hp = scout.hp;
  e.hit(scout, 10);
  assert(Math.abs(scout.hp - (hp - 6)) < 1e-9);
});
test("Divisor genera dos fragmentos, recompensa una vez", () => {
  const e = solitary("splitter", 650);
  e.enemies[0].hp = 0;
  e.update(1 / 120);
  assert.equal(e.enemies.filter((x) => x.type === "fragment").length, 2);
  assert.equal(e.s.kills, 1);
});
test("Soporte cura aliados sin revivir enemigos", () => {
  const e = solitary("support", 680);
  const scout = e.makeEnemy("scout", 690, 330);
  scout.hp = 10;
  e.enemies.push(scout);
  e.enemies[0].healTimer = 0;
  e.update(1 / 120);
  assert(scout.hp > 10);
});
test("Jefe cambia de fase y permanece atacando", () => {
  const e = solitary("boss", 590);
  const boss = e.enemies[0];
  boss.hp = boss.maxHp * 0.6;
  e.update(1 / 120);
  assert.equal(boss.phase, 2);
  boss.hp = boss.maxHp * 0.25;
  e.update(1 / 120);
  assert.equal(boss.phase, 3);
  steps(e, 10);
  assert.equal(e.enemies[0].id, boss.id);
  assert(e.projectiles.length > 0 || e.s.hp < 100);
});
test("Módulo obligatorio tras jefe, elección única y guardado", () => {
  const e = solitary("boss");
  e.s.wave = 5;
  e.enemies[0].hp = 0;
  e.update(1 / 120);
  assert.equal(e.s.phase, "shop");
  assert(e.s.pendingRelic);
  assert(!e.nextWave());
  const key = e.s.relicOptions[0];
  assert(e.chooseRelic(key));
  assert(!e.chooseRelic(key));
  assert.equal(e.s.relics[key], 1);
  assert(N.storage.saveCheckpoint(e.s));
  const saved = N.storage.checkpoint();
  assert(saved);
  const restored = make();
  restored.restore(saved);
  assert.equal(restored.s.phase, "shop");
  assert.equal(restored.s.relics[key], 1);
  assert(restored.nextWave());
  assert.equal(restored.s.wave, 6);
});
test("Escudo absorbe un golpe y entra en recarga", () => {
  const e = solitary("scout");
  e.s.relics.shield = 1;
  e.receive(30, "scout");
  assert.equal(e.s.hp, 100);
  assert.equal(e.s.shieldTimer, 30);
  e.receive(20, "scout");
  assert.equal(e.s.hp, 80);
});
test("Perforación, cadena, congelación y satélite", () => {
  const e = solitary("tank", 600);
  e.enemies.push(e.makeEnemy("tank", 640, 330));
  e.s.relics.pierce = 1;
  e.input = { x: 800, y: 330, down: true };
  const hp = e.enemies[1].hp;
  e.fire();
  assert(e.enemies[1].hp < hp);
  e.s.relics.freeze = 2;
  e.pulse();
  assert.equal(e.enemies[0].slow, 4);
  const other = e.makeEnemy("tank", 635, 370);
  e.enemies.push(other);
  e.s.relics.chain = 1;
  e.fire();
  assert(other.hp < other.maxHp);
  e.s.relics.satellite = 1;
  const total = e.enemies.reduce((a, b) => a + b.hp, 0);
  e.update(1 / 120);
  assert(e.enemies.reduce((a, b) => a + b.hp, 0) < total);
});
test("Derrota, récord por dificultad e historial", () => {
  const e = make();
  e.start();
  e.s.score = 1234;
  e.receive(1000, "scout");
  assert.equal(e.s.phase, "over");
  const result = N.storage.finish(e.s);
  assert(result.isBest);
  assert.equal(N.storage.records("survival", true).normal, 1234);
  assert.equal(N.storage.records("survival", true).hard, 0);
  assert.equal(N.storage.checkpoint(), null);
  assert.equal(N.storage.history()[0].score, 1234);
});
test("Datos locales corruptos se rechazan", () => {
  memory.set("nucleo-v4-checkpoint", "{invalid");
  assert.equal(N.storage.checkpoint(), null);
  memory.set(
    "nucleo-v4-preferences",
    '{"music":999,"mode":"unknown","auto":"yes"}',
  );
  const p = N.storage.preferences();
  assert.equal(p.music, 100);
  assert.equal(p.mode, "normal");
  assert.equal(p.auto, false);
});
test("La dificultad crece y respeta topes de velocidad y cadencia", () => {
  const e = make();
  e.s.wave = 1;
  const a = e.difficulty();
  e.s.wave = 50;
  const b = e.difficulty();
  assert(b.hp > a.hp && b.damage > a.damage);
  assert(b.speed <= 80);
  assert.equal(N.interval(120), 0.075);
  assert.equal(N.pulseCooldown(120), 8);
});
test("Composición válida en 100 oleadas y límite de enemigos", () => {
  const e = make();
  for (let w = 1; w <= 100; w++) {
    e.s.wave = w;
    const q = e.buildQueue();
    assert(q.length > 0);
    assert.equal(q.filter((k) => k === "boss").length, w % 5 === 0 ? 1 : 0);
    assert(q.every((k) => N.ENEMIES[k]));
  }
  e.s.phase = "combat";
  e.enemies = Array.from({ length: 110 }, () =>
    e.makeEnemy("shooter", 640, 330),
  );
  e.queue = ["scout"];
  e.spawnTimer = 0;
  e.update(1 / 120);
  assert.equal(e.queue.length, 1);
});
test("Simulación consistente a 30, 60 y 144 FPS", () => {
  const snapshots = [];
  for (const fps of [30, 60, 144]) {
    const e = make();
    e.start();
    let remainder = 0;
    for (let frame = 0; frame < fps * 30; frame++) {
      remainder += 1 / fps;
      while (remainder + 1e-12 >= 1 / 120) {
        e.update(1 / 120);
        remainder -= 1 / 120;
      }
    }
    snapshots.push(
      JSON.stringify([e.s.phase, e.s.hp, e.s.coins, e.s.kills, e.s.shots]),
    );
  }
  assert.equal(snapshots[0], snapshots[1]);
  assert.equal(snapshots[1], snapshots[2]);
});
console.log(`\n${tests} pruebas de lógica completadas.`);
