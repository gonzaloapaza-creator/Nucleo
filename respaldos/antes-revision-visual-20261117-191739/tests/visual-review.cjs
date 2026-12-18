/* Estados construidos para revisar presentación; no son evidencia de balance. */
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const stage = process.env.REVIEW_STAGE || 'after';
const out = path.join(root, 'test-results', 'diseno', stage);
const sizes = [[1920,1080],[1366,768],[1280,720],[1024,768],[844,390],[390,844]];
const variants=[...sizes.map(([w,h])=>[w,h,1]),[1366,680,1],[1366,768,1.25],[1024,768,1.25],[390,844,1.25]];
(async () => {
 fs.mkdirSync(out,{recursive:true});
 const server = spawn(process.execPath,['server.cjs'],{cwd:root,env:{...process.env,PORT:'3097'},stdio:'ignore'});
 const browser = await chromium.launch({headless:true, executablePath:process.env.NUCLEO_BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--enable-unsafe-swiftshader']});
 const errors = [], report = [];
 try {
  for (const [physicalWidth,physicalHeight,zoom] of variants) {
   // Un zoom 125 % reduce el viewport CSS y aumenta DPR en la misma proporción.
   const width=Math.round(physicalWidth/zoom),height=Math.round(physicalHeight/zoom);
   const tag=`${physicalWidth}x${physicalHeight}${zoom===1?'':'-125pct'}`;
   const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:zoom,isMobile:physicalWidth<900,hasTouch:physicalWidth<900});
   const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));
   await p.goto('http://localhost:3097');
   await p.waitForFunction(()=>!!window.Nucleo?.app);
   const shot=async (name,delay=300)=>{await p.waitForTimeout(delay);await p.screenshot({path:path.join(out,`${tag}-${name}.png`)});};
   await shot('menu');
   if(stage==='after'){
    assert(await p.locator('#newCampaign').isVisible());
    if(physicalWidth===1366&&zoom===1){
     const b=await p.locator('#chaptersButton').boundingBox();assert(b.y+b.height<=height,`${tag}: acciones principales fuera de pantalla`);
    }
    await p.locator('#selectSurvival').click();assert(await p.locator('#newCampaign').isHidden());
    assert(await p.locator('#start').isVisible());await shot('survival');
    await p.locator('#selectCampaign').click();
    assert(await p.evaluate(()=>document.querySelector('#menu').scrollWidth<=document.querySelector('#menu').clientWidth+1));
   }
   await p.locator('#newCampaign').click();await p.locator('#storyGo').click();
   await p.evaluate(()=>{
    const {engine:e,aura}=Nucleo.app;e.queue=[];e.spawns=[];e.enemies=[];e.s.chapter=2;e.s.wave=4;e.s.hp=100;
    e.s.mission.auxHp=75;e.s.mission.auxMaxHp=100;
    for(const [type,x,y] of [['scout',600,220],['fast',315,220],['tank',610,440],['shooter',290,420],['splitter',650,330],['support',245,310],['boss',450,105]])e.enemies.push(e.makeEnemy(type,x,y));
    const jammer=e.makeEnemy('support',450,520);jammer.jammer=true;e.enemies.push(jammer);e.marked=e.enemies[2].id;
    e.enemies[3].warning=.7;e.enemies[6].phase=2;
    e.projectiles.push({x:500,y:220,vx:100,vy:80,radius:4,type:'shooter',damage:10,life:7});
    e.telegraph('fast');aura.clear();aura.event('critical',null,e.s);
   });
   await p.waitForTimeout(150);
   // Pausa la simulación sin ocultar los paneles: escena comparable en cada captura.
   await p.evaluate(()=>{Nucleo.app.engine.s.phase='paused';});
   await shot('combat');
   if(stage==='after'){
    const geometry=await p.evaluate(()=>{
     const r=Nucleo.app.renderer,c=r.screen(450,330),radius=328*r.scale;
     const ids=['missionHud','bossHud','auraPanel','joystick','auto','pulse','toast'];
     const overlap=ids.filter(id=>{
      const el=document.getElementById(id);if(el.hidden||getComputedStyle(el).visibility==='hidden')return false;
      const b=el.getBoundingClientRect();return Math.hypot(Math.max(b.left-c.x,0,c.x-b.right),Math.max(b.top-c.y,0,c.y-b.bottom))<radius-1;
     });
     let error=0;for(const [x,y] of [[450,330],[156,330],[744,330],[450,36],[450,624]]){const p=r.screen(x,y),w=r.world(p.x,p.y);error=Math.max(error,Math.hypot(w.x-x,w.y-y));}
     return{viewport:[innerWidth,innerHeight],scale:r.scale,overlap,error,field:r.playfield};
    });
    assert(geometry.error<1e-8,JSON.stringify(geometry));
    assert.deepEqual(geometry.overlap,[],`${tag}: panel sobre el campo`);
    report.push({tag,...geometry});
    if(physicalWidth===1366&&physicalHeight===768&&zoom===1){
     for(let chapter=1;chapter<=5;chapter++){
      await p.evaluate(ch=>{Nucleo.app.engine.s.chapter=ch;},chapter);await p.waitForTimeout(35);await shot(`sector-${chapter}`);
     }
     await p.evaluate(()=>{
      const e=Nucleo.app.engine;e.s.chapter=2;e.s.phase='paused';e.enemies=e.enemies.slice(0,2);
     });await shot('few');
     await p.evaluate(()=>{const {engine:e,renderer:r}=Nucleo.app;for(let i=0;i<36;i++){const a=i*Math.PI*2/36,d=140+i%3*35;e.enemies.push(e.makeEnemy(['scout','tank','support','shooter'][i%4],450+Math.cos(a)*d,330+Math.sin(a)*d));}for(let i=0;i<7;i++)e.projectiles.push({x:330+i*32,y:230+i*12,vx:90,vy:70,radius:4,type:'shooter',damage:10,life:7});r.event('pulse',{radius:Nucleo.PULSE_RADIUS},e.s);r.event('shot',{x:600,y:330,angle:0},e.s);});
     await shot('crowd-fire',20);
     // La simulación está congelada: avanza solo el efecto hasta su radio completo.
     await p.evaluate(()=>{const {renderer:r,engine:e}=Nucleo.app;for(let i=0;i<17;i++)r.draw(e,1/120);});
     await shot('crowd-pulse',125);
     // Revisa ratón, entrada táctil y tiro sobre la misma transformación tras redimensionar.
     for(const [w,h] of [[1366,768],[1024,768],[1280,720]]){
      await p.setViewportSize({width:w,height:h});await p.waitForTimeout(80);
      const point=await p.evaluate(()=>{const e=Nucleo.app.engine;e.projectiles=[];e.spawns=[];e.queue=[];e.s.hp=100;e.enemies=[e.makeEnemy('tank',600,330)];e.enemies[0].hp=e.enemies[0].maxHp=1000;return Nucleo.app.renderer.screen(600,330);});
      await p.mouse.move(point.x,point.y);
      assert(await p.evaluate(()=>{const e=Nucleo.app.engine;const hp=e.enemies[0].hp;e.fire();return e.enemies[0].hp<hp&&Math.abs(e.input.x-600)<1&&Math.abs(e.input.y-330)<1;}));
      await p.evaluate(()=>{Nucleo.app.engine.s.phase='combat';Nucleo.app.prefs.touchStick=false;});
      const touch=await context.newCDPSession(p);
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y,id:45}]});
      assert(await p.evaluate(()=>{const e=Nucleo.app.engine,hp=e.enemies[0].hp;e.fire();return e.input.down&&e.enemies[0].hp<hp;}));
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();
      await p.evaluate(()=>{Nucleo.app.engine.s.phase='paused';});
     }
     await p.setViewportSize({width,height});await p.waitForTimeout(80);
    }
   }
   await p.evaluate(()=>{const e=Nucleo.app.engine;e.s.phase='combat';e.enemies=[];e.spawns=[];e.queue=[];e.projectiles=[];e.s.coins=120;e.update(1/120);});
   await p.waitForTimeout(100);await shot('shop');
   if(stage==='after'){
    for(const id of ['buy-damage','buy-rate','buy-armor','buy-pulse','buy-repair','next']){
     await p.locator('#'+id).scrollIntoViewIfNeeded();
     const b=await p.locator('#'+id).boundingBox();assert(b&&b.x>=0&&b.x+b.width<=width+1&&b.y>=0&&b.y+b.height<=height+1,`${tag}: ${id} inaccesible`);
     const visible=await p.locator('#'+id).evaluate(el=>{const b=el.getBoundingClientRect(),at=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return el===at||el.contains(at);});
     assert(visible,`${tag}: ${id} cubierto`);
    }
    await p.locator('#buy-damage').focus();assert(await p.locator('#buy-damage').evaluate(el=>document.activeElement===el));
    await p.locator('#buy-damage').press('Enter');
    await p.locator('#shopScreen').evaluate(el=>{el.scrollTop=0;});
    await p.locator('#settings').click();await shot('settings');await p.locator('#settingsDialog [data-close]').last().click();
   }
   await context.close();console.log(`${stage}: ${tag}`);
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({errors,report},null,2));
  assert.deepEqual(errors,[]);
  if(stage==='after'){
   const pairs=sizes.flatMap(([w,h])=>['menu','combat','shop'].map(scene=>{
    const file=`${w}x${h}-${scene}.png`;
    return `<section><h2>${w} × ${h} · ${scene}</h2><div class="pair"><figure><figcaption>Antes</figcaption><a href="before/${file}"><img loading="lazy" src="before/${file}"></a></figure><figure><figcaption>Después</figcaption><a href="after/${file}"><img loading="lazy" src="after/${file}"></a></figure></div></section>`;
   })).join('');
   const extras=fs.readdirSync(out).filter(n=>n.endsWith('.png')&&(/sector|crowd|few|125pct|680/.test(n))).map(n=>`<li><a href="after/${n}">${n}</a></li>`).join('');
   fs.writeFileSync(path.join(out,'..','index.html'),`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NÚCLEO · Revisión visual</title><style>body{font:16px/1.5 system-ui;background:#0c1420;color:#e4f1fa;margin:24px}a{color:#8de6f2}h1{font-size:28px}h2{font-size:19px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}figure{margin:0}img{width:100%;border:1px solid #355069}section{margin:32px 0}@media(max-width:700px){.pair{grid-template-columns:1fr}}</style><h1>NÚCLEO · Antes y después</h1><p>Capturas locales con perfiles temporales. Los combates usan estados construidos para revisar legibilidad; las pruebas de campaña verifican las reglas por separado.</p><p>Zoom 125 %: viewport CSS y densidad equivalentes; falta comprobar el ajuste nativo en un navegador visible.</p><p><a href="after/report.json">Informe de geometría y errores</a></p>${pairs}<h2>Cinco ambientes, grupos y zoom</h2><ul>${extras}</ul></html>`);
  }
 } finally {await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
