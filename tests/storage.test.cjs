/* Guardados: los datos escritos antes del renombrado aura -> lith se siguen cargando sin perder nada.
   El fixture tests/fixtures/guardado-v5-aura.json lo escribió el código anterior al renombrado. */
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path"), assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "guardado-v5-aura.json"), "utf8")).localStorage;

function load(initial = fixture) {
  const memory = new Map(Object.entries(initial)), document = { hidden: false };
  const context = { window: {}, document, console,
    localStorage: { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, String(v)), removeItem: (k) => memory.delete(k) } };
  vm.createContext(context);
  for (const f of ["config", "campaign", "storage", "engine"]) vm.runInContext(fs.readFileSync(path.join(root, "js", f + ".js"), "utf8"), context);
  return { N: context.window.Nucleo, memory };
}
let count = 0;
function test(name, fn) { fn(); count++; console.log("✓ " + name); }
function rng(seed = 3) { return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; }
const oldState = (key) => JSON.parse(fixture[key]).state;
// Los objetos del contexto vm tienen otro prototipo: se comparan como JSON.
const plain = (x) => JSON.parse(JSON.stringify(x));

test("El fixture conserva el formato antiguo (campo aura, preferencia auraVoice)", () => {
  for (const k of ["nucleo-v5-campaign-checkpoint", "nucleo-v5-survival-checkpoint"]) {
    assert.ok(oldState(k).aura, k + " debe tener aura");
    assert.equal("lith" in oldState(k), false);
  }
  assert.equal(JSON.parse(fixture["nucleo-v4-preferences"]).auraVoice, false);
});

test("Un checkpoint de campaña guardado con «aura» se carga con el mismo estado como «lith»", () => {
  const { N } = load(), cp = N.storage.checkpoint("campaign"), old = oldState("nucleo-v5-campaign-checkpoint");
  assert.ok(cp, "el checkpoint antiguo debe seguir siendo válido");
  assert.deepEqual(plain(cp.state.lith), old.aura);
  assert.equal("aura" in cp.state, false);
  for (const k of ["chapter", "stage", "wave", "hp", "maxHp", "coins", "score", "kills", "mode"]) assert.deepEqual(plain(cp.state[k]), old[k], k);
  assert.deepEqual(plain(cp.state.levels), old.levels);
  assert.deepEqual(plain(cp.state.mission), old.mission);
});

test("La partida restaurada sigue jugándose: la asistencia termina, recarga y vuelve a activarse", () => {
  const { N } = load(), e = new N.Engine(() => {}, rng());
  e.restore(N.storage.checkpoint("campaign"));
  assert.equal(e.s.phase, "shop");
  assert.ok(e.s.lith.remaining > 0 && e.s.lith.state === "active");
  assert.ok(e.nextWave());
  for (let i = 0; i < 120 * 3; i++) e.update(1 / 120);
  assert.equal(e.s.lith.state, "charging");
  e.queue = []; e.spawns = []; e.enemies = []; e.finishWave = () => {};
  for (let i = 0; i < 120 * 36; i++) e.update(1 / 120);
  assert.equal(e.s.lith.state, "ready");
  assert.ok(e.activateLith());
});

test("El checkpoint de supervivencia antiguo también se carga y se restaura", () => {
  const { N } = load(), cp = N.storage.checkpoint("survival"), old = oldState("nucleo-v5-survival-checkpoint");
  assert.ok(cp);
  assert.deepEqual(plain(cp.state.lith), old.aura);
  const e = new N.Engine(() => {}, rng());
  e.restore(cp);
  assert.equal(e.s.wave, old.wave);
  assert.equal(e.s.mode, old.mode);
});

test("La preferencia antigua auraVoice:false se respeta como lithVoice", () => {
  const { N } = load(), p = N.storage.preferences();
  assert.equal(p.lithVoice, false);
  assert.equal(p.music, 40);
  assert.equal("auraVoice" in p, false);
});

test("Mismas claves: progreso y checkpoints siguen en nucleo-v5-*; al guardar se escribe «lith»", () => {
  const { N, memory } = load(), before = [...memory.keys()].sort();
  assert.equal(N.storage.progress().unlocked, 2);
  const e = new N.Engine(() => {}, rng());
  e.restore(N.storage.checkpoint("campaign"));
  assert.ok(N.storage.saveCheckpoint(e.s));
  // La única clave nueva es la marca de la migración v4 -> v5, que el juego ya escribía antes del renombrado.
  const expected = [...before, "nucleo-v5-migrated"].sort();
  assert.deepEqual([...memory.keys()].sort(), expected, "no se crean ni se borran otras claves");
  const saved = JSON.parse(memory.get("nucleo-v5-campaign-checkpoint"));
  assert.equal(saved.version, 5);
  assert.ok(saved.state.lith);
  assert.equal("aura" in saved.state, false);
  assert.deepEqual(plain(N.storage.checkpoint("campaign").state), saved.state);
});

test("Si un estado tuviera «aura» y «lith», manda «lith»", () => {
  const st = oldState("nucleo-v5-campaign-checkpoint");
  st.lith = { charge: 100, remaining: 0, state: "ready", warned: false };
  const { N } = load({ ...fixture, "nucleo-v5-campaign-checkpoint": JSON.stringify({ version: 5, state: st, savedAt: "2026-12-17T00:00:00.000Z" }) });
  assert.equal(N.storage.checkpoint("campaign").state.lith.state, "ready");
});

console.log(count + " pruebas de guardado correctas.");
