/* Integración v5 en Edge/Chromium: campaña real simulada, UI, guardado, tacto y file://. */
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),{pathToFileURL}=require("node:url");
const root=path.resolve(__dirname,".."),out=path.join(root,"test-results","campaign");
fs.mkdirSync(out,{recursive:true});
let base=process.env.NUCLEO_TEST_URL;
(async()=>{
 const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".webmanifest":"application/manifest+json"};
 const server=base?null:http.createServer((req,res)=>{const file=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname.replace(/\/$/,"/index.html"));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}try{res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"text/plain"});res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
 if(server){await new Promise(r=>server.listen(0,"127.0.0.1",r));base="http://127.0.0.1:"+server.address().port;}
 const browser=await chromium.launch({headless:true,executablePath:process.env.NUCLEO_BROWSER_PATH||"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",args:["--enable-unsafe-swiftshader"]});
 const errors=[],log=t=>console.log("✓ "+t);
 const attach=p=>p.on("pageerror",e=>errors.push(e.message));
 async function shot(p,name){await p.waitForTimeout(350);await p.screenshot({path:path.join(out,name+".png")});}
 async function drive(p){
  return p.evaluate(()=>{
   const e=Nucleo.app.engine;
   for(let i=0;i<120*180&&e.s.phase==="combat";i++){
    const targets=e.enemies.filter(x=>x.hp>0).sort((a,b)=>Math.hypot(a.x-450,a.y-330)-Math.hypot(b.x-450,b.y-330));
    const t=targets.find(x=>x.jammer)||targets.find(x=>x.type==="support")||targets[0];
    if(t&&!e.s.auto)e.input={x:t.x,y:t.y,down:true};
    if(targets.filter(x=>Math.hypot(x.x-450,x.y-330)<210).length>=3||e.projectiles.some(p=>Math.hypot(p.x-450,p.y-330)<120))e.pulse();
    if(targets.length>=4)e.activateLith();
    e.update(1/120);
   }
   return {phase:e.s.phase,hp:e.s.hp,chapter:e.s.chapter,stage:e.s.stage};
  });
 }
 async function buy(p){
  await p.evaluate(()=>{
   const e=Nucleo.app.engine;
   if(e.s.pendingRelic)e.chooseRelic(e.s.relicOptions.includes("chain")?"chain":e.s.relicOptions[0]);
   if(e.s.hp<e.s.maxHp*.65)e.purchase("repair");
   for(let i=0;i<12;i++){const order=e.s.levels.rate<e.s.levels.damage?["rate","damage","armor"]:["damage","rate","armor"];if(!order.some(k=>e.purchase(k).ok))break;}
  });
 }
 try{
  const context=await browser.newContext({viewport:{width:1366,height:768}});
  await context.addInitScript(()=>Object.defineProperty(window,"speechSynthesis",{value:undefined,configurable:true}));
  const p=await context.newPage();attach(p);await p.goto(base);await shot(p,"01-menu");
  assert(await p.locator("#continueCampaign").isHidden());
  await p.locator("#chaptersButton").click();assert.equal(await p.locator("#chapterList button:enabled").count(),1);await shot(p,"02-chapters");await p.locator("#chaptersDialog [data-close]").click();
  await p.locator("#newCampaign").click();await shot(p,"03-story");await p.locator("#storySkip").click();
  assert.equal(await p.evaluate(()=>Nucleo.app.engine.s.auto),false);
  await p.keyboard.press("a");const active=await p.evaluate(()=>Nucleo.app.engine.s.lith.remaining);assert(active>0&&active<=8);await p.keyboard.press("a");assert(await p.evaluate(()=>Nucleo.app.engine.s.lith.remaining)<=active);
  await p.locator("#pause").click();const freeze=await p.evaluate(()=>JSON.stringify(Nucleo.app.engine.s));await p.waitForTimeout(130);assert.equal(await p.evaluate(()=>JSON.stringify(Nucleo.app.engine.s)),freeze);await shot(p,"04-pause");await p.locator("#resume").click();
  await p.evaluate(()=>{const e=Nucleo.app.engine;for(let i=0;i<8*120;i++)e.update(1/120);});assert.equal(await p.evaluate(()=>Nucleo.app.engine.s.auto),false);
  log("LITH temporal, rechazo de reactivación, pausa real, vuelta a manual y voz ausente");
  let screenshotCombat=false;
  for(let chapter=1;chapter<=5;chapter++){
   for(let stage=1;stage<=3;stage++){
    if(!screenshotCombat||chapter>1&&stage===3){await p.evaluate(()=>{const e=Nucleo.app.engine;for(let i=0;i<4*120;i++){const t=e.enemies.find(x=>x.hp>0);if(t)e.input={x:t.x,y:t.y,down:true};e.update(1/120);}});await shot(p,"combat-chapter-"+chapter);screenshotCombat=true;}
    const r=await drive(p);assert.equal(r.chapter,chapter);assert.equal(r.phase,stage===3?"chapterEnd":"shop",JSON.stringify(r));
    if(stage<3){
     await buy(p);
     if(chapter===1&&stage===1){
      await shot(p,"05-shop");const cp=await p.evaluate(()=>JSON.stringify(Nucleo.storage.checkpoint("campaign").state));await p.reload();await p.locator("#continueCampaign").click();assert.equal(await p.evaluate(()=>JSON.stringify(Nucleo.app.engine.s)),cp);
      log("Checkpoint de taller restaura exactamente las compras y estadísticas tras recargar");
     }
     await p.locator("#next").click();
    }
   }
   await shot(p,"result-chapter-"+chapter);
   assert.equal(await p.evaluate(()=>Nucleo.app.engine.s.mission.completed),true);
   if(chapter<5){await p.locator("#nextChapter").click();await buy(p);await p.locator("#next").click();await p.locator("#storyGo").click();}
   log("Capítulo "+chapter+" completado mediante entradas de combate y compras reales");
  }
  assert.equal(await p.evaluate(()=>Nucleo.storage.progress().finished),true);
  assert((await p.locator("#resultsTitle").textContent()).includes("luz"));
  const saved=await p.evaluate(()=>JSON.stringify(Nucleo.storage.checkpoint("campaign")));
  await p.locator("#resultMenu").click();await p.locator("#chaptersButton").click();assert.equal(await p.locator("#chapterList button:enabled").count(),5);await shot(p,"06-chapters-unlocked");
  await p.locator("#chapterList button").first().click();await p.locator("#storyGo").click();assert(await p.evaluate(()=>Nucleo.app.engine.s.replay));
  assert.equal(await p.evaluate(()=>JSON.stringify(Nucleo.storage.checkpoint("campaign"))),saved);
  const audioInfo=await p.evaluate(async()=>{const a=Nucleo.app.audio;await a.unlock();const timer=a.timer;for(let i=0;i<4;i++){a.setMood("paused");a.setMood("combat");await a.unlock();}return{same:timer===a.timer,voices:a.voices};});assert(audioInfo.same);assert(audioInfo.voices<=40);
  log("Cinco capítulos desbloqueados, repetición aislada y un solo secuenciador de audio");
  await p.locator("#pause").click();await p.locator("#pauseSettings").click();await p.locator("#permanentAssist").check();await p.locator("#settingsDialog [data-close]").last().click();await p.locator("#resume").click();
  assert(await p.evaluate(()=>Nucleo.app.engine.s.assisted&&Nucleo.app.engine.s.auto));
  await p.evaluate(()=>Nucleo.app.engine.receive(1e6,"scout"));await p.locator("#retry").click();assert(await p.evaluate(()=>Nucleo.app.engine.s.permanentAssist&&Nucleo.app.engine.s.auto));
  log("Accesibilidad permanente explícita y conservada al reintentar");
  await context.close();
  // Fixture clásico construido para verificar migración y clasificación; no prueba balance.
  const legacyContext=await browser.newContext({viewport:{width:1366,height:768}}),lp=await legacyContext.newPage();attach(lp);await lp.goto(base);
  await lp.evaluate(()=>{const e=Nucleo.app.engine;e.reset("normal",true);e.start();for(let i=0;i<50*120;i++)e.update(1/120);e.s.score=12345;localStorage.setItem("nucleo-v4-checkpoint",JSON.stringify({version:4,state:e.s}));localStorage.setItem("nucleo-v4-records",JSON.stringify({normal:9000}));});
  await lp.reload();await lp.locator("#historyButton").click();assert(await lp.evaluate(()=>document.getElementById("historyList").textContent.includes("v4: "+Nucleo.fmt(9000))));await lp.locator("#historyDialog [data-close]").click();
  await lp.locator("#recoverClassic").click();await lp.locator("#confirmAction").click();assert(await lp.evaluate(()=>Nucleo.app.engine.s.classicOrigin));await lp.locator("#next").click();await lp.evaluate(()=>Nucleo.app.engine.receive(1e6,"scout"));
  assert((await lp.locator("#resultStats").textContent()).includes("Origen clásico"));assert.equal(await lp.evaluate(()=>Nucleo.storage.records().normal),0);assert.equal(await lp.evaluate(()=>Nucleo.storage.classicRecords().normal),12345);await shot(lp,"classic-recovery");await legacyContext.close();
  log("Recuperación clásica por interfaz, resultado identificado y récord separado");
  for(const [width,height] of [[390,844],[844,390],[360,640],[640,360],[768,1024],[320,568]]){
   const c=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true});const p=await c.newPage();attach(p);await p.goto(base);await shot(p,"menu-"+width+"x"+height);
   await p.locator("#newCampaign").click();await p.locator("#storySkip").click();await p.waitForTimeout(120);
   const boxes=await p.evaluate(()=>["missionHud","combatControls","joystick","lithPanel","pulse","auto"].map(id=>{const e=document.getElementById(id),b=e.getBoundingClientRect();return{id,hidden:e.hidden,x:b.x,y:b.y,right:b.right,bottom:b.bottom,w:b.width,h:b.height};}));
   for(const b of boxes)if(!b.hidden){assert(b.x>=-1&&b.y>=-1&&b.right<=width+1&&b.bottom<=height+1,JSON.stringify({width,height,b}));}
   const joyBox=boxes.find(b=>b.id==="joystick"),lithBox=boxes.find(b=>b.id==="lithPanel");
   assert(!(joyBox.x<lithBox.right&&joyBox.right>lithBox.x&&joyBox.y<lithBox.bottom&&joyBox.bottom>lithBox.y),"LITH no debe superponerse al joystick");
   const autoBox=boxes.find(b=>b.id==="auto");assert(!(joyBox.x<autoBox.right&&joyBox.right>autoBox.x&&joyBox.y<autoBox.bottom&&joyBox.bottom>autoBox.y),"El botón LITH no debe quedar bajo el joystick");
   const pulseBox=boxes.find(b=>b.id==="pulse");assert(!(joyBox.x<pulseBox.right&&joyBox.right>pulseBox.x&&joyBox.y<pulseBox.bottom&&joyBox.bottom>pulseBox.y),"El pulso no debe quedar bajo el joystick");
   assert(await p.locator("#joystick").isVisible());await shot(p,"combat-"+width+"x"+height);
   const joy=await p.locator("#joystick").boundingBox(),pulse=await p.locator("#pulse").boundingBox(),touch=await c.newCDPSession(p);
   const first={x:joy.x+joy.width*.8,y:joy.y+joy.height/2,id:1};
   await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[first]});assert(await p.evaluate(()=>Nucleo.app.engine.input.down));
   await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[first,{x:pulse.x+pulse.width/2,y:pulse.y+pulse.height/2,id:2}]});assert(await p.evaluate(()=>Nucleo.app.engine.s.pulseTimer>0));
   await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});assert.equal(await p.evaluate(()=>Nucleo.app.engine.input.down),false);
   await p.locator("#pause").click();await p.locator("#pauseSettings").click();await shot(p,"settings-"+width+"x"+height);await p.locator("#settingsDialog [data-close]").last().click();await p.locator("#resume").click();
   const r=await drive(p);assert.equal(r.phase,"shop");await shot(p,"shop-"+width+"x"+height);assert(await p.locator("#next").isVisible());
   log("Campaña, objetivo visible, tacto simultáneo, ajustes y taller: "+width+"x"+height);await c.close();
  }
  const c=await browser.newContext();const fp=await c.newPage();attach(fp);await fp.goto(pathToFileURL(path.join(root,"index.html")).href);await fp.locator("#newCampaign").click();await fp.locator("#storyGo").click();assert.equal(await fp.evaluate(()=>Nucleo.app.engine.s.phase),"combat");log("Apertura directa file:// con campaña y guardado válido");await c.close();
  assert.deepEqual(errors,[]);log("Sin excepciones JavaScript en todos los recorridos");
 }finally{await browser.close();if(server)await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

