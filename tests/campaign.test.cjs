/* Campaña y LITH: pruebas deterministas sin DOM ni red. */
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
function load(){
 const memory=new Map(),document={hidden:false};
 const context={window:{},document,console,localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}};
 vm.createContext(context);
 for(const f of ["config","campaign","storage","engine"])vm.runInContext(fs.readFileSync(path.join(root,"js",f+".js"),"utf8"),context);
 return {N:context.window.Nucleo,memory,document};
}
let count=0;
function test(name,fn){fn();count++;console.log("✓ "+name);}
const step=(e,t,dt=1/120)=>{for(let i=0;i<Math.round(t/dt);i++)e.update(dt);};
function rng(seed=19){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function make(N){return new N.Engine(()=>{},rng());}
function buy(e){
 if(e.s.pendingRelic)e.chooseRelic(e.s.relicOptions.includes("chain")?"chain":e.s.relicOptions[0]);
 if(e.s.hp<e.s.maxHp*.65)e.purchase("repair");
 for(let i=0;i<12;i++){
  const order=e.s.levels.rate<e.s.levels.damage?["rate","damage","armor"]:["damage","rate","armor"];
  if(!order.some(k=>e.purchase(k).ok))break;
 }
}
function play(e,dt=1/120){
 let safety=0,shots=0;
 while(e.s.phase!=="chapterEnd"&&e.s.phase!=="over"&&safety++<120*300){
  if(e.s.phase==="shop"){buy(e);assert(e.nextWave());}
  const alive=e.enemies.filter(x=>x.hp>0).sort((a,b)=>Math.hypot(a.x-450,a.y-330)-Math.hypot(b.x-450,b.y-330));
  const target=alive.find(x=>x.jammer)||alive.find(x=>x.type==="support")||alive[0];
  if(target&&!e.s.auto){e.input.x=target.x;e.input.y=target.y;e.input.down=true;}
  if(alive.filter(x=>Math.hypot(x.x-450,x.y-330)<210).length>=3||e.projectiles.some(p=>Math.hypot(p.x-450,p.y-330)<120))e.pulse();
  if(alive.length>=4)e.activateLith();
  e.update(dt);shots++;
 }
 assert(safety<120*300,"La misión se bloqueó");
 return {chapter:e.s.chapter,phase:e.s.phase,hp:e.s.hp,aux:e.s.mission.auxHp,elapsed:e.s.elapsed,kills:e.s.kills,shots:e.s.shots,coins:e.s.coins};
}
test("Manual por defecto y LITH: carga completa, 8 s, sin acumulación y retorno limpio",()=>{
 const {N}=load(),e=make(N);e.start();assert.equal(e.s.auto,false);assert(e.activateLith());assert(!e.activateLith());
 step(e,3);const rem=e.s.lith.remaining;assert(!e.activateLith());assert.equal(e.s.lith.remaining,rem);step(e,5);
 assert.equal(e.s.lith.state,"charging");assert.equal(e.s.lith.remaining,0);assert.equal(e.s.auto,false);assert.equal(e.input.down,false);assert(!e.activateLith());
});
test("LITH no avanza en pausa, taller ni pestaña oculta; recarga en 35 s activos",()=>{
 const {N,document}=load(),e=make(N);e.start();e.s.lith.charge=0;e.s.lith.state="charging";e.pause();step(e,10);assert.equal(e.s.lith.charge,0);e.resume();document.hidden=true;step(e,10);assert.equal(e.s.lith.charge,0);document.hidden=false;
 e.s.phase="shop";step(e,10);assert.equal(e.s.lith.charge,0);
 e.s.phase="combat";e.queue=[];e.spawns=[];e.finishWave=()=>{};step(e,35);assert.equal(e.s.lith.charge,100);assert.equal(e.s.lith.state,"ready");
});
test("Interferencia bloquea la señal por tiempo de simulación y vuelve al eliminarla",()=>{
 const {N}=load(),e=make(N);e.startCampaign(3,true);e.queue=[];e.spawns=[];e.enemies=[e.makeEnemy("support",700,330)];
 const p=e.s.mission.progress;step(e,1);assert.equal(e.s.mission.progress,p);assert(e.s.mission.blocked);
 e.enemies=[];step(e,1);assert(e.s.mission.progress>p);assert(!e.s.mission.blocked);
});
test("Refrigeración puede perder, está cerca del nodo y comparte alcance",()=>{
 const {N}=load(),e=make(N);e.startCampaign(2,true);assert(Math.hypot(e.auxPosition().x-450,e.auxPosition().y-330)<150);
 e.receiveAux(100);assert.equal(e.s.phase,"over");assert.equal(e.s.mission.auxHp,0);
});
test("Evacuar sin resolver el jefe no permite ganar",()=>{
 const {N}=load(),e=make(N);e.startCampaign(5,true);e.s.stage=3;e.s.mission.progress=100;e.s.mission.bossDefeated=false;e.queue=[];e.spawns=[];e.enemies=[];step(e,1);assert.equal(e.s.phase,"combat");
 e.s.mission.bossDefeated=true;e.queue=[];e.spawns=[];e.enemies=[];e.update(1/120);assert.equal(e.s.phase,"chapterEnd");
});
test("Checkpoint exacto en taller: reintento restaura compras y no duplica créditos",()=>{
 const {N}=load(),e=make(N);e.startCampaign();playStage(e);assert.equal(e.s.phase,"shop");buy(e);e.captureCheckpoint();
 const snapshot=JSON.stringify(e.checkpoint.state);const coins=e.s.coins;e.nextWave();step(e,2);e.receive(100000,"scout");assert(e.retryCheckpoint());
 assert.equal(JSON.stringify(e.s),snapshot);assert.equal(e.s.coins,coins);
});
function playStage(e){for(let i=0;i<120*90&&e.s.phase==="combat";i++){const t=e.enemies.find(x=>x.hp>0);if(t){e.input={x:t.x,y:t.y,down:true};}e.update(1/120);}}
test("Los slots son independientes y las repeticiones no conceden progreso ni dinero",()=>{
 const {N}=load(),e=make(N);e.startCampaign();assert(N.storage.saveCheckpoint(e.checkpoint.state));
 const before=JSON.stringify(N.storage.checkpoint("campaign"));const s=make(N);s.reset("normal",true);s.start();step(s,50);assert.equal(s.s.phase,"shop");assert(N.storage.saveCheckpoint(s.s));
 assert.equal(JSON.stringify(N.storage.checkpoint("campaign")),before);e.startCampaign(1,true);play(e);N.storage.completeChapter(e.s);N.storage.saveCheckpoint(e.s);N.storage.finish(e.s);
 assert.equal(JSON.stringify(N.storage.checkpoint("campaign")),before);assert.equal(N.storage.progress().unlocked,1);assert(N.storage.checkpoint("survival"));
});
test("Migración v4 conserva el original, preferencias y récords clásicos",()=>{
 const {N,memory}=load(),e=make(N);e.reset("normal",true);e.start();step(e,50);const old={version:4,state:e.s};
 memory.set("nucleo-v4-checkpoint",JSON.stringify(old));memory.set("nucleo-v4-records",JSON.stringify({normal:9000}));memory.set("nucleo-v4-history",JSON.stringify([{mode:"normal",wave:5,score:9000,date:"2026-01-01"}]));
 memory.set("nucleo-v4-preferences",JSON.stringify({auto:true,music:65}));
 assert(N.storage.checkpoint("survival"));assert.equal(memory.get("nucleo-v4-checkpoint"),JSON.stringify(old));assert.equal(N.storage.preferences().music,65);assert.equal(N.storage.preferences().permanentAssist,false);assert.equal(N.storage.records().normal,0);assert.equal(N.storage.classicRecords().normal,9000);assert(N.storage.history()[0].classic);
 const resumed=make(N);resumed.restore(N.storage.checkpoint("survival"));resumed.s.score=10000;resumed.s.phase="over";N.storage.finish(resumed.s);assert.equal(N.storage.records().normal,0);assert.equal(N.storage.classicRecords().normal,10000);assert(N.storage.history()[0].classic);
 N.storage.removeCheckpoint("survival");assert.equal(N.storage.checkpoint("survival"),null);
});
test("Datos corruptos y capítulos inválidos no bloquean el menú",()=>{
 const {N,memory}=load();for(const bad of ["{bad",'null','{"version":5,"state":{}}','{"version":5,"state":{"chapter":99}}']){memory.set("nucleo-v5-campaign-checkpoint",bad);assert.equal(N.storage.checkpoint("campaign"),null);}
 memory.set("nucleo-v5-progress",JSON.stringify({completed:[1,3,4,5]}));assert.equal(N.storage.progress().unlocked,2);
});
test("Asistencia permanente marca resultados de forma irreversible y separa récords",()=>{
 const {N}=load(),e=make(N);e.start();e.setAssisted(true);step(e,1);assert(e.s.auto);e.setAssisted(false);assert(e.s.assisted);e.s.score=600;e.receive(100000,"scout");N.storage.finish(e.s);
 assert.equal(N.storage.records("survival",false).normal,0);assert.equal(N.storage.records("survival",true).normal,600);
});
test("Campaña completa normal por combate manual simulado: cinco capítulos sin forzar victoria",()=>{
 const {N}=load(),e=make(N);e.reset("normal");e.startCampaign();
 const rows=[];
 for(let chapter=1;chapter<=5;chapter++){
  const r=play(e);rows.push(r);assert.equal(e.s.phase,"chapterEnd",JSON.stringify(r));assert(!e.s.assisted);assert(e.s.mission.completed);assert(e.s.shots>0);
  N.storage.completeChapter(e.s);N.storage.saveCheckpoint(e.s);N.storage.finish(e.s);
  if(chapter<5){assert(e.enterChapterWorkshop());buy(e);e.captureCheckpoint();e.s.phase="chapterEnd";assert(e.advanceChapter());}
 }
 assert.equal(N.storage.progress().unlocked,5);assert(N.storage.progress().finished);
 console.log("  Recorrido Normal:",JSON.stringify(rows));
});
test("Objetivo y LITH consistentes a 30, 60 y 144 pasos por segundo",()=>{
 const results=[30,60,144].map(fps=>{const {N}=load(),e=make(N);e.startCampaign(3,true);e.queue=[];e.spawns=[];e.enemies=[];e.finishWave=()=>{};e.telegraph=()=>{};e.activateLith();step(e,12,1/fps);return [e.s.mission.progress,e.s.lith.charge];});
 for(const r of results)assert(Math.abs(r[0]-results[0][0])<.01&&Math.abs(r[1]-results[0][1])<.2,JSON.stringify(results));
});
test("Cada capítulo permite derrota y su repetición se puede resolver con equipo prefijado",()=>{
 const {N}=load();
 for(let chapter=1;chapter<=5;chapter++){
  const lost=make(N);lost.startCampaign(chapter,true);lost.receive(1e9,"scout");assert.equal(lost.s.phase,"over");
  const e=make(N);e.startCampaign(chapter,true);const r=play(e);assert.equal(r.phase,"chapterEnd",JSON.stringify(r));
 }
});
test("Recompensas y resultados son idempotentes; un arma asistida respeta el alcance",()=>{
 const {N}=load(),e=make(N);e.startCampaign();play(e);const coins=e.s.coins;N.storage.completeChapter(e.s);N.storage.finish(e.s);const length=N.storage.history().length;
 e.finishWave();N.storage.completeChapter(e.s);N.storage.finish(e.s);assert.equal(e.s.coins,coins);assert.equal(N.storage.history().length,length);
 const s=make(N);s.start();s.activateLith();s.enemies=[s.makeEnemy("tank",1000,330)];const hp=s.enemies[0].hp;s.fire();assert.equal(s.enemies[0].hp,hp);
});
test("El controlador no omite fases: anuncia y dispara durante el blindaje de transición",()=>{
 const {N}=load(),e=make(N),events=[];e.emit=(type,data)=>events.push([type,data]);e.startCampaign(5,true);e.queue=[];e.spawns=[];e.enemies=[e.makeEnemy("boss",650,330)];e.s.levels.damage=50;
 for(let i=0;i<120*20&&!e.s.mission.bossDefeated&&e.s.phase==="combat";i++){e.input={x:650,y:330,down:true};e.update(1/120);}
 assert(e.s.mission.bossDefeated);assert(events.some(x=>x[0]==="bossPhase"&&x[1]===2));assert(events.some(x=>x[0]==="bossPhase"&&x[1]===3));assert(events.filter(x=>x[0]==="enemyShot"&&x[1].type==="boss").length>=2);
});
console.log(count+" pruebas de campaña/LITH correctas.");

