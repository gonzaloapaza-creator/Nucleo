/* Capturas de revisión visual de LITH, menú y taller. Solo desarrollo: node tests/lith-shots.cjs */
const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),out=path.join(root,"test-results","lith");
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".webp":"image/webp",".webmanifest":"application/manifest+json"};
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{const file=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/\/$/,"/index.html"));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}try{const data=fs.readFileSync(file);res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"text/plain"});res.end(data);}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.NUCLEO_BROWSER_PATH||"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",args:["--enable-unsafe-swiftshader"]});
 const errors=[];
 try{
  for(const [w,h,mobile] of [[1366,768,false],[844,390,true],[640,360,true],[390,844,true]]){
   const c=await browser.newContext({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile});const p=await c.newPage();p.on("pageerror",e=>errors.push(e.message));
   const tag=w+"x"+h,shot=async n=>{await p.waitForTimeout(400);await p.screenshot({path:path.join(out,n+"-"+tag+".png")});};
   await p.goto(base);await shot("menu");
   await p.locator("#newCampaign").click();await shot("story");
   await p.locator("#storyGo").click();
   await p.evaluate(()=>{const e=Nucleo.app.engine;for(let i=0;i<3*120;i++)e.update(1/120);});await shot("combat-talk");
   await p.keyboard.press("a");await p.waitForTimeout(300);await shot("combat-active");
   // Sin aniquilar la fase: se fuerzan los avisos de fin, crítico y repetición limitada de la alarma.
   await p.evaluate(()=>{const a=Nucleo.app.companion,e=Nucleo.app.engine;e.cancelLith();a.clear();a.event("lithEnd",null,e.s);});await p.waitForTimeout(300);await shot("combat-end");
   await p.evaluate(()=>{const a=Nucleo.app.companion,e=Nucleo.app.engine;a.clear();e.s.hp=20;a.event("critical",null,e.s);});await p.waitForTimeout(300);await shot("combat-critical");
   const second=await p.evaluate(()=>{const a=Nucleo.app.companion,e=Nucleo.app.engine;a.clear();a.cooldowns.clear();a.event("critical",null,e.s);return a.current?.expression;});console.log(tag,"segunda alarma →",second);
   await p.evaluate(()=>{const e=Nucleo.app.engine;e.s.hp=100;Nucleo.app.companion.clear();});
   const status=await p.evaluate(()=>Nucleo.lithStatus());console.log(tag,"retratos:",JSON.stringify(status));
   await p.evaluate(()=>{const e=Nucleo.app.engine;e.queue=[];e.spawns=[];e.enemies=[];e.projectiles=[];e.update(1/120);});await p.waitForTimeout(300);await shot("shop");
   await p.locator("#buy-damage").click().catch(()=>{});await p.waitForTimeout(250);await shot("shop-bought");
   await p.evaluate(()=>{const e=Nucleo.app.engine;e.s.mission.completed=true;e.s.phase="chapterEnd";Nucleo.app.engine.emit("chapterEnd",e.s);Nucleo.app.engine.emit("phase","chapterEnd");});await shot("victory");
   await c.close();
  }
  console.log("Errores:",JSON.stringify(errors));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
