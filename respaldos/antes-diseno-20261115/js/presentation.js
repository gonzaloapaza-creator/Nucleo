/* Escenarios y arreglos originales; extensión de Canvas 2D y Web Audio, sin recursos externos. */
(() => {
  const N=window.Nucleo,W=N.WORLD,T=Math.PI*2,R=N.Renderer.prototype;
  const stage=R.stage,enemy=R.enemy,core=R.core;
  N.SCENES=[
    null,{floor:"#243f59",light:"#46c7ff"},{floor:"#b6dce4",light:"#a5e3f0"},
    {floor:"#58417e",light:"#af93ff"},{floor:"#603524",light:"#ffad52"},{floor:"#544633",light:"#f4cd92"}
  ];
  R.decorateScenario=function(c,id,b){
    const p=N.SCENES[id];c.save();
    c.fillStyle=p.floor;c.globalAlpha=id===2?.14:.075;c.fillRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);c.globalAlpha=1;
    for(let i=0;i<8;i++){
      const a=i*T/8+Math.PI/8,x=W.cx+Math.cos(a)*355,y=W.cy+Math.sin(a)*355;
      c.save();c.translate(x,y);c.rotate(a);c.fillStyle="#0c1520";c.strokeStyle=p.light;c.lineWidth=1;
      c.shadowColor="#000";c.shadowBlur=9;c.shadowOffsetY=5;
      if(id===2){c.fillStyle="#334953";c.fillRect(-13,-33,26,66);c.shadowBlur=0;c.strokeStyle="#6e8c98";c.strokeRect(-13,-33,26,66);c.fillStyle="#90c4cf";for(let k=-22;k<24;k+=11)c.fillRect(-8,k,16,4);}
      else if(id===3){c.fillRect(-12,-30,24,60);c.shadowBlur=0;c.strokeStyle="#8b78ba";c.beginPath();c.moveTo(-25,-20);c.lineTo(20,0);c.lineTo(-25,20);c.stroke();c.fillStyle="#47396f";c.fillRect(-8,-12,14,24);c.strokeStyle="#b19cfc";c.strokeRect(-8,-12,14,24);}
      else if(id===4){c.fillStyle="#39231d";c.fillRect(-22,-30,44,60);c.shadowBlur=0;c.fillStyle="#a05e2c";c.fillRect(-11,-22,7,44);c.fillStyle="#d18a3e";c.globalAlpha=.4;c.fillRect(-9,-20,3,40);}
      else if(id===5){c.fillStyle="#302b29";c.beginPath();c.moveTo(-26,-20);c.lineTo(17,-30);c.lineTo(24,17);c.lineTo(-15,28);c.closePath();c.fill();c.shadowBlur=0;c.strokeStyle="#706151";c.stroke();c.beginPath();c.moveTo(-8,-15);c.lineTo(8,8);c.lineTo(-6,16);c.stroke();}
      else {c.fillRect(-13,-24,26,48);c.shadowBlur=0;c.globalAlpha=.3;c.strokeRect(-13,-24,26,48);}
      c.restore();
    }
    if(id===5){const g=c.createLinearGradient(0,b.y0,0,b.y1);g.addColorStop(0,"rgba(243,179,107,.18)");g.addColorStop(.45,"rgba(180,133,98,.025)");g.addColorStop(1,"rgba(0,0,0,.08)");c.fillStyle=g;c.fillRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);}
    c.restore();
  };
  R.stage=function(engine,t,dt){
    stage.call(this,engine,t,dt);const s=engine.s,m=s.mission,c=this.ctx;if(s.playlist!=="campaign"||!m)return;
    c.save();
    if(s.chapter===2){
      const x=W.cx+100,y=W.cy+48;c.strokeStyle="#426477";c.lineWidth=8;c.beginPath();c.moveTo(W.cx+47,W.cy+22);c.lineTo(x,y);c.stroke();
      this.shadow(x,y,24);c.fillStyle=this.metal(x,y-24,x,y+24,"#7596a2","#1b303c");this.rrect(x-20,y-20,40,40,7);c.fill();c.strokeStyle="#c1e8ee";c.lineWidth=1;c.stroke();
      c.fillStyle="#122631";for(let i=-12;i<15;i+=7)c.fillRect(x-13,y+i,26,3);
      c.lineWidth=3;c.strokeStyle=m.auxHp<35?"#ff526b":"#70dce8";c.beginPath();c.arc(x,y,24,-Math.PI/2,-Math.PI/2+T*m.auxHp/m.auxMaxHp);c.stroke();
      c.font="bold 10px Segoe UI";c.textAlign="center";c.fillStyle="#d9f7ff";c.fillText("C-02 · "+Math.ceil(m.auxHp)+"%",x,y+40);
      if(!this.reduced&&this.quality!=="low"){c.fillStyle="rgba(182,225,236,.07)";for(let i=0;i<4;i++){const a=i*T/4+.3;this.circle(W.cx+Math.cos(a)*324,W.cy+Math.sin(a)*324+Math.sin(t+i)*8,12+Math.sin(t*.8+i)*6,"rgba(182,225,236,.06)");}}
    }
    if(s.chapter===3){c.strokeStyle=m.blocked?"rgba(255,113,182,.2)":"rgba(178,149,255,.18)";c.lineWidth=1;c.setLineDash([5,13]);c.beginPath();c.arc(W.cx,W.cy,275,this.reduced?0:t*.1,(this.reduced?0:t*.1)+T);c.stroke();c.setLineDash([]);}
    if(s.chapter===4){
      for(let i=0;i<3;i++){const a=-Math.PI/2+i*T/3,x=W.cx+Math.cos(a)*145,y=W.cy+Math.sin(a)*145,on=i<m.links;
        c.strokeStyle=on?"rgba(70,199,255,.6)":"rgba(255,173,82,.15)";c.lineWidth=3;c.beginPath();c.moveTo(W.cx+Math.cos(a)*70,W.cy+Math.sin(a)*70);c.lineTo(x,y);c.stroke();
        c.fillStyle=on?"#1c5270":"#332b22";c.fillRect(x-14,y-11,28,22);c.strokeStyle=on?"#46c7ff":"#8a6240";c.strokeRect(x-14,y-11,28,22);
        c.font="bold 10px Segoe UI";c.textAlign="center";c.fillStyle=on?"#b6f0ff":"#e0b788";c.fillText(String(i+1),x,y+4);
      }
    }
    if(s.chapter===5){c.font="10px Segoe UI";c.textAlign="center";c.fillStyle="#dfba80";c.fillText("CORREDOR DE EVACUACIÓN",W.cx,W.cy+309);const n=Math.floor(m.progress/10);for(let i=0;i<10;i++){c.fillStyle=i<n?"#aee6c1":"#423e36";c.fillRect(W.cx-69+i*14,W.cy+316,9,5);}}
    c.restore();
  };
  R.enemy=function(e,marked,t){enemy.call(this,e,marked,t);if(!e.jammer)return;const c=this.ctx;c.save();c.strokeStyle="#ff71ba";c.lineWidth=2;this.circle(e.x,e.y,e.radius+9,"#ff71ba",false,2);for(let i=0;i<3;i++){const a=i*T/3+(this.reduced?0:t*.4);c.beginPath();c.moveTo(e.x+Math.cos(a)*e.radius,e.y+Math.sin(a)*e.radius);c.lineTo(e.x+Math.cos(a)*(e.radius+13),e.y+Math.sin(a)*(e.radius+13));c.stroke();this.circle(e.x+Math.cos(a)*(e.radius+13),e.y+Math.sin(a)*(e.radius+13),3,"#ffb3de");}c.restore();};
  R.core=function(s,t,dt,engine){core.call(this,s,t,dt,engine);const c=this.ctx;c.save();c.translate(W.cx,W.cy);
    if(s.levels.armor){for(let i=0;i<Math.min(8,s.levels.armor*2);i++){c.save();c.rotate(i*T/8);c.fillStyle=this.metal(0,-9,0,9,"#64798d","#1a2736");c.fillRect(52,-7,10,14);c.strokeStyle="#8fa5b8";c.lineWidth=.8;c.strokeRect(52,-7,10,14);c.restore();}}
    if(s.levels.pulse){c.strokeStyle="rgba(70,199,255,.6)";c.lineWidth=2;c.setLineDash([3,9]);c.beginPath();c.arc(0,0,72,0,T);c.stroke();c.setLineDash([]);}
    if(s.aura?.remaining>0||s.permanentAssist){c.strokeStyle="#8eeaff";c.lineWidth=1.8;c.setLineDash([8,5]);c.beginPath();c.arc(0,0,79,0,T);c.stroke();}
    c.restore();
  };
  const decoratedEnemy=R.enemy;
  R.enemy=function(e,marked,t){
    decoratedEnemy.call(this,e,marked,t);
    if(!e.controller||!(e.phaseGuard>0))return;
    const c=this.ctx;c.save();c.lineWidth=3;c.strokeStyle="#9ceaff";c.setLineDash([5,3]);c.beginPath();c.arc(e.x,e.y,e.radius+8,0,T);c.stroke();c.setLineDash([]);c.fillStyle="#b9edff";c.font="bold 9px Segoe UI";c.textAlign="center";c.fillText("BLINDAJE",e.x,e.y+e.radius+22);c.restore();
  };
  R.drawPreview=function(canvas,state){
    const c=canvas.getContext("2d"),previous=this.ctx;c.clearRect(0,0,canvas.width,canvas.height);c.fillStyle="#0d1926";c.fillRect(0,0,canvas.width,canvas.height);
    c.save();c.translate(canvas.width/2,canvas.height/2+3);c.scale(.85,.85);c.translate(-W.cx,-W.cy);this.ctx=c;
    try{this.core({...state,phase:"shop",angle:-.25},0,0,{enemies:[]});}finally{this.ctx=previous;c.restore();}
  };

  N.MUSIC_PROFILES={
    menu:{title:"Última luz",bpm:72,len:12,chords:[0,8,3,7],lead:[12,null,7,null,10,null,3,null,7,null,2,null],bass:[0,6],kick:[0],snare:[],hat:[3,9],wave:"sine"},
    shop:{title:"Entre circuitos",bpm:94,len:16,chords:[0,5,10,7],lead:[0,null,7,10,null,14,null,7,3,null,10,null,7,2,null,5],bass:[0,3,8,11,14],kick:[0,7,10],snare:[4,12],hat:[2,6,9,14],wave:"triangle"},
    combat:{title:"Protocolo activo",bpm:114,len:16,chords:[0,0,8,10],lead:[0,7,12,7,3,10,15,10,0,7,14,7,5,12,17,12],bass:[0,4,6,8,12,14],kick:[0,6,8,14],snare:[4,12],hat:[0,2,4,6,8,10,12,14],wave:"triangle"},
    advanced:{title:"Cerco",bpm:102,len:12,chords:[0,1,0,7],lead:[0,null,1,7,null,12,0,null,13,7,null,1],bass:[0,3,6,8,9],kick:[0,5,6,10],snare:[3,9],hat:[1,2,4,7,8,11],wave:"sawtooth"},
    boss:{title:"Centinela",bpm:128,len:16,chords:[0,6,1,7],lead:[0,7,1,12,6,0,7,1,12,6,0,7,1,12,6,13],bass:[0,2,5,8,10,13,15],kick:[0,3,8,10,14],snare:[4,12],hat:[0,2,3,6,8,10,11,14],wave:"square"},
    victory:{title:"Amanecer",bpm:84,len:16,chords:[0,7,9,5],lead:[12,null,16,19,null,14,16,null,11,null,14,19,null,16,12,null],bass:[0,6,8,14],kick:[0,8],snare:[12],hat:[2,6,10,14],wave:"sine",major:true}
  };
  const A=N.AudioEngine.prototype,apply=A.apply,hz=n=>440*Math.pow(2,(n-69)/12);
  A.setContext=function(s){this.chapter=s.playlist==="campaign"?s.chapter:1;};
  A.duckVoice=function(on){this.voiceDucked=!!on;this.apply();};
  A.apply=function(){
    apply.call(this);if(!this.ctx)return;const t=this.ctx.currentTime,duck=this.voiceDucked?.28:1;
    this.music.gain.setTargetAtTime(this.p.music/100*.38*duck*(this.mood==="paused"?.2:1),t,.18);
    this.ambient.gain.setTargetAtTime((this.p.ambient??45)/100*(this.voiceDucked?.35:.65)*(this.mood==="paused"?.2:1),t,.3);
  };
  A.setMood=function(mood){
    if(this.mood===mood)return;
    const paused=this.mood==="paused";this.mood=mood;this.pendingScore=mood;
    if(this.ctx&&paused)this.nextNote=this.ctx.currentTime+.05;this.apply();
  };
  A.schedule=function(){
    if(!this.ctx||this.ctx.state!=="running"||!this.p.sound||this.mood==="paused"||document.hidden)return;
    const c=this.ctx,t=c.currentTime;
    if(!this.layers){this.layers={};for(const name of ["base","rhythm","tension"]){const g=c.createGain();g.connect(this.music);this.layers[name]=g;}}
    const active=this.mood==="combat"||this.mood==="advanced"||this.mood==="boss";
    this.layers.base.gain.setTargetAtTime(.9,t,.6);this.layers.rhythm.gain.setTargetAtTime(active?.7:this.mood==="shop"?.28:.15,t,.7);
    this.layers.tension.gain.setTargetAtTime(this.mood==="boss"?.8:this.mood==="advanced"?.5:active?.15:.01,t,.8);
    if(this.nextNote<t-.3)this.nextNote=t+.04;
    let guard=0;
    while(this.nextNote<t+.18&&guard++<12){
      let p=N.MUSIC_PROFILES[this.scoreMood||"menu"];
      if(this.step%p.len===0&&this.mood!=="paused"){this.scoreMood=N.MUSIC_PROFILES[this.mood]?this.mood:"menu";p=N.MUSIC_PROFILES[this.scoreMood];}
      const i=this.step%p.len,bar=Math.floor(this.step/p.len),duration=60/p.bpm/(p.len===12?3:4),time=this.nextNote;
      const transpose=[0,0,2,-2,5,0][this.chapter||1],root=45+transpose+p.chords[bar%4];
      const play=(freq,d,opts,layer="base")=>{const bus=this.music;this.music=this.layers[layer];try{this.voice(freq,d,{...opts,bus:"music",time});}finally{this.music=bus;}};
      if(i===0)for(const n of [0,p.major?4:3,7])play(hz(root+n),duration*p.len*.85,{gain:.026,attack:.12,type:"sine"});
      if(p.bass.includes(i))play(hz(root-12),duration*1.8,{gain:.12,type:"triangle"});
      if(p.lead[i]!==null&&(this.scoreMood!=="menu"||bar%2===0))play(hz(root+12+p.lead[i]+(this.chapter===3&&i%4===2?-12:0)),duration*.8,{gain:p.wave==="sine"?.045:.03,type:p.wave});
      if(p.kick.includes(i))play(110,.16,{end:37,gain:.24},"rhythm");
      if(p.snare.includes(i))play(0,.12,{noise:true,filterType:"bandpass",filter:1600,filterEnd:700,gain:.08},"rhythm");
      if(p.hat.includes(i))play(0,.035,{noise:true,filterType:"highpass",filter:6500,gain:.024},"rhythm");
      if(i%3===0)play(hz(root+24+[0,7,12,1][bar%4]),duration*.4,{type:"triangle",gain:.035},"tension");
      this.nextNote+=duration*(this.scoreMood==="shop"?(i%2?.9:1.1):1);this.step++;
    }
  };
})();

