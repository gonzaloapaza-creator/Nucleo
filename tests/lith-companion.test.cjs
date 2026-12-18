const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");let count=0;
function test(name,fn){fn();count++;console.log("✓ "+name);}
function setup(speech){
 const messages=[],ducks=[],audio={ctx:{state:"running"},effect(){},duckVoice:x=>ducks.push(x)};
 const context={window:{speechSynthesis:speech,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}},document:{addEventListener(){}},console};
 vm.createContext(context);for(const f of ["config","campaign","lith-companion"])vm.runInContext(fs.readFileSync(path.join(root,"js",f+".js"),"utf8"),context);
 const N=context.window.Nucleo,p={sound:true,master:80,voice:75,lithVoice:true,advice:"normal"},a=new N.LithCompanion(p,audio,(text,state)=>messages.push({text,state}));
 const state={phase:"combat",chapter:1,hp:100,maxHp:100,lith:{state:"ready",remaining:0},mission:{blocked:false}};
 return {a,p,state,messages,ducks};
}
test("Sin voz disponible conserva subtítulos y se libera sin bloquear",()=>{const {a,state,messages}=setup();a.event("lithReady",null,state);assert.equal(messages[0].text,"Asistencia lista.");for(let i=0;i<10;i++)a.update(1,state);assert.equal(a.current,null);assert.equal(messages.at(-1).text,"");});
test("Cola limitada, prioridades, enfriamiento y consejos caducados",()=>{const {a,state}=setup();a.say("long","Mensaje inicial",50);for(let i=0;i<12;i++)a.say("message"+i,"Consejo",i);assert(a.queue.length<=4);a.event("critical",null,{...state,hp:10});assert.equal(a.current.key,"critical");a.event("critical",null,{...state,hp:10});assert(!a.queue.some(m=>m.key==="critical"));for(let i=0;i<15;i++)a.update(1,state);assert.equal(a.queue.length,0);});
test("Descarta aviso de interferencia cuando ya no es válido",()=>{const {a,state,messages}=setup();a.say("first","Mensaje de espera",90);a.event("jammerActive",null,{...state,mission:{blocked:true}});for(let i=0;i<8;i++)a.update(1,state);assert(!messages.some(m=>m.text.includes("Interferidor")));});
test("Pausa congela subtítulos y no deja cola o mensaje atascado al limpiar",()=>{const {a,state,messages}=setup();a.event("lithReady",null,state);const before=a.current.left;a.pause(true);a.update(10,state);assert.equal(a.current.left,before);a.clear();assert.equal(a.current,null);assert.equal(a.queue.length,0);assert.equal(messages.at(-1).text,"");});
test("Selecciona voz española local, una intervención a la vez y restaura mezcla",()=>{
 let current=null,speaks=0,pauses=0,resumes=0;
 const speech={getVoices:()=>[{lang:"es-ES",localService:false,name:"Online"},{lang:"en-US",localService:true},{lang:"es-BO",localService:true,name:"Local"}],addEventListener(){},speak(u){current=u;speaks++;u.onstart();},pause(){pauses++;},resume(){resumes++;},cancel(){}};
 const {a,state,ducks}=setup(speech);assert.equal(a.voice.name,"Local");a.event("lithReady",null,state);a.say("other","Segundo mensaje",80);assert.equal(speaks,1);assert(Math.abs(current.volume-.6)<1e-9);a.pause(true);a.pause(false);assert.equal(pauses,1);assert.equal(resumes,1);current.onend();a.update(10,state);assert(ducks.includes(false));a.clear();assert.equal(a.utterance,null);
});
test("Fallo de síntesis y fin ausente restauran la mezcla",()=>{
 const speech={getVoices:()=>[{lang:"es-ES",localService:true}],addEventListener(){},speak(){throw Error("Unavailable");},cancel(){}};
 const {a,state,ducks}=setup(speech);assert.doesNotThrow(()=>a.event("lithReady",null,state));assert.equal(a.speaking,false);assert.equal(ducks.at(-1),false);
 speech.speak=()=>{};a.say("retry","Nueva intervención",95);for(let i=0;i<20;i++)a.update(1,state);assert.equal(a.speaking,false);assert.equal(ducks.at(-1),false);
});
test("Consejos mínimos conservan información crítica y silencio general evita hablar",()=>{
 let speaks=0;const speech={getVoices:()=>[{lang:"es-ES",localService:true}],addEventListener(){},speak(){speaks++;},cancel(){}};
 const {a,p,state,messages}=setup(speech);p.advice="minimal";a.event("heal",null,state);assert.equal(messages.length,0);p.sound=false;a.event("critical",null,state);assert.equal(speaks,0);assert(messages.length>0);
});
console.log(count+" pruebas de compañera/voz correctas.");


