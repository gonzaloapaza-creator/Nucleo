/* Estados construidos para revisar presentación; no son evidencia de balance. */
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const stage = process.env.REVIEW_STAGE || 'after';
const out = path.resolve(process.env.NUCLEO_VISUAL_OUTPUT || path.join(root, 'test-results', 'diseno', stage));
const sizes = [[1920,1080],[1366,768],[1280,720],[1024,768],[844,390],[390,844]];
const variants=[...sizes.map(([w,h])=>[w,h,1]),[1366,680,1],...sizes.map(([w,h])=>[w,h,1.25]),[1366,680,1.25]];
async function geometry(page) {
 return page.evaluate(()=>{
  const r=Nucleo.app.renderer,c=r.screen(450,330),radius=(r.playfield.right-r.playfield.left)/2;
  const selectors=['#missionHud','#bossHud','#lithPanel','#joystick','.aim-panel','#shieldStatus','#pulse','#toast','#waveBanner'];
  const overlap=selectors.filter(selector=>{
   const el=document.querySelector(selector),style=getComputedStyle(el);
   if(!el.getClientRects().length||style.visibility==='hidden'||style.opacity==='0')return false;
   const b=el.getBoundingClientRect();
   return Math.hypot(Math.max(b.left-c.x,0,c.x-b.right),Math.max(b.top-c.y,0,c.y-b.bottom))<radius-1;
  });
  const panels=['#missionHud','#bossHud','#lithPanel','#joystick','.aim-panel','#pulse','#toast'];
  const visible=panels.map(selector=>({selector,el:document.querySelector(selector)})).filter(({el})=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).opacity!=='0');
  const panelOverlap=[];
  const panelClipped=visible.filter(({el})=>{const b=el.getBoundingClientRect();return b.left< -1||b.top< -1||b.right>innerWidth+1||b.bottom>innerHeight+1;}).map(({selector})=>selector);
  for(let i=0;i<visible.length;i++)for(let j=i+1;j<visible.length;j++){
   const a=visible[i].el.getBoundingClientRect(),b=visible[j].el.getBoundingClientRect();
   if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)panelOverlap.push([visible[i].selector,visible[j].selector]);
  }
  let error=0;
  for(const [x,y] of [[450,330],[156,330],[744,330],[450,36],[450,624]]){const p=r.screen(x,y),w=r.world(p.x,p.y);error=Math.max(error,Math.hypot(w.x-x,w.y-y));}
  const clipped=[];
  // Avisos reales en ocho direcciones; el radio incluye su contorno completo.
  for(const sp of Nucleo.app.engine.spawns){const p=r.screen(sp.x,sp.y),m=27*r.scale;if(p.x-m<0||p.y-m<0||p.x+m>innerWidth||p.y+m>innerHeight)clipped.push(sp.type);}
  const field=r.playfield;
  return{viewport:[innerWidth,innerHeight],scale:r.scale,overlap,panelOverlap,panelClipped,
   panelBounds:visible.map(({selector,el})=>{const b=el.getBoundingClientRect();return {selector,x:b.x,y:b.y,w:b.width,h:b.height};}),error,clipped,field,
   fits:field.left>=-1&&field.top>=-1&&field.right<=innerWidth+1&&field.bottom<=innerHeight+1,
   bossVisible:!document.getElementById('bossHud').hidden,
   spawns:Nucleo.app.engine.spawns.length,smallEnemyDiameter:2*(Nucleo.ENEMIES.fragment.radius+5)*r.scale};
 });
}
function checkGeometry(g,tag){
 assert(g.error<1e-8,JSON.stringify(g));assert(g.fits,`${tag}: campo recortado`);
 assert(g.bossVisible,`${tag}: falta el HUD del jefe en la escena de revisión`);
 assert.equal(g.spawns,8,`${tag}: faltan avisos de aparición`);
 assert.deepEqual(g.clipped,[],`${tag}: aviso de aparición recortado`);
 assert.deepEqual(g.overlap,[],`${tag}: panel sobre el campo`);
 assert.deepEqual(g.panelOverlap,[],`${tag}: paneles superpuestos ${JSON.stringify(g.panelBounds)}`);
 assert.deepEqual(g.panelClipped,[],`${tag}: panel recortado`);
}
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
   if(process.env.NUCLEO_VISUAL_FILTER&&!tag.includes(process.env.NUCLEO_VISUAL_FILTER))continue;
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
    const {engine:e,companion}=Nucleo.app;
    // Congela solo la simulación: el HUD debe conservar todos sus estados de combate.
    e.reviewUpdate=e.update;e.update=()=>{};
    e.queue=[];e.spawns=[];e.enemies=[];e.s.chapter=2;e.s.wave=4;e.s.hp=100;
    e.s.mission.auxHp=75;e.s.mission.auxMaxHp=100;
    for(const [type,x,y] of [['scout',600,220],['fast',315,220],['tank',610,440],['shooter',290,420],['splitter',650,330],['support',245,310],['boss',450,105]])e.enemies.push(e.makeEnemy(type,x,y));
    const jammer=e.makeEnemy('support',450,520);jammer.jammer=true;e.enemies.push(jammer);e.marked=e.enemies[2].id;
    e.enemies[3].warning=.7;e.enemies[6].phase=2;
    e.projectiles.push({x:500,y:220,vx:100,vy:80,radius:4,type:'shooter',damage:10,life:7});
    // Notificación real junto a LITH: también debe respetar las zonas del campo.
    e.emit('pulse',{hits:4,blocked:2,radius:Nucleo.PULSE_RADIUS});
    const rng=e.rng;for(let i=0;i<8;i++){e.rng=()=>i/8;e.telegraph(['scout','fast','tank','shooter','splitter','support','fragment','boss'][i]);}e.rng=rng;
    companion.clear();companion.event('firstEnemy',{type:'shooter'},e.s);
   });
   await p.waitForTimeout(150);
   // Mantiene fase combat: paused oculta el jefe y deshabilita habilidades en el HUD.
   await shot('combat');
   if(stage==='after'){
    const normal=await geometry(p);checkGeometry(normal,tag);report.push({tag,hand:'right',...normal});
    // Ajuste real de mano: no basta con comprobar que los botones no se tocan entre sí.
    for(const left of [true,false]){
     await p.locator('#pause').click();await p.locator('#pauseSettings').click();
     await p.locator('#leftHanded').setChecked(left);
     await p.locator('#settingsDialog [data-close]').last().click();await p.locator('#resume').click();
     await p.evaluate(()=>Nucleo.app.engine.emit('pulse',{hits:4,blocked:2,radius:Nucleo.PULSE_RADIUS}));
     await p.waitForTimeout(120);
     const g=await geometry(p);checkGeometry(g,`${tag} ${left?'zurdo':'diestro'}`);
     if(left){
      report.push({tag,hand:'left',...g});await shot('combat-left');
      if(physicalWidth<900){
       await p.evaluate(()=>Nucleo.app.engine.activateLith());await p.waitForTimeout(120);
       assert(await p.evaluate(()=>Nucleo.app.engine.s.auto));
       const assisted=await geometry(p);checkGeometry(assisted,`${tag} zurdo con LITH activa`);
       report.at(-1).assisted=assisted;await shot('combat-left-assist');
       assert(await p.locator('#priority').isVisible());
       await p.evaluate(()=>{const {engine:e,companion}=Nucleo.app;e.cancelLith();e.s.lith.charge=100;e.s.lith.state='ready';companion.clear();companion.event('firstEnemy',{type:'shooter'},e.s);});
      }
     }
    }
    if(physicalWidth===1366&&physicalHeight===768&&zoom===1){
     for(let chapter=1;chapter<=5;chapter++){
      await p.evaluate(ch=>{Nucleo.app.engine.s.chapter=ch;},chapter);await p.waitForTimeout(35);await shot(`sector-${chapter}`);
     }
     await p.evaluate(()=>{
      const e=Nucleo.app.engine;e.s.chapter=2;e.enemies=e.enemies.slice(0,2);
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
      // Al aparecer el escudo puede cambiar el encuadre sin un pointermove nuevo.
      await p.evaluate(()=>{Nucleo.app.engine.s.relics.shield=1;});await p.waitForTimeout(140);
      assert(await p.evaluate(({x,y})=>{const {engine:e,renderer:r}=Nucleo.app,p=r.screen(e.input.x,e.input.y);return Math.hypot(p.x-x,p.y-y)<1;},point),`${w}x${h}: la retícula perdió el puntero al cambiar el HUD`);
      await p.evaluate(()=>{Nucleo.app.engine.s.relics.shield=0;});await p.waitForTimeout(140);
      await p.evaluate(()=>{Nucleo.app.engine.s.phase='combat';Nucleo.app.prefs.touchStick=false;});
      const touch=await context.newCDPSession(p);
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y,id:45}]});
      assert(await p.evaluate(()=>{const e=Nucleo.app.engine,hp=e.enemies[0].hp;e.fire();return e.input.down&&e.enemies[0].hp<hp;}));
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();
     }
     await p.setViewportSize({width,height});await p.waitForTimeout(80);
    }
   }
   await p.evaluate(()=>{const e=Nucleo.app.engine;e.update=e.reviewUpdate;delete e.reviewUpdate;e.s.phase='combat';e.enemies=[];e.spawns=[];e.queue=[];e.projectiles=[];e.s.coins=120;e.update(1/120);});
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
    if(physicalWidth===1366){
     // Guardados de ambas modalidades: la acción Continuar también debe caber.
     await p.evaluate(()=>{
      const s=structuredClone(Nucleo.app.engine.s);s.chapter=1;s.wave=1;s.stage=1;s.phase='shop';
      Nucleo.storage.saveCheckpoint(s);
      Nucleo.storage.saveCheckpoint({...s,playlist:'survival',stage:0});
     });
     await p.reload();await p.waitForFunction(()=>!!window.Nucleo?.app);
     assert(await p.locator('#continueCampaign').isVisible());await shot('menu-saved');
     for(const id of ['newCampaign','continueCampaign','chaptersButton']){
      const b=await p.locator('#'+id).boundingBox();
      if(zoom===1)assert(b&&b.y>=0&&b.y+b.height<=height+1,`${tag}: ${id} fuera del menú con guardado`);
      await p.locator('#'+id).scrollIntoViewIfNeeded();
      assert(await p.locator('#'+id).evaluate(el=>{const b=el.getBoundingClientRect();return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}));
     }
     await p.locator('#selectSurvival').click();assert(await p.locator('#continue').isVisible());await shot('survival-saved');
    }
   }
   await context.close();console.log(`${stage}: ${tag}`);
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({errors,report},null,2));
  assert.deepEqual(errors,[]);
  if(stage==='after'&&!process.env.NUCLEO_VISUAL_FILTER){
   const relativeOut=path.relative(path.join(root,'test-results','diseno'),out).replaceAll(path.sep,'/');
   const pairs=sizes.flatMap(([w,h])=>['menu','combat','shop'].map(scene=>{
    const file=`${w}x${h}-${scene}.png`;
    return `<section><h2>${w} × ${h} · ${scene}</h2><div class="pair"><figure><figcaption>Antes de la fase visual</figcaption><a href="before/${file}"><img loading="lazy" src="before/${file}"></a></figure><figure><figcaption>Después · revisión actual</figcaption><a href="${relativeOut}/${file}"><img loading="lazy" src="${relativeOut}/${file}"></a></figure></div></section>`;
   })).join('');
   const extras=fs.readdirSync(out).filter(n=>n.endsWith('.png')&&(/sector|crowd|few|125pct|680|left|saved/.test(n))).map(n=>`<li><a href="${relativeOut}/${n}">${n}</a></li>`).join('');
   fs.writeFileSync(path.join(root,'test-results','diseno','index.html'),`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NÚCLEO · Revisión visual</title><style>body{font:16px/1.5 system-ui;background:#0c1420;color:#e4f1fa;margin:24px}a{color:#8de6f2}h1{font-size:28px}h2{font-size:19px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}figure{margin:0}img{width:100%;border:1px solid #355069}section{margin:32px 0}@media(max-width:700px){.pair{grid-template-columns:1fr}}</style><h1>NÚCLEO · Antes y después</h1><p>Capturas locales con perfiles temporales. Los combates usan estados construidos para revisar legibilidad; las pruebas de campaña verifican las reglas por separado. El jefe conserva su HUD y los avisos de aparición permanecen activos.</p><p>Zoom 125 %: viewport CSS y densidad equivalentes; falta comprobar el ajuste nativo en un navegador visible.</p><p><a href="${relativeOut}/report.json">Informe de geometría y errores</a> · <a href="revision-before/1366x768-combat.png">Estado antes de la revisión del 17 de noviembre</a></p>${pairs}<h2>Cinco ambientes, grupos, ambas manos, guardados y zoom</h2><ul>${extras}</ul></html>`);
  }
 } finally {await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
