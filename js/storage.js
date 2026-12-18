/* Persistencia v5. Slots independientes; las claves clásicas v4 nunca se eliminan.
   Renombrado aura -> lith (v5.1): las claves nucleo-v5-* y nucleo-v4-preferences no cambian. Al leer,
   el campo "aura" del estado y la preferencia "auraVoice" se traducen a "lith" y "lithVoice"; al guardar
   se escribe el nombre nuevo. Ver tests/storage.test.cjs y tests/fixtures/guardado-v5-aura.json. */
(() => {
  const N = window.Nucleo, V5 = "nucleo-v5-", OLD = "nucleo-v4-";
  const clone = x => JSON.parse(JSON.stringify(x));
  const object = x => x && typeof x === "object" && !Array.isArray(x);
  const num = (x,min=0,max=1e15) => typeof x === "number" && Number.isFinite(x) && x >= min && x <= max;
  const upgradeState = s => { if(object(s)&&!Object.hasOwn(s,"lith")&&object(s.aura)){s.lith=s.aura;delete s.aura;} return s; };
  const readKey = (key,fallback=null) => { try { const text=localStorage.getItem(key); if(text?.length>2000000)return fallback; return JSON.parse(text)??fallback; } catch { return fallback; } };
  const writeKey = (key,value) => { try { localStorage.setItem(key,JSON.stringify(value)); return true; } catch { return false; } };
  const removeKey = key => { try { localStorage.removeItem(key); return true; } catch { return false; } };
  const defaults = { mode:"normal",auto:false,permanentAssist:false,priority:"danger",sound:true,master:80,music:28,sfx:65,ambient:45,voice:75,lithVoice:true,advice:"normal",holdFire:false,quality:"auto",motion:"system",shake:true,flashes:true,particles:true,reticle:true,leftHanded:false,touchStick:true,wakeLock:true,tutorialSeen:false };
  function preferences() {
    const p={...defaults}; let raw=readKey(OLD+"preferences");
    if(!object(raw)) { const old=readKey("nucleo-preferences-v1"); raw=object(old)?{...old,sfx:old.volume}:{}; }
    if(typeof raw.lithVoice!=="boolean"&&typeof raw.auraVoice==="boolean")raw={...raw,lithVoice:raw.auraVoice};
    for(const k of Object.keys(defaults)) {
      if(typeof defaults[k]==="boolean" && typeof raw[k]==="boolean")p[k]=raw[k];
    }
    p.auto=false;
    for(const k of ["master","music","sfx","ambient","voice"])if(num(raw[k],-1e10,1e10))p[k]=N.clamp(raw[k],0,100);
    for(const [k,values] of Object.entries({mode:Object.keys(N.MODES),priority:["danger","near","weak"],quality:["auto","high","medium","low"],motion:["system","reduce","full"],advice:["normal","minimal"]}))if(values.includes(raw[k]))p[k]=raw[k];
    return p;
  }
  function validState(s,legacy=false) {
    if(!object(s)||!Object.hasOwn(N.MODES,s.mode)||!Number.isInteger(s.wave)||!num(s.wave,legacy?1:0,10000)||!num(s.hp,.001,1e12)||!num(s.maxHp,100,1e12)||s.hp>s.maxHp||!num(s.coins)||!num(s.score))return false;
    if(!object(s.levels)||!object(s.relics)||!N.UPGRADES.every(u=>Number.isInteger(s.levels[u.id])&&num(s.levels[u.id],0,120))||!Object.keys(N.RELICS).every(k=>Number.isInteger(s.relics[k])&&num(s.relics[k],0,3)))return false;
    for(const k of ["kills","elapsed","pulseTimer","shieldTimer","waveKills","waveBonus","bossKills","shots","damageDealt"])if(!num(s[k]))return false;
    if(!object(s.damageTaken)||!Object.entries(s.damageTaken).every(([k,v])=>Object.hasOwn(N.ENEMIES,k)&&num(v)))return false;
    if(!Array.isArray(s.relicOptions)||s.relicOptions.length>5||!s.relicOptions.every(k=>Object.hasOwn(N.RELICS,k))||s.pendingRelic&&!s.relicOptions.length)return false;
    if(legacy)return true;
    if(!["campaign","survival"].includes(s.playlist)||s.replay!==false||typeof s.assisted!=="boolean"||typeof s.permanentAssist!=="boolean"||s.permanentAssist&&!s.assisted)return false;
    const a=s.lith;
    if(!object(a)||!num(a.charge,0,100)||!num(a.remaining,0,8)||!["ready","active","charging"].includes(a.state)||a.remaining>0&&a.state!=="active"||a.state==="ready"&&a.charge<99.99999)return false;
    if(!["menu","shop","chapterEnd"].includes(s.phase))return false;
    if(s.playlist==="campaign"){
      const m=s.mission;
      if(!Number.isInteger(s.chapter)||!num(s.chapter,1,5)||!Number.isInteger(s.stage)||!num(s.stage,0,3)||!object(m))return false;
      if(s.wave!==(s.chapter-1)*3+s.stage||m.phase!==Math.max(1,s.stage))return false;
      if(!num(m.progress,0,100)||!num(m.auxHp,.001,100)||m.auxMaxHp!==100||!num(m.elapsed)||!Number.isInteger(m.links)||!num(m.links,0,3)||typeof m.completed!=="boolean"||typeof m.bossDefeated!=="boolean"||typeof m.blocked!=="boolean")return false;
      if(s.phase==="chapterEnd"&&(!m.completed||s.stage!==3||m.progress!==100))return false;
      if(s.phase==="menu"&&s.stage!==0)return false;
      if(s.phase==="shop"&&!(s.stage>0&&s.stage<3||s.stage===3&&m.completed))return false;
    } else if(s.phase!=="shop") return false;
    return true;
  }
  function migrate() {
    if(readKey(V5+"migrated")===true)return;
    const raw=readKey(OLD+"checkpoint");
    if(raw?.version===4&&validState(raw.state,true)&&!readKey(V5+"survival-checkpoint")) {
      const s=clone(raw.state); Object.assign(s,{playlist:"survival",chapter:1,stage:0,replay:false,assisted:false,permanentAssist:false,auto:false,lith:{charge:100,remaining:0,state:"ready",warned:false},phase:"shop",classicOrigin:true});
      if(!writeKey(V5+"survival-checkpoint",{version:5,state:s,savedAt:new Date().toISOString()}))return;
    }
    writeKey(V5+"migrated",true);
  }
  function checkpoint(playlist="survival") {
    migrate();
    if(!["campaign","survival"].includes(playlist))return null;
    const cp=readKey(V5+playlist+"-checkpoint");
    if(object(cp))upgradeState(cp.state);
    return cp?.version===5&&cp.state?.playlist===playlist&&validState(cp.state)&&(playlist!=="campaign"||cp.state.chapter<=progress().unlocked)?cp:null;
  }
  function legacyCheckpoint() {
    const cp=readKey(OLD+"checkpoint");
    if(cp?.version!==4||!validState(cp.state,true))return null;
    const state=clone(cp.state);
    Object.assign(state,{playlist:"survival",chapter:1,stage:0,replay:false,assisted:false,permanentAssist:false,auto:false,lith:{charge:100,remaining:0,state:"ready",warned:false},phase:"shop",classicOrigin:true});
    return {version:5,state,savedAt:cp.savedAt};
  }
  function progress() {
    const raw=readKey(V5+"progress",{}), completed=[];
    for(let i=1;i<=5 && Array.isArray(raw.completed)&&raw.completed.includes(i);i++)completed.push(i);
    return {completed,unlocked:Math.min(5,completed.length+1),finished:completed.length===5};
  }
  function records(playlist="survival",assisted=false) {
    const r=readKey(V5+playlist+"-records-"+(assisted?"assisted":"standard"),{}),safe={};
    for(const k of Object.keys(N.MODES))safe[k]=num(r?.[k])?r[k]:0;
    return safe;
  }
  function validRow(r) { return object(r)&&num(r.score)&&num(r.wave,0,10000)&&Object.hasOwn(N.MODES,r.mode)&&(!r.chapter||num(r.chapter,1,5)); }
  function history() {
    const fresh=readKey(V5+"history",[]),old=readKey(OLD+"history",[]);
    return [...(Array.isArray(fresh)?fresh:[]).filter(validRow),...(Array.isArray(old)?old:[]).filter(validRow).map(r=>({...r,playlist:"survival",classic:true}))].slice(0,30);
  }
  const storage = {
    read:(k,f)=>readKey(OLD+k,f), write:(k,v)=>writeKey(OLD+k,v), remove:k=>removeKey(OLD+k),
    preferences,checkpoint,records,history,progress,legacyCheckpoint,
    classicRecords(){const r=readKey(OLD+"records",{}),continued=readKey(V5+"classic-records",{});return Object.fromEntries(Object.keys(N.MODES).map(k=>[k,Math.max(num(r?.[k])?r[k]:0,num(continued?.[k])?continued[k]:0)]));},
    removeCheckpoint(playlist="survival"){return removeKey(V5+playlist+"-checkpoint");},
    saveCheckpoint(s) {
      if(s.replay)return true;
      const state=clone(s);
      if(!validState(state))return false;
      const cp={version:5,state,savedAt:new Date().toISOString()};
      return writeKey(V5+s.playlist+"-checkpoint",cp);
    },
    completeChapter(s) {
      if(s.playlist!=="campaign"||s.replay||s.phase!=="chapterEnd"||!s.mission?.completed)return false;
      const p=progress();
      if(!Number.isInteger(s.chapter)||s.chapter<1||s.chapter>p.unlocked)return false;
      if(!p.completed.includes(s.chapter))p.completed.push(s.chapter);
      return writeKey(V5+"progress",{completed:p.completed});
    },
    finish(s) {
      if(s.replay)return {saved:true,isBest:false,best:0};
      const playlist=s.playlist||"survival",assisted=!!s.assisted,classic=!!s.classicOrigin,rs=classic?storage.classicRecords():records(playlist,assisted),isBest=s.score>rs[s.mode];
      const id=[s.runId||"legacy",s.chapter,s.wave,s.score,s.phase].join(":");
      const h=readKey(V5+"history",[]),fresh=Array.isArray(h)?h.filter(validRow):[];
      rs[s.mode]=Math.max(rs[s.mode],s.score);
      if(!fresh.some(r=>r.id===id))fresh.unshift({id,date:new Date().toISOString(),playlist,assisted,classic,chapter:s.chapter,wave:s.wave,mode:s.mode,score:s.score,kills:s.kills,time:s.elapsed,outcome:s.phase==="chapterEnd"?"completed":"defeat"});
      const a=writeKey(classic?V5+"classic-records":V5+playlist+"-records-"+(assisted?"assisted":"standard"),rs),b=writeKey(V5+"history",fresh.slice(0,30));
      const c=playlist==="survival"?storage.removeCheckpoint("survival"):true;
      return {saved:a&&b&&c,isBest,best:rs[s.mode]};
    }
  };
  N.storage=storage;
})();

