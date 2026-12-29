/* ===== TON: alles live erzeugt ===== */
const Ton = (() => {
  let ac=null, duck, haupt, menge, mengeF, musikG, stufe=0, takt=null; const o={ton:true,stimme:true};
  function an(){
    if (ac){ if (ac.state==='suspended') ac.resume().catch(()=>{}); return; }
    try{
      ac=new (window.AudioContext||window.webkitAudioContext)();
      haupt=ac.createGain(); haupt.gain.value=o.ton?.8:0;
      const k=ac.createDynamicsCompressor(); haupt.connect(k); k.connect(ac.destination);
      const n=rausch(4), q=ac.createBufferSource(); q.buffer=n; q.loop=true;
      mengeF=ac.createBiquadFilter(); mengeF.type='bandpass'; mengeF.frequency.value=480; mengeF.Q.value=.6;
      menge=ac.createGain(); menge.gain.value=0; q.connect(mengeF); mengeF.connect(menge); duck=ac.createGain(); menge.connect(duck); duck.connect(haupt); q.start();
      musikG=ac.createGain(); musikG.gain.value=.35; musikG.connect(haupt); rufG=ac.createGain(); rufG.gain.value=1.5; rufG.connect(haupt); hall=ac.createConvolver(); hallG=ac.createGain(); hall.connect(hallG); hallG.connect(haupt); ort(stufe);
    }catch(e){ ac=null; }
  }
  function rausch(s){ const b=ac.createBuffer(1,ac.sampleRate*s,ac.sampleRate), d=b.getChannelData(0); let l=0; for(let i=0;i<d.length;i++){ l=.96*l+.04*(Math.random()*2-1); d[i]=l*4*(.7+.3*Math.sin(i/ac.sampleRate*Math.PI*.5*4)); } return b; }
  let kurz; const kr=()=>kurz||(kurz=(()=>{const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;})());
  function ger(t,dauer,f,laut,typ='bandpass',q=1,ziel=haupt,anst=.005){
    const s=ac.createBufferSource(); s.buffer=kr(); const fi=ac.createBiquadFilter(); fi.type=typ; fi.frequency.value=f; fi.Q.value=q; const g=ac.createGain();
    g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(laut,t+anst); g.gain.exponentialRampToValueAtTime(.0001,t+dauer); s.connect(fi); fi.connect(g); g.connect(ziel); s.start(t,Math.random()*.2); s.stop(t+dauer+.05); return fi;
  }
  function ton(t,dauer,f,laut,typ='sine',ziel=haupt,f2){
    const s=ac.createOscillator(); s.type=typ; s.frequency.setValueAtTime(f,t); if(f2) s.frequency.exponentialRampToValueAtTime(f2,t+dauer); const g=ac.createGain();
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(laut,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+dauer); s.connect(g); g.connect(ziel); s.start(t); s.stop(t+dauer+.05);
  }
  const wenn = f => (...a)=>{ if(ac&&o.ton&&ac.state==='running') try{ f(ac.currentTime,...a); }catch(e){} };
  const einschlag = wenn(t=>{ ton(t,.09,190,.5,'sine',haupt,70); ger(t,.05,1400,.35); });
  const draht = wenn(t=>{ ton(t,.18,2300,.12,'triangle'); });
  const klick = wenn(t=>ton(t,.05,620,.08,'triangle'));
  const kauf = wenn(t=>{ [660,880,1320].forEach((f,i)=>ton(t+i*.07,.2,f,.12,'triangle')); });
  const puls = wenn(t=>{ ton(t,.12,62,.5,'sine',haupt,42); ton(t+.17,.1,55,.35,'sine',haupt,40); });
  const jubel = wenn((t,s=1)=>{ const d=1+s*1.6+stufe*.25; ger(t,d,900,.22*s+.05*stufe,'bandpass',.5,haupt,.15); ger(t,d*.8,1900,.1*s,'bandpass',.8,haupt,.2);
    for(let i=0;i<6+stufe*8*s;i++) ger(t+Math.random()*d*.8,.03,1100+Math.random()*900,.12*s,'bandpass',2);
    if(s>.7) for(let i=0;i<2+stufe;i++){ const a=t+.1+Math.random()*.6; ton(a,.35,1500+Math.random()*500,.03,'sine',haupt,2500); } });
  const raunen = wenn(t=>{ const f=ger(t,1.1,520,.2+.04*stufe,'bandpass',1.4,haupt,.12); f.frequency.exponentialRampToValueAtTime(260,t+1); });
  /* Ansager: aufgenommene Stimme, Nachhall wächst mit der Halle */
  let rufG, hall, hallG, stimme=null, hallFuer=-1, rufe=[];
  async function stimmeLaden(){ if(typeof ANSAGER==='undefined'||stimme) return; try{ const b=Uint8Array.from(atob(ANSAGER.mp3),c=>c.charCodeAt(0)).buffer, oc=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,22050); stimme=await new Promise((r,x)=>{ const p=oc.decodeAudioData(b,r,x); p?.catch?.(x); }); ANSAGER.mp3=''; }catch(e){ console.warn('Ansager nicht geladen',e); } }
  function hallBauen(){ if(hallFuer===stufe) return; hallFuer=stufe; const d=[.25,.6,1.1,1.8,2.8][stufe], n=ac.sampleRate*d|0, b=ac.createBuffer(2,n,ac.sampleRate); for(let c=0;c<2;c++){ const x=b.getChannelData(c); let l=0; for(let i=0;i<n;i++){ l=.55*l+.45*(Math.random()*2-1); x[i]=i<ac.sampleRate*.012?0:l*Math.pow(1-i/n,3); } } hall.buffer=b; hallG.gain.value=[.06,.13,.2,.27,.34][stufe]; }
  function ruf(...worte){                              // z. B. ruf('brauche',40)
    if(!ac||!o.ton||!o.stimme||!stimme||ac.state!=='running') return 0; rufe.forEach(q=>{try{q.stop()}catch(e){}}); rufe=[]; hallBauen(); let t=ac.currentTime+.03; const t0=t;
    for(const w of worte){ const m=ANSAGER.marken[w]; if(!m) continue; const q=ac.createBufferSource(); q.buffer=stimme; q.connect(rufG); q.connect(hall); q.start(t,Math.max(0,m[0]-.03),m[1]+.09); t+=m[1]+.02; rufe.push(q); }
    duck.gain.cancelScheduledValues(0); duck.gain.setTargetAtTime(.45,t0,.05); duck.gain.setTargetAtTime(1,t,.35); return t-t0; }
  function ort(s){ stufe=s; if(menge) menge.gain.setTargetAtTime([.05,.05,.08,.12,.17][s],ac.currentTime,.6); }
  function stille(v){ if(menge) menge.gain.setTargetAtTime([.05,.05,.08,.12,.17][stufe]*v,ac.currentTime,.25); }

  /* Einlaufmusik: kleine Stufen-Sequenzer */
  const N=n=>55*Math.pow(2,n/12);
  const STUECKE={
    rock:{bpm:132,kick:'x...x.x.x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',bass:[0,0,0,0,3,3,5,5],lead:[24,null,27,29,null,27,24,22],w:'sawtooth'},
    techno:{bpm:140,kick:'x...x...x...x...',snare:'....x.......x..x',hat:'..x...x...x...x.',bass:[0,0,0,12,0,0,10,7],lead:[24,24,31,24,34,24,31,27],w:'square'},
    hiphop:{bpm:92,kick:'x..x..x...x.....',snare:'....x.......x...',hat:'x.xxx.x.x.xxx.xx',bass:[0,0,-5,-5,-2,-2,0,3],lead:[24,null,null,22,24,null,19,null],w:'triangle'},
    schlager:{bpm:128,kick:'x...x...x...x...',snare:'..x...x...x...x.',hat:'..x...x...x...x.',bass:[0,7,0,7,5,12,7,2],lead:[24,28,31,28,29,33,31,26],w:'triangle'},
    synth:{bpm:112,kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',bass:[0,0,-4,-4,3,3,-2,-2],lead:[24,31,27,31,20,27,24,27],w:'sawtooth'},
    laendler:{bpm:168,kick:'x.....x.....',snare:'..x.x...x.x.',hat:'............',bass:[0,7,0,7,5,0,7,2],lead:[24,28,31,36,31,28,29,26],w:'square'}};
  // Melodien als [Midi-Note, Länge in Sechzehnteln], 0 = Pause; akk = Grundton je halbem Takt
  const V={kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'};
  const L=(t,l=4)=>t.trim().split(/\s+/).map(x=>{ const [n,d]=x.split(':'); return [+n,+(d||l)]; });
  const tellA='67:1 67:1 67:2 67:1 67:1 67:2 67:1 67:1 72:2 74:2 76:2 ';
  Object.assign(STUECKE,{
    ode:{...V,bpm:150,w:'sawtooth',akk:[36,36,43,43,36,36,43,43,36,36,43,43,36,36,43,36],mel:L('64 64 65 67 67 65 64 62 60 60 62 64 64:6 62:2 62:8 64 64 65 67 67 65 64 62 60 60 62 64 62:6 60:2 60:8')},
    berg:{...V,bpm:126,w:'square',akk:[33,33,35,34,33,33,36,36],mel:L('57 59 60 62 64 60 64:4 63 59 63:4 62 58 62:4 57 59 60 62 64 60 64 69 67 64 60 64 67:8',2)},
    tell:{...V,bpm:132,w:'square',akk:[36,36,36,43,36,36,36,36],mel:L(tellA+'67:1 67:1 67:2 67:1 67:1 72:2 76:1 76:1 74:2 71:2 67:2 '+tellA+'72:1 76:1 79:6 77:1 76:1 74:2 72:2 72:2')},
    cancan:{...V,bpm:150,w:'square',akk:[43,43,36,43,43,36,43,36],mel:L('62 65 64 62 67:4 67:4 67 69 64 65 62:4 62:4 62 65 64 62 60 72 71 69 67 65 64 62 60:8',2)},
    saints:{...V,bpm:200,w:'sawtooth',akk:Array(12).fill(36).concat([36,36,43,43,36,36,36,36,36,36,41,41,41,41,36,36,43,43,36,36]),mel:L('0 60 64 65 67:16 0 60 64 65 67:16 0 60 64 65 67:8 64:8 60:8 64:8 62:16 0 64 64 62 60:12 60 64:8 67:8 67 65:12 0:8 64 65 67:8 64:8 60:8 62:8 60:16')}});
  let lied=null, liedQ=null; const M=n=>440*Math.pow(2,(n-69)/12);
  function musik(id){
    musikAus(); if(!ac||!o.ton) return;
    if(id==='eigen'&&lied){ const n=ac.currentTime; musikG.gain.cancelScheduledValues(0); musikG.gain.setValueAtTime(.01,n); musikG.gain.linearRampToValueAtTime(.75,n+.25); liedQ=ac.createBufferSource(); liedQ.buffer=lied; liedQ.connect(musikG); liedQ.start(); return; }
    const s=STUECKE[id]||STUECKE.rock, noten={}; let ml=0; if(s.mel) for(const [n,d] of s.mel){ if(n) noten[ml]=[n,d]; ml+=d; } const len=s.kick.length, st=60/s.bpm/4; let i=0,t=ac.currentTime+.08;
    musikG.gain.cancelScheduledValues(0); musikG.gain.setValueAtTime(.35,ac.currentTime);
    takt=setInterval(()=>{ if(!ac||ac.state!=='running') return; if(t<ac.currentTime) t=ac.currentTime+.05;
      while(t<ac.currentTime+.25){ const k=i%len, vi=Math.floor(i/2), b=Math.floor(i/(len/2));
        if(s.kick[k]==='x') ton(t,.16,130,.9,'sine',musikG,42); if(s.snare[k]==='x') ger(t,.14,1800,.45,'highpass',.7,musikG); if(s.hat[k]==='x') ger(t,.04,7000,.16,'highpass',1,musikG);
        if(s.mel){ const q=i%ml, x=noten[q]; if(i%2===0) ton(t,st*1.8,M(s.akk[Math.floor(q/8)%s.akk.length]+(i%4?12:0)),.32,'sawtooth',musikG); if(x){ ton(t,st*x[1]*1.05,M(x[0]+12),.2,s.w,musikG); ton(t,st*x[1]*1.05,M(x[0]),.12,'sawtooth',musikG); } i++; t+=st; continue; }
        if(i%2===0) ton(t,st*1.8,N(s.bass[b%8]+12),.3,'sawtooth',musikG);
        if(i%2===0){ const l=s.lead[vi%8]; if(l!==null) ton(t,st*1.9,N(l+12),.13,s.w,musikG); }
        i++; t+=st; } },60);
  }
  async function liedLaden(daten,start){       // schneidet 25 Sekunden ab «start» heraus, damit wenig Speicher belegt wird
    const oc=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,44100,44100), b=await new Promise((r,x)=>{ const p=oc.decodeAudioData(daten.slice(0),r,x); p?.catch?.(x); });
    const a=Math.floor(Math.min(start,Math.max(0,b.duration-5))*b.sampleRate), n=Math.min(b.length-a,25*b.sampleRate|0), k=oc.createBuffer(b.numberOfChannels,n,b.sampleRate);
    for(let c=0;c<b.numberOfChannels;c++){ const d=b.getChannelData(c).slice(a,a+n), f=Math.min(n,b.sampleRate); for(let i=0;i<f;i++) d[n-1-i]*=i/f; k.copyToChannel(d,c); } lied=k; return b.duration; }
  function musikAus(){ if(liedQ){ const q=liedQ; liedQ=null; musikG.gain.cancelScheduledValues(0); musikG.gain.setTargetAtTime(.0001,ac.currentTime,.2); setTimeout(()=>{try{q.stop()}catch(e){}},900); } if(takt){ clearInterval(takt); takt=null; if(musikG) musikG.gain.setTargetAtTime(0.0001,ac.currentTime,.3); } }
  function setze(x){ Object.assign(o,x); if(haupt) haupt.gain.value=o.ton?.8:0; if(!o.ton){ musikAus(); rufe.forEach(q=>{try{q.stop()}catch(e){}}); } }
  return {ruf,stimmeLaden,hatStimme:()=>!!stimme,STUECKE,liedLaden,hatLied:()=>!!lied,an,ort,stille,einschlag,draht,klick,kauf,puls,jubel,raunen,musik,musikAus,setze};
})();
