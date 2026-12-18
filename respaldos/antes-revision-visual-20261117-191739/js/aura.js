/* Compañera local: cola priorizada, subtítulos y voz española local opcional. */
(() => {
  const N=window.Nucleo;
  class AuraCompanion {
    constructor(prefs,audio,onMessage=()=>{}) {
      this.p=prefs;this.audio=audio;this.notify=onMessage;this.queue=[];this.current=null;this.clock=0;this.cooldowns=new Map();this.paused=false;this.voice=null;this.utterance=null;this.speaking=false;this.token=0;
      this.synth=window.speechSynthesis||null;
      this.selectVoice=()=>{try{this.voice=(this.synth?.getVoices?.()||[]).find(v=>v.localService===true&&/^es(?:[-_]|$)/i.test(v.lang))||null;}catch{this.voice=null;}};
      this.synth?.addEventListener?.("voiceschanged",this.selectVoice);this.selectVoice();
      if(typeof document!=="undefined")document.addEventListener("visibilitychange",()=>{if(document.hidden)this.pause(true);});
    }
    voiceStatus(){return this.voice?"Voz local disponible: "+this.voice.name+".":"Sin voz española local disponible: subtítulos y señal breve. El juego funciona sin voz.";}
    apply(){if(!this.p.auraVoice||!this.p.sound||this.p.voice===0)this.cancelSpeech();this.selectVoice();}
    say(key,text,priority=70,ttl=8,expression="talk") {
      if(!text||this.p.advice==="minimal"&&priority<70||(this.cooldowns.get(key)||0)>this.clock)return false;
      this.cooldowns.set(key,this.clock+8);
      this.queue=this.queue.filter(m=>m.key!==key&&m.expires>this.clock);
      this.queue.push({key,text,priority,expires:this.clock+ttl,expression});
      this.queue.sort((a,b)=>b.priority-a.priority);this.queue.length=Math.min(this.queue.length,N.AURA.queueLimit);
      if(priority>=95&&this.current&&this.current.priority<priority){this.cancelSpeech();this.current=null;}
      if(!this.current&&!this.paused)this.next();
      return true;
    }
    event(type,data,state) {
      const d=N.AURA_DIALOGUE[type];if(!d)return;
      const expression=N.lithExpression?N.lithExpression(type,data,this):"talk";
      if(type==="firstEnemy") {
        const texts={scout:"Explorador: avanza hacia el nodo.",fast:"Interceptor: prepara una aceleración.",tank:"El tanque protege a sus aliados. Busca un ángulo libre.",shooter:"Artillería: anuncia el disparo con una línea roja.",splitter:"El divisor deja dos fragmentos al caer.",support:state.chapter===3&&state.playlist==="campaign"?"Interferidor identificado. Busca las antenas rosas.":"El soporte puede reparar a sus aliados.",boss:state.chapter===5&&state.playlist==="campaign"?"Controlador final. Observa sus descargas anticipadas.":"Centinela detectado. Cambia de fase al perder blindaje."};
        this.say("first-"+data.type,texts[data.type]||d[0],65,8,expression);return;
      }
      const key=type;
      if((this.cooldowns.get(key)||0)>this.clock)return;
      const text=type==="chapterEnd"&&state.chapter===3?"Nos han respondido. Hay gente esperando esa energía.":d[0];
      if(this.say(key,text,d[1],type==="auraWarning"?3:7,expression))this.cooldowns.set(key,this.clock+d[2]);
    }
    next() {
      this.queue=this.queue.filter(m=>m.expires>this.clock);
      if(this.paused||this.current||!this.queue.length)return;
      const m=this.queue.shift();this.current={...m,left:Math.max(2.5,Math.min(7,m.text.length/19)),age:0};
      this.notify(m.text,m.priority>=90?"alert":"speaking",m.expression||"talk");
      this.audio.effect("ui");
      if(!this.voice||!this.synth||!window.SpeechSynthesisUtterance||!this.p.sound||!this.p.auraVoice||!this.p.voice||!this.audio.ctx||this.audio.ctx.state!=="running")return;
      try {
        const u=new window.SpeechSynthesisUtterance(m.text),token=++this.token;
        this.utterance=u;u.voice=this.voice;u.lang=this.voice.lang;u.rate=1.04;u.pitch=.94;u.volume=(this.p.voice/100)*(this.p.master/100);
        u.onstart=()=>{if(token===this.token){this.speaking=true;this.audio.duckVoice?.(true);}};
        const done=()=>{if(token!==this.token)return;this.speaking=false;this.utterance=null;this.audio.duckVoice?.(false);};
        u.onend=done;u.onerror=done;
        this.speaking=true;this.audio.duckVoice?.(true);this.synth.speak(u);
      }catch{this.cancelSpeech();}
    }
    valid(m,s) {
      if(m.key==="jammerActive")return !!s.mission?.blocked;
      if(m.key==="signalRestored")return !s.mission?.blocked;
      if(m.key==="auraReady")return s.aura.state==="ready";
      if(m.key==="auraActive")return s.aura.remaining>0;
      if(m.key==="auraWarning")return s.aura.remaining>0&&s.aura.remaining<=3;
      if(m.key==="auraEnd")return !s.aura.remaining;
      if(m.key==="critical")return s.hp/s.maxHp<.3;
      return true;
    }
    update(dt,s) {
      if(this.paused||!dt)return;
      this.clock+=dt;
      this.queue=this.queue.filter(m=>m.expires>this.clock&&this.valid(m,s));
      if(this.current){
        this.current.left-=dt;this.current.age+=dt;
        if(this.current.age>16)this.cancelSpeech();
        if(this.current.left<=0&&!this.speaking){this.current=null;this.notify("",s.aura.state==="charging"?"charging":"idle");}
      }
      this.next();
    }
    pause(paused=true){
      if(this.paused===paused)return;this.paused=paused;
      try {if(this.utterance){if(paused)this.synth?.pause?.();else this.synth?.resume?.();}}catch{this.cancelSpeech();}
      if(!paused)this.next();
    }
    cancelSpeech(){this.token++;if(this.utterance){try{this.synth?.cancel?.();}catch{}}this.utterance=null;this.speaking=false;this.audio.duckVoice?.(false);}
    clear(){this.cancelSpeech();this.queue=[];this.current=null;this.cooldowns.clear();this.paused=false;this.notify("","idle");}
  }
  N.AuraCompanion=AuraCompanion;
})();

