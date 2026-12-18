/* Genera assets/LITH/web/*.webp: copias alineadas y reducidas de los retratos originales.
   Los originales están en fuente-arte/ (no se publican) y no se modifican. Requiere Playwright y Edge/Chromium (solo desarrollo).
   Uso: node tools/build-lith-portraits.cjs [--check]  (--check genera además una superposición para revisar el encuadre). */
const {chromium}=require("playwright"),path=require("node:path"),fs=require("node:fs"),http=require("node:http");
const root=path.resolve(__dirname,".."),dir=path.join(root,"fuente-arte"),out=path.join(root,"assets","LITH","web");
const OUT_W=480,OUT_H=525; // Misma proporción que los originales 1199×1312.
// Los dos retratos cuadrados (1254×1254) tienen la cara algo más pequeña y centrada: se escalan y desplazan para alinear ojos y hombros.
const SQUARE={scale:1.1,dx:-34,dy:-21};
const MAP=[
 ["lith-base.webp","Retrato chibi de LITH con sonrisa serena.png"],
 ["lith-talk.webp","Androide chibi hablando con brillo rojo.png"],
 ["lith-focus.webp","Androide táctica con auriculares rojos.png"],
 ["lith-command.webp","Androide táctica dando órdenes.png"],
 ["lith-worry.webp","Androida preocupada ante la alerta holográfica.png"],
 ["lith-alarm.webp","Alarma roja_ pánico cibernético.png"],
 ["lith-surprise.webp","Alerta en negro_ ¡sorpresa!.png"],
 ["lith-think.webp","LITH pensativa con signo de interrogación.png"],
 ["lith-idea.webp","Chica anime con idea brillante.png"],
 ["lith-cheer.webp","Chibi androide gamer celebrando con energía.png"],
 ["lith-peace.webp","Chibi cibernética con signo de paz.png"],
 ["lith-laugh.webp","LITH riendo con energía futurista.png"],
];
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{if(req.url==="/"){res.writeHead(200,{"Content-Type":"text/html"});res.end("<html><body></body></html>");return;}let buf=null;try{buf=fs.readFileSync(path.join(dir,decodeURIComponent(req.url.slice(1))));}catch{}if(!buf){res.writeHead(404).end();return;}res.writeHead(200,{"Content-Type":"image/png"});res.end(buf);});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port+"/";
 const browser=await chromium.launch({headless:true,executablePath:process.env.NUCLEO_BROWSER_PATH||"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"});
 try{
  const p=await browser.newPage();await p.goto(base);
  const render=async(file,blendWith=null)=>p.evaluate(async({src,src2,W,H,SQ})=>{
   const load=async s=>{const i=new Image();i.src=s;await i.decode();return i;};
   const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");x.fillStyle="#000";x.fillRect(0,0,W,H);x.imageSmoothingQuality="high";
   const draw=(img,alpha)=>{x.globalAlpha=alpha;const base=W/1199;if(img.width===img.height){const s=base*SQ.scale;x.drawImage(img,SQ.dx,SQ.dy,img.width*s,img.height*s);}else x.drawImage(img,0,0,img.width*base,img.height*base);};
   draw(await load(src),1);if(src2)draw(await load(src2),.5);
   return c.toDataURL("image/webp",.86).split(",")[1];
  },{src:base+encodeURIComponent(file),src2:blendWith?base+encodeURIComponent(blendWith):null,W:OUT_W,H:OUT_H,SQ:SQUARE});
  for(const [name,file] of MAP){fs.writeFileSync(path.join(out,name),Buffer.from(await render(file),"base64"));console.log("✓ "+name+" ← "+file);}
  if(process.argv.includes("--check")){fs.writeFileSync(path.join(root,"test-results","lith-align-check.webp"),Buffer.from(await render(MAP[0][1],MAP[2][1]),"base64"));console.log("Superposición: test-results/lith-align-check.png");}
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
