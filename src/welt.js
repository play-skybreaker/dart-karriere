/* ===== 3D-WELT ===== Massstab: 1 Einheit = 10 cm, Board-Mitte auf 17,3 (1,73 m), Abwurflinie bei z = 23,7 */
const Welt = (() => {
  const T=THREE, BY=17.3, OCHE=23.7;
  let ren, szene, cam, W=1, H=1, ort=null, stufe=-1, spot, hemi, warm, dpr=1, qual='auto';
  const uT={value:0}, uC={value:0}; let jubelZiel=0;
  const waits=new Set(); let warp=1, letzte=0, bilder=0, zeitSumme=0;
  const ziel={p:new T.Vector3(0,17,40),l:new T.Vector3(0,17,0),fov:35,sx:0,sy:0,k:5}, ist={p:new T.Vector3(0,17,40),l:new T.Vector3(0,17,0),fov:35,sx:0,sy:0};
  const C=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t; };
  const M=(farbe,o={})=>new T.MeshStandardMaterial({color:farbe,roughness:.8,...o});
  const L=(farbe,o={})=>new T.MeshLambertMaterial({color:farbe,...o});
  const mesh=(g,m,x=0,y=0,z=0)=>{ const a=new T.Mesh(g,m); a.position.set(x,y,z); return a; };
  const box=(w,h,d,m,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z);

  function start(canvas){
    ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    ren.shadowMap.enabled=true; ren.shadowMap.type=T.PCFSoftShadowMap; ren.toneMapping=T.ACESFilmicToneMapping; ren.toneMappingExposure=1.08;
    szene=new T.Scene(); cam=new T.PerspectiveCamera(35,1,.3,420);
    hemi=new T.HemisphereLight('#fff1d8','#3a2a1c',.9); szene.add(hemi);
    spot=new T.SpotLight('#fff3df',900,70,.36,.5,1.6); spot.position.set(3.5,30,25); spot.target.position.set(0,BY-1,0); spot.castShadow=true; spot.shadow.mapSize.set(1024,1024); spot.shadow.camera.near=8; spot.shadow.camera.far=45; spot.shadow.bias=-.0006; szene.add(spot,spot.target);
    const vorn=new T.DirectionalLight('#fff0dc',1.5); vorn.position.set(-6,14,-20); szene.add(vorn); warm=new T.PointLight('#ffb765',500,90,1.5); warm.position.set(0,27,38); szene.add(warm);
    baueBoard(); baueKreuz(); baueKonfetti(); groesse(); addEventListener('resize',groesse); requestAnimationFrame(bild);
  }
  function groesse(){ W=innerWidth; H=innerHeight; dpr=Math.min(devicePixelRatio||1,qual==='tief'?1:2); ren.setPixelRatio(dpr); ren.setSize(W,H,false); cam.aspect=W/H; if(api.beiGroesse) api.beiGroesse(); }

  /* --- Zeit: alles Warten läuft über die Bildschleife, damit Überspringen und Zeitlupe überall greifen --- */
  function warte(ms){ return new Promise(r=>waits.add({t:ms/1000,r})); }
  function lauf(ms,fn){ return new Promise(r=>waits.add({t:ms/1000,d:ms/1000,fn,r})); }
  function leeren(){ waits.clear(); }
  function schritt(dt){
    for (const w of [...waits]){ if(!waits.has(w)) continue; w.t-=dt*warp; if(w.fn) w.fn(Math.min(1,1-Math.max(0,w.t)/w.d)); if(w.t<=0){ waits.delete(w); w.r(); } }
  }
  function bild(ts){
    requestAnimationFrame(bild);
    const roh=(ts-letzte)/1000||0; letzte=ts; const dt=Math.min(.05,roh); uT.value+=dt;
    if(qual==='auto' && roh<.2){ zeitSumme+=roh; if(++bilder===90){ const m=zeitSumme/90; bilder=0; zeitSumme=0; if(m>.024 && dpr>1){ dpr=Math.max(1,dpr-.35); ren.setPixelRatio(dpr); ren.setSize(W,H,false);} else if(m>.034 && ort?.menge){ ort.menge.forEach(x=>x.count=Math.max(20,x.count*.7|0)); } } }
    schritt(dt); uC.value+=(jubelZiel-uC.value)*Math.min(1,dt*4); jubelZiel=Math.max(ort?.ruhe||0,jubelZiel-dt*.35);
    if(api.proBild) api.proBild(dt);
    const k=1-Math.exp(-dt*ziel.k*(warp>5?20:1)); ist.p.lerp(ziel.p,k); ist.l.lerp(ziel.l,k); for(const n of ['fov','sx','sy']) ist[n]+=(ziel[n]-ist[n])*k;
    cam.position.copy(ist.p); cam.lookAt(ist.l); cam.fov=ist.fov; cam.setViewOffset(W,H,-ist.sx*W,ist.sy*H,W,H); cam.updateProjectionMatrix();
    ort?.tick?.(uT.value,dt); figuren.forEach(f=>f.tick(uT.value,dt)); felder.forEach(f=>f.material.opacity=.7+Math.sin(uT.value*5)*.25); if(konfettiAn>0) konfettiTick(dt);
    ren.render(szene,cam);
  }
  function kamera(p,l,o={}){ ziel.p.set(...p); ziel.l.set(...l); ziel.fov=o.fov??35; ziel.sx=o.sx??0; ziel.sy=o.sy??0; ziel.k=o.k??5; if(o.hart){ ist.p.copy(ziel.p); ist.l.copy(ziel.l); ist.fov=ziel.fov; ist.sx=ziel.sx; ist.sy=ziel.sy; } }

  /* --- Board --- */
  let board;
  function baueBoard(){
    board=new T.Group(); board.position.set(0,BY,0); szene.add(board);
    const S=1536, mm=S/451;
    const tex=C(S,S,(c)=>{
      c.translate(S/2,S/2); c.fillStyle='#12100e'; c.beginPath(); c.arc(0,0,S/2,0,7); c.fill();
      const ring=(a,b,i,f)=>{ const w=(i*18-9-90)*Math.PI/180; c.fillStyle=f; c.beginPath(); c.arc(0,0,b*mm,w,w+Math.PI/10); c.arc(0,0,a*mm,w+Math.PI/10,w,true); c.fill(); };
      for(let i=0;i<20;i++){ const d=i%2===0, u=d?'#1b1714':'#ecdcb3', v=d?'#cf2029':'#0f7f48'; ring(15.9,99,i,u); ring(99,107,i,v); ring(107,162,i,u); ring(162,170,i,v); }
      c.fillStyle='#0f7f48'; c.beginPath(); c.arc(0,0,15.9*mm,0,7); c.fill(); c.fillStyle='#cf2029'; c.beginPath(); c.arc(0,0,6.35*mm,0,7); c.fill();
      c.globalAlpha=.07; for(let i=0;i<9000;i++){ const a=Math.random()*7,r=Math.random()*170*mm; c.fillStyle=Math.random()<.5?'#000':'#fff'; c.fillRect(Math.cos(a)*r,Math.sin(a)*r,2.4,2.4);} c.globalAlpha=1;
      c.fillStyle='#f4ead0'; c.font=`700 ${25*mm}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; c.textAlign='center'; c.textBaseline='middle';
      Kern.SEK.forEach((n,i)=>{ const a=i*18*Math.PI/180; c.save(); c.translate(Math.sin(a)*194*mm,-Math.cos(a)*194*mm); c.rotate(i>5&&i<15?a+Math.PI:a); c.fillText(n,0,0); c.restore(); });
    });
    const s=mesh(new T.CircleGeometry(2.255,64),new T.MeshStandardMaterial({map:tex,roughness:.95})); s.receiveShadow=true; board.add(s);
    const kante=mesh(new T.CylinderGeometry(2.255,2.255,.38,64,1,true),M('#0d0b0a')); kante.rotation.x=Math.PI/2; kante.position.z=-.19; board.add(kante);
    const draht=new T.MeshStandardMaterial({color:'#d5d9dc',metalness:.9,roughness:.3});
    for(const r of [6.35,15.9,99,107,162,170]) board.add(mesh(new T.TorusGeometry(r/100,.0065,5,72),draht,0,0,.008));
    const g=new T.CylinderGeometry(.006,.006,1.541,5); const sp=new T.InstancedMesh(g,draht,20), m=new T.Matrix4(), q=new T.Quaternion();
    for(let i=0;i<20;i++){ const a=(i*18+9)*Math.PI/180,r=.93; q.setFromAxisAngle(new T.Vector3(0,0,1),-a); m.compose(new T.Vector3(Math.sin(a)*r,Math.cos(a)*r,.008),q,new T.Vector3(1,1,1)); sp.setMatrixAt(i,m);} board.add(sp);
    const kranz=mesh(new T.RingGeometry(2.27,3.35,64),M('#181512',{roughness:1}),0,0,-.05); kranz.receiveShadow=true; board.add(kranz);
    const rand=mesh(new T.TorusGeometry(3.38,.07,8,72),new T.MeshBasicMaterial({color:'#ffe9bd'}),0,0,.02); board.add(rand); board.userData.rand=rand;
  }
  const felder=[];
  function markiere(liste,farbe='#ffd23c'){
    felder.forEach(f=>{ board.remove(f); f.geometry.dispose(); f.material.dispose(); }); felder.length=0;
    for(const t of liste||[]){ const f=Kern.feld(t), mat=new T.MeshBasicMaterial({color:farbe,transparent:true,opacity:.85,depthWrite:false,toneMapped:false}); let g;
      if(f.n===25) g=new T.CircleGeometry(f.m===2?.0635:.159,24); else { const a=Kern.SEK.indexOf(f.n)*18, th=(90-a-9)*Math.PI/180; const r=f.m===3?[.99,1.07]:f.m===2?[1.62,1.70]:[.159,1.70]; g=new T.RingGeometry(r[0],r[1],10,1,th,Math.PI/10); }
      const x=mesh(g,mat,0,0,.012); board.add(x); felder.push(x); }
  }

  /* --- Fadenkreuz --- */
  let kreuz, streu, kGruppe;
  function baueKreuz(){
    kGruppe=new T.Group(); kreuz=new T.Group(); const mk=(f,o=1)=>new T.MeshBasicMaterial({color:f,transparent:true,opacity:o,depthTest:false,depthWrite:false});
    const hell=mk('#fff6dc'), rot=mk('#ff2f3a'), dunkel=mk('#000',.45);
    streu=mesh(new T.RingGeometry(.94,1,40),mk('#fff6dc',.75)); kreuz.add(streu);
    for(let i=0;i<4;i++){ const a=i*Math.PI/2; for(const [m,w,z] of [[dunkel,.034,0],[hell,.016,.001]]){ const b=mesh(new T.PlaneGeometry(w,.17),m,Math.sin(a)*.17,Math.cos(a)*.17,z); b.rotation.z=-a; kreuz.add(b);} }
    kreuz.add(mesh(new T.CircleGeometry(.022,14),rot,0,0,.002)); kreuz.traverse(o=>o.renderOrder=20);
    kGruppe.add(kreuz); kGruppe.position.set(0,BY,.16); kGruppe.visible=false; szene.add(kGruppe);
  }
  function fadenkreuz(x,y,r,an=true){ kGruppe.visible=an; if(an){ kreuz.position.set(x/100,y/100,0); const s=Math.max(.05,r/100); streu.scale.set(s,s,1); } }

  /* --- Darts --- */
  const darts=[]; const dartTeile={};
  function dartBauen(farbe,flight){
    const g=new T.Group(); const D=dartTeile;
    D.spitze??=new T.CylinderGeometry(.004,.012,.34,6).rotateX(Math.PI/2).translate(0,0,.17).rotateY(0);
    D.barrel??=new T.LatheGeometry([[0,.3],[.022,.31],[.036,.38],[.038,.6],[.034,.75],[.024,.8]].map(p=>new T.Vector2(...p)),12).rotateX(Math.PI/2);
    D.schaft??=new T.CylinderGeometry(.012,.016,.42,6).rotateX(Math.PI/2).translate(0,0,1);
    D.fl??=(()=>{ const s=new T.Shape(); s.moveTo(0,0); s.lineTo(.17,.12); s.lineTo(.18,.36); s.lineTo(0,.42); const a=new T.ShapeGeometry(s); return a.rotateX(Math.PI/2).translate(0,0,1.12); })();
    const hell=M('#dfe3e6',{metalness:.9,roughness:.3}), b=M(farbe,{metalness:.75,roughness:.35}), f=L(flight,{side:T.DoubleSide,emissive:flight,emissiveIntensity:.45});
    g.add(new T.Mesh(D.spitze,hell),new T.Mesh(D.barrel,b),new T.Mesh(D.schaft,M('#26221e')));
    for(let i=0;i<4;i++){ const x=new T.Mesh(D.fl,f); x.rotation.z=i*Math.PI/2+Math.PI/4; g.add(x); }
    g.traverse(o=>o.castShadow=true); g.rotation.order='XYZ'; return g;
  }
  function raeumeDarts(){ darts.forEach(d=>szene.remove(d)); darts.length=0; }
  async function flug(x,y,{farbe='#b9a06a',flight='#d2232a',zeitlupe=false,von=[.5,16.6,21]}={}){
    const d=dartBauen(farbe,flight); szene.add(d); darts.push(d);
    const a=new T.Vector3(...von), b=new T.Vector3(x/100,BY+y/100,-.1), bog=.9; const ex=(Math.random()-.5)*.16, ey=-.06-Math.random()*.16, dreh=Math.random()*3;
    const setz=t=>{ d.position.lerpVectors(a,b,t); d.position.y+=Math.sin(Math.PI*t)*bog; d.rotation.set(Kern.lerp(.1,ey,t),ex*t,dreh+(1-t)*5); };
    setz(0);
    if(zeitlupe){ jubelZiel=0; ist.p.set(1.6,18.6,25); 
      await lauf(2300,t=>{ const e=t<.75?t*.98:Kern.lerp(.735,1,(t-.75)/.25); setz(e); const p=d.position; const n=Math.max(3.4,p.z+3.6*(1-e*.25)); kamera([1.5-e*.6,p.y+.8,n],[b.x*.8,Kern.lerp(p.y,b.y,.6),Math.max(0,p.z-6)],{fov:38,k:14}); });
    } else await lauf(230,setz);
    let q=1; lauf(260,t=>{ q=(1-t); d.rotation.x=ey+Math.sin(t*28)*.05*q; });
    return d;
  }

  /* --- Figuren --- */
  const figuren=new Set(); const geo={};
  function trikotTex(farbe,muster){
    return C(128,128,(c,w,h)=>{ c.fillStyle=farbe; c.fillRect(0,0,w,h); c.fillStyle='rgba(255,255,255,.85)';
      if(muster==='streif') for(let i=0;i<4;i++) c.fillRect(i*32+4,0,7,h);
      if(muster==='karo') for(let i=0;i<8;i++) for(let j=0;j<8;j++) if((i+j)%2) c.fillRect(i*16,j*16,16,16);
      if(muster==='flamme'){ c.fillStyle='#ffcc33'; for(let i=0;i<5;i++){ c.beginPath(); c.moveTo(i*26,h); c.quadraticCurveTo(i*26+2,50,i*26+16,30); c.quadraticCurveTo(i*26+20,80,i*26+28,h); c.fill(); } }
      if(muster==='blitz'){ c.fillStyle='#ffe23d'; for(let i=0;i<3;i++){ const x=i*44; c.beginPath(); [[20,0],[36,0],[26,50],[40,50],[8,128],[18,66],[6,66]].forEach(([a,b],k)=>k?c.lineTo(x+a,b):c.moveTo(x+a,b)); c.fill(); } }
    });
  }
  function figur(look){
    const g=new T.Group(); const cap=(r,l)=>geo[r+'_'+l]??=new T.CapsuleGeometry(r,l,5,12), kug=(r)=>geo['k'+r]??=new T.SphereGeometry(r,20,16);
    const haut=M(HAUT[look.haut??0]), hose=M('#23262b'), haar=M(HAARF[look.haarf??0]), schuh=M('#111');
    const hemd=look.muster&&look.muster!=='uni'?new T.MeshStandardMaterial({map:trikotTex(look.farbe,look.muster),roughness:.85}):M(look.farbe||'#888');
    const beine=[-1,1].map(s=>{ const b=new T.Group(); b.position.set(s*.95,8.6,0); b.add(mesh(cap(.82,6.3),hose,0,-4,0)); const f=mesh(geo.schuh??=new T.BoxGeometry(1.5,.9,2.9),schuh,0,-8.1,.55); b.add(f); g.add(b); return b; });
    const rumpf=new T.Group(); rumpf.position.y=8.4; g.add(rumpf);
    const t=mesh(geo.rumpf??=new T.LatheGeometry([[0,-.7],[1.55,-.65],[1.78,-.3],[1.92,.8],[1.9,2],[1.95,3.4],[1.9,4.5],[1.6,5.3],[1,5.8],[.5,6],[0,6.05]].map(p=>new T.Vector2(...p)),28),hemd); t.scale.set(1.1,1,.82); rumpf.add(t);
    rumpf.add(mesh(cap(.62,.6),haut,0,6.2,0));
    const kopf=new T.Group(); kopf.position.set(0,7.9,.1); rumpf.add(kopf); const k=mesh(kug(1.22),haut); k.scale.set(.92,1.12,1); kopf.add(k);
    const auge=M('#1a1310',{roughness:.3}); for(const s of [-1,1]){ kopf.add(mesh(kug(.13),auge,s*.42,.12,1.08)); const o=mesh(kug(.26),haut,s*1.1,0,0); kopf.add(o); const br=mesh(geo.braue??=new T.BoxGeometry(.5,.1,.12),haar,s*.42,.48,1.08); kopf.add(br); }
    kopf.add(mesh(kug(.2),haut,0,-.12,1.24)); kopf.add(mesh(geo.mund??=new T.BoxGeometry(.52,.08,.1),M('#8c3b33'),0,-.52,1.08));
    if(look.haar==='kurz'||look.haar==='lang'){ const h=mesh(geo.haube??=new T.SphereGeometry(1.32,20,12,0,Math.PI*2,0,Math.PI*.46),haar,0,.16,-.12); h.rotation.x=-.28; kopf.add(h); if(look.haar==='lang'){ const l=mesh(cap(.95,1.3),haar,0,-.7,-.62); l.scale.set(1.15,1,.55); kopf.add(l);} }
    if(look.haar==='iro') for(let i=0;i<6;i++){ const a=-.9+i*.42; const z=mesh(geo.zack??=new T.ConeGeometry(.3,1.05,6),haar,0,Math.cos(a)*1.55,-Math.sin(a)*1.25+.1); z.rotation.x=-a; kopf.add(z); }
    if(look.haar==='locken') for(let i=0;i<16;i++){ const a=i*2.4,r=.25+(i/16)*1.05; kopf.add(mesh(kug(.48),haar,Math.cos(a)*r,1.42-r*r*.72,Math.sin(a)*r-.22)); }
    if(look.bart){ const b=mesh(geo.bart??=new T.SphereGeometry(1.2,18,10,0,Math.PI,Math.PI*.58,Math.PI*.36),haar,0,.02,.1); b.scale.set(.96,1.16,1.02); kopf.add(b); }
    if(look.brille) for(const s of [-1,1]) kopf.add(mesh(geo.glas??=new T.TorusGeometry(.33,.055,6,18),M('#111'),s*.44,.1,1.16));
    if(look.kappe){ const c=M(look.kappeF||'#222'); const h=mesh(geo.kappe??=new T.SphereGeometry(1.34,18,10,0,Math.PI*2,0,Math.PI*.45),c,0,.25,-.05); kopf.add(h); const s=mesh(geo.schirm??=new T.CylinderGeometry(.95,.95,.1,18,1,false,-Math.PI/2,Math.PI),c,0,.5,.85); s.scale.z=1.1; kopf.add(s); }
    const arm=s=>{ const a=new T.Group(); a.position.set(s*2.25,5,0); const o=mesh(cap(.56,1.9),hemd,0,-1.3,0); a.add(o); const e=new T.Group(); e.position.y=-2.7; e.add(mesh(cap(.42,1.9),haut,0,-1.2,0)); e.add(mesh(kug(.5),haut,0,-2.7,0)); a.add(e); a.userData.e=e; rumpf.add(a); return a; };
    const re=arm(-1), li=arm(1);                       // schaut nach +z, rechter Arm also bei −x
    const f={g,kopf,re,li,beine,gehen:0,jubeln:0,wurf:0,ph:Math.random()*6,
      tick(t,dt){
        const w=Math.sin(t*7+f.ph)*.55*f.gehen; beine[0].rotation.x=w; beine[1].rotation.x=-w; g.position.y=(f.y0||0)+Math.abs(Math.sin(t*7+f.ph))*.25*f.gehen+f.jubeln*Math.abs(Math.sin(t*9))*1.1;
        const atem=Math.sin(t*1.6+f.ph)*.03; rumpf.rotation.z=atem*.5; kopf.rotation.y=Math.sin(t*.5+f.ph)*.12*(1-f.wurf);
        const J=f.jubeln, U=f.wurf;
        re.rotation.x=Kern.lerp(-w+atem,-1.52,U)-J*2.7; re.rotation.z=-.12*(1-U)-J*.35; re.userData.e.rotation.x=Kern.lerp(-.25,-2.1*(1-(f.streck||0)),U);
        li.rotation.x=w-atem-J*2.7; li.rotation.z=.12+J*.35; li.userData.e.rotation.x=-.25;
        if(f.jubelT>0){ f.jubelT-=dt; f.jubeln+=(1-f.jubeln)*Math.min(1,dt*8);} else f.jubeln+=(0-f.jubeln)*Math.min(1,dt*6); },
      weg(){ szene.remove(g); figuren.delete(f); }};
    szene.add(g); figuren.add(f); return f;
  }

  /* --- Publikum als Instanzen; Hüpfen und Arme laufen im Vertex-Shader --- */
  function publikumMat(m,arme){
    m.onBeforeCompile=s=>{ s.uniforms.uT=uT; s.uniforms.uC=uC; s.vertexShader='uniform float uT;uniform float uC;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float ph=instanceMatrix[3].x*3.7+instanceMatrix[3].z*2.3; ${arme?'transformed.y=transformed.y*(.15+.85*uC)+min(0.,uC-1.)*2.2; transformed.x+=sin(uT*6.+ph)*uC*.35*transformed.y*.3;':''}
      transformed.y+=abs(sin(uT*(5.+fract(ph)*3.)+ph))*uC*1.5; transformed.x+=sin(uT*1.3+ph)*.1;`); }; return m;
  }
  function publikum(gr,plaetze){
    const n=plaetze.length, k=mk=>{ const x=new T.InstancedMesh(mk[0],mk[1],n); x.frustumCulled=false; gr.add(x); return x; };
    const korp=k([new T.CapsuleGeometry(1.55,3.4,2,6).translate(0,3.6,0),publikumMat(L('#fff'))]), kopf=k([new T.SphereGeometry(1.15,7,5).translate(0,8,0),publikumMat(L('#fff'))]), haar=k([new T.SphereGeometry(1.25,7,3,0,7,0,1.5).translate(0,8.25,0),publikumMat(L('#fff'))]);
    const ag=(()=>{ const a=new T.CapsuleGeometry(.4,3.6,1,4).translate(-1.7,7.6,0), b=new T.CapsuleGeometry(.4,3.6,1,4).translate(1.7,7.6,0); const pos=[],nor=[],idx=[]; for(const g of [a,b]){ const o=pos.length/3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.index.array.forEach(i=>idx.push(i+o)); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setIndex(idx); return g; })();
    const arme=k([ag,publikumMat(L('#fff'),true)]);
    const m=new T.Matrix4(),q=new T.Quaternion(),c=new T.Color(), auf=new T.Vector3(0,1,0); const hemden=['#c8252b','#e6b422','#f0e8d6','#1f6fb2','#148a5b','#e8702a','#3b2f2a','#d84c8b','#7a4a9a'];
    const misch=Kern.mische(plaetze);
    misch.forEach(([x,y,z,dreh],i)=>{ const s=.94+Math.random()*.16; q.setFromAxisAngle(auf,dreh??Math.PI+Math.atan2(x,z)*.5); m.compose(new T.Vector3(x,y,z),q,new T.Vector3(s,s,s));
      for(const a of [korp,kopf,haar,arme]) a.setMatrixAt(i,m); const h=hemden[Math.random()*9|0]; korp.setColorAt(i,c.set(h)); arme.setColorAt(i,c.set(h)); kopf.setColorAt(i,c.set(HAUT[Math.random()*5|0])); haar.setColorAt(i,c.set(HAARF[Math.random()*6|0])); });
    return [korp,kopf,haar,arme];
  }

  /* --- Orte --- */
  function wand(tex,rx,ry){ tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.repeat.set(rx,ry); return new T.MeshStandardMaterial({map:tex,roughness:.95}); }
  const holz=(a,b)=>C(256,256,(c,w,h)=>{ for(let i=0;i<8;i++){ c.fillStyle=i%2?a:b; c.fillRect(i*32,0,32,h); c.fillStyle='rgba(0,0,0,.35)'; c.fillRect(i*32,0,2,h); c.globalAlpha=.12; for(let k=0;k<9;k++){ c.fillStyle='#000'; c.fillRect(i*32+Math.random()*28,0,1,h);} c.globalAlpha=1; } });
  const ziegel=(a,f)=>C(256,256,(c,w,h)=>{ c.fillStyle=f; c.fillRect(0,0,w,h); for(let r=0;r<8;r++) for(let s=-1;s<4;s++){ const l=.82+Math.random()*.3; c.fillStyle=a.map?`rgb(${a.map(v=>v*l|0)})`:a; c.fillRect(s*64+(r%2)*32+2,r*32+2,60,28); } });
  const text=(z,o={})=>C(o.w||512,o.h||128,(c,w,h)=>{ c.fillStyle=o.bg||'#b51d25'; c.fillRect(0,0,w,h); c.fillStyle=o.f||'#fff4d6'; c.textAlign='center'; c.textBaseline='middle'; let g=h*.62; do{ c.font=`400 ${g}px Anton,Impact,"Arial Narrow",sans-serif`; g-=4; }while(c.measureText(z).width>w*.92&&g>12); c.fillText(z,w/2,h*.53); });

  function baueOrt(s){
    if(s===stufe) return; stufe=s; if(ort){ szene.remove(ort.g); ort.g.traverse(o=>{ if(o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); if(o.material){ o.material.map?.dispose(); o.material.dispose(); } }); }
    const g=new T.Group(); szene.add(g); ort={g,ruhe:0,anzeige:null,menge:null}; const ebene=(w,h,m,x,y,z,ry=0,rx=0)=>{ const p=mesh(new T.PlaneGeometry(w,h),m,x,y,z); p.rotation.set(rx,ry,0); g.add(p); return p; };
    (s<2?raum:halle)(g,ebene,s);
    // Gummimatte und Abwurflinie
    g.add(box(6,.12,30,M('#1c1a18'),0,.07,15),box(6,.35,.35,M('#d2232a'),0,.25,OCHE)); 
    board.userData.rand.material.color.set(['#ffcf85','#fff1cc','#ffffff','#ff5a4a','#ffd34d'][s]);
  }
  function raum(g,ebene,s){
    const B=s?46:32, Z=s?98:66, Ho=s?34:29;
    szene.background=new T.Color(s?'#6b5a3c':'#1c100a'); szene.fog=new T.Fog(s?'#6b5a3c':'#1c100a',60,170);
    hemi.color.set(s?'#fff6e0':'#ffe8cc'); hemi.groundColor.set('#5a4636'); hemi.intensity=s?1.5:1.25; warm.color.set(s?'#fff0d0':'#ffd09a'); warm.intensity=s?420:380; warm.position.set(0,Ho-3,38); spot.intensity=s?380:430;
    const boden=wand(holz(s?'#b98a55':'#5e3a20',s?'#c4965f':'#4e2f19'),8,8); ebene(B*2,Z,boden,0,0,Z/2-1,0,-Math.PI/2);
    const w1=s?()=>wand(C(64,64,(c)=>{c.fillStyle='#efe0b4';c.fillRect(0,0,64,64);}),1,1):()=>wand(ziegel([104,62,48],'#33221a'),6,3); ebene(B*2,Ho,w1(),0,Ho/2,-1);
    ebene(Z,Ho,w1(),-B,Ho/2,Z/2-1,Math.PI/2); ebene(Z,Ho,w1(),B,Ho/2,Z/2-1,-Math.PI/2); ebene(B*2,Ho,w1(),0,Ho/2,Z-1,Math.PI); ebene(B*2,Z,L(s?'#f4ead0':'#2a1710'),0,Ho,Z/2-1,0,Math.PI/2);
    const tf=holz('#3f2413','#4a2b17'); const taf=wand(tf,10,1); g.add(box(B*2,9,.5,s?L('#0f5a3c'):taf,0,4.5,-.7),box(B*2,.5,.9,M('#2a170c'),0,9.2,-.6),box(.5,9,Z,s?L('#0f5a3c'):taf,-B+.2,4.5,Z/2-1),box(.5,9,Z,s?L('#0f5a3c'):taf,B-.2,4.5,Z/2-1),box(B*2,9,.5,s?L('#0f5a3c'):taf,0,4.5,Z-1.4));
    const schild=(z,x,y,w,h,o)=>g.add(mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:text(z,o),roughness:.6}),x,y,-.6)); 
    const tisch=(x,z)=>{ const t=M('#6b4023'); g.add(mesh(new T.CylinderGeometry(3,3,.4,18),t,x,7.2,z),mesh(new T.CylinderGeometry(.35,.5,7,8),M('#222'),x,3.5,z)); for(let i=0;i<3;i++){ const a=i*2.1+x; const bx=x+Math.cos(a)*1.6,bz=z+Math.sin(a)*1.6; g.add(mesh(new T.CylinderGeometry(.42,.36,1.4,10),L('#e8a02c',{transparent:true,opacity:.9}),bx,8.1,bz),mesh(new T.CylinderGeometry(.44,.44,.35,10),L('#fffaf0'),bx,8.95,bz)); } };
    const pl=[];
    if(!s){
      schild('Zum goldenen Ochsen',-15,22,15,4,{bg:'#123d2b',f:'#ffd98a'}); schild('Heute: Darts',15,21,9,3,{bg:'#17130f',f:'#fff'});
      for(const x of [-9,9]) g.add(box(4.2,8,.3,M('#0f0d0c'),x,17,-.7),box(4.8,8.6,.2,M('#5e3a20'),x,17,-.8));
      const tk=M('#4a2814'); g.add(box(5,10.5,40,tk,24,5.2,26),box(6.4,.7,41,M('#8a5a30',{roughness:.35}),23.6,10.8,26));
      const flF=['#2e7d4f','#a34a1e','#e2c26a','#5b2030','#d7e3dc']; const fl=new T.InstancedMesh(new T.CylinderGeometry(.35,.45,2.6,7),M('#fff',{roughness:.25}),63), m=new T.Matrix4(), c=new T.Color(); let i=0;
      for(const y of [14,18.2,22.4]){ g.add(box(2.4,.35,40,tk,30.4,y-.2,26)); for(let k=0;k<21;k++){ m.makeTranslation(30.3,y+1.4,8+k*1.8+Math.random()*.4); fl.setMatrixAt(i,m); fl.setColorAt(i++,c.set(flF[Math.random()*5|0])); } } g.add(fl);
      const lampe=(x,z)=>{ g.add(mesh(new T.ConeGeometry(2,1.7,16,1,true),L('#1c5a3c',{side:T.DoubleSide,emissive:'#0a2a1a'}),x,22.4,z),mesh(new T.SphereGeometry(.6,10,8),new T.MeshBasicMaterial({color:'#ffe2a0'}),x,21.9,z),mesh(new T.CylinderGeometry(.06,.06,6,4),M('#111'),x,26,z)); }; lampe(-17,30); lampe(-17,50); lampe(5,52); lampe(21,18); lampe(21,36);
      const fen=C(128,128,(c)=>{ const v=c.createLinearGradient(0,0,0,128); v.addColorStop(0,'#1b2c55'); v.addColorStop(1,'#d9743a'); c.fillStyle=v; c.fillRect(0,0,128,128); c.fillStyle='#2a170c'; c.fillRect(60,0,8,128); c.fillRect(0,60,128,8); }); for(const z of [18,42]) ebene(9,10,new T.MeshBasicMaterial({map:fen}),-B+.3,17,z,Math.PI/2);
      for(const [x,z] of [[-19,28],[-14,46],[2,56],[-24,40]]){ tisch(x,z); pl.push([x-3.6,3.5,z+1.5,Math.PI/2+.6],[x+3.4,3.5,z+2.2,Math.PI+.7]); } for(let k=0;k<4;k++) pl.push([18.6,4.5,12+k*8,-2.2]);
    } else {
      schild('Dartclub Eintracht',0,27.5,24,4,{bg:'#b51d25'}); schild('Regionalliga',-20,17,12,3.4,{bg:'#0f5a3c'}); schild('Gut Dart!',20,17,12,3.4,{bg:'#0f5a3c'});
      const wf=['#d2232a','#f2c230','#148a5b','#1f6fb2']; const wi=new T.InstancedMesh(new T.CircleGeometry(1,3).rotateZ(Math.PI/6*3),L('#fff',{side:T.DoubleSide}),132), m=new T.Matrix4(), c=new T.Color(); let i=0; for(let r=0;r<6;r++) for(let k=0;k<22;k++){ m.makeTranslation(-B+4+k*4,31-Math.sin(k/21*Math.PI*3)**2*2.2,12+r*14); wi.setMatrixAt(i,m); wi.setColorAt(i++,c.set(wf[(k+r)%4])); } g.add(wi);
      for(let z=20;z<90;z+=22) for(const x of [-18,18]) g.add(box(10,.5,2.4,new T.MeshBasicMaterial({color:'#fffbe8'}),x,Ho-.5,z));
      for(let r=0;r<6;r++) for(let k=0;k<6;k++) for(const v of [-1,1]) if(Math.random()<.85) pl.push([v*(9+k*5.6),2.4,36+r*8.6]); for(const v of [-1,1]) for(let k=0;k<3;k++){ tisch(v*(26),44+k*17.2+4); }
    }
    ort.menge=publikum(g,pl); ort.lang=Z-12;
  }
  function halle(g,ebene,s){
    const pal=[,,['#0d4a33','#f2e4c0','#c8252b'],['#4a0d14','#ffdfb0','#ff4438'],['#12402c','#ffe39a','#d2232a']][s], tief=[,,100,150,215][s], breit=[,,52,80,128][s], hoch=[,,52,70,105][s], n=[,,280,800,1700][s];
    const bg=[,,'#14261d','#1c0709','#071510'][s]; szene.background=new T.Color(bg); szene.fog=new T.Fog(bg,90,tief*1.6);
    hemi.color.set('#fff0d8'); hemi.groundColor.set(pal[0]); hemi.intensity=[,,1.2,.8,.75][s]; warm.color.set('#fff3dc'); warm.intensity=[,,900,1100,1500][s]; warm.position.set(0,34,34); spot.intensity=360;
    const dunkel=M('#15110f'); ebene(600,600,L('#0c0a09'),0,-7,150,0,-Math.PI/2); g.add(box(breit*1.3,7,36,dunkel,0,-3.55,15)); ebene(breit*1.3,36,M('#241d19',{roughness:.45}),0,.0,15,0,-Math.PI/2);
    g.add(box(11,7,tief-34,dunkel,0,-3.55,33+(tief-34)/2)); const steg=new T.MeshBasicMaterial({color:pal[2]}); g.add(box(.35,.35,tief-34,steg,-5.5,0,33+(tief-34)/2),box(.35,.35,tief-34,steg,5.5,0,33+(tief-34)/2),box(breit*1.3,.4,.4,steg,0,0,33.2));
    // Bühnenrückwand: gestaffelte Bögen in den Hallenfarben
    const rw=C(1024,512,(c,w,h)=>{ c.fillStyle=pal[0]; c.fillRect(0,0,w,h); for(let i=9;i>0;i--){ c.strokeStyle=i%3===0?pal[2]:i%3===1?pal[1]:'rgba(0,0,0,.45)'; c.globalAlpha=i%3===2?1:.5; c.lineWidth=i%3===0?16:6; c.beginPath(); c.arc(w/2,h*.62,60+i*56,0,7); c.stroke(); } c.globalAlpha=1; const v=c.createRadialGradient(w/2,h*.62,40,w/2,h*.62,560); v.addColorStop(0,'rgba(0,0,0,.65)'); v.addColorStop(.35,'rgba(0,0,0,.2)'); v.addColorStop(1,'rgba(0,0,0,.6)'); c.fillStyle=v; c.fillRect(0,0,w,h); });
    g.add(mesh(new T.PlaneGeometry(92,46),new T.MeshStandardMaterial({map:rw,roughness:.7,emissive:'#fff',emissiveMap:rw,emissiveIntensity:s>2?.55:.3}),0,17.3+5.5,-1));
    g.add(mesh(new T.PlaneGeometry(30,5),new T.MeshBasicMaterial({map:text(STUFEN[s].name,{bg:pal[2],w:1024,h:170})}),0,31.5,-.6)); 
    const cv=document.createElement('canvas'); cv.width=512; cv.height=288; const at=new T.CanvasTexture(cv); at.colorSpace=T.SRGBColorSpace; ort.anzeige={cv,at}; const am=new T.MeshBasicMaterial({map:at,toneMapped:false}); const aw=[,,16,24,34][s];
    for(const v of [-1,1]){ const p=mesh(new T.PlaneGeometry(aw,aw*.5625),am,v*(aw*.5+10),[,,19,22,28][s],1); p.rotation.y=-v*.22; g.add(p); const r=box(aw+.8,aw*.5625+.8,.5,dunkel,v*(aw*.5+10),[,,19,22,28][s],.6); r.rotation.y=-v*.22; g.add(r); }
    g.add(box(breit*1.2,1.4,1.4,M('#3a3a3a',{metalness:.7}),0,hoch*.55+8,26));
    // Lichtkegel
    const kg=new T.ConeGeometry(4.5,60,20,1,true).translate(0,-30,0), kn=[,,4,8,14][s], kegel=[]; for(let i=0;i<kn;i++){ const m=new T.MeshBasicMaterial({color:i%2?pal[1]:pal[2],transparent:true,opacity:.085,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}); const k=mesh(kg,m,(i-(kn-1)/2)*(breit*1.1/kn),hoch*.55+7,26); g.add(k); kegel.push(k); }
    ort.tick=t=>kegel.forEach((k,i)=>{ k.rotation.z=Math.sin(t*.5+i*1.1)*.45; k.rotation.x=-.75+Math.sin(t*.35+i*.7)*.45; k.material.opacity=.06+uC.value*.08; });
    // Ränge
    const pl=[]; let z=40; while(pl.length<n && z<tief){ const h=-7+Math.max(0,z-tief*.42)*.42; for(let x=8.5;x<breit && pl.length<n;x+=3.7) for(const v of [-1,1]) if(Math.random()<.95) pl.push([v*(x+Math.random()),h-2.6+Math.max(0,x-breit*.62)*.45,z+Math.random()*1.2]); z+=6.2; }
    const st=L([,,'#1c3328','#2a1013','#143324'][s]); for(let y=0;y<22;y++){ const zz=tief*.42+y*tief*.028; g.add(box(breit*2.2,.9+y*.02,tief*.03,st,0,-7.6+Math.max(0,zz-tief*.42)*.42-1.2,zz)); }
    ebene(breit*3,hoch,L(bg),0,hoch/2-8,tief+14,Math.PI);
    if(s>2) for(let i=0;i<(s>3?26:12);i++){ const x=(Math.random()-.5)*breit*1.5, zz=46+Math.random()*tief*.55; if(Math.abs(x)<9) continue; const p=mesh(new T.PlaneGeometry(5,3),L('#fff',{map:text(['180!','Rabe','Double!','Go!','One Dart'][i%5],{bg:i%2?'#fff4d6':'#ffd23c',f:'#b51d25',w:256,h:154}),side:T.DoubleSide}),x,-7+Math.max(0,zz-tief*.42)*.42+10.5,zz); p.rotation.y=Math.PI+x*.004; g.add(p); }
    ort.menge=publikum(g,pl); ort.ruhe=.06*s; ort.lang=tief-24;
  }
  function anzeige(z){                                 // Videowände: z = [[Name, Rest, Sets, Legs, aktiv], …]
    const a=ort?.anzeige; if(!a) return; const c=a.cv.getContext('2d'); c.fillStyle='#17110d'; c.fillRect(0,0,512,288);
    if(typeof z==='string'){ c.fillStyle='#d2232a'; c.fillRect(0,0,512,288); c.fillStyle='#fff4d6'; c.textAlign='center'; c.textBaseline='middle'; let g=200; do{ c.font=`${g}px Anton,Impact,sans-serif`; g-=6; }while(c.measureText(z).width>470); c.fillText(z,256,154); }
    else z.forEach((r,i)=>{ const y=i*144; c.fillStyle=r[3]?'#f2e4c0':'#2b211a'; c.fillRect(6,y+6,500,132); c.fillStyle=r[3]?'#17130d':'#f2e4c0'; c.textBaseline='middle'; c.textAlign='left'; c.font='600 34px "Barlow Condensed",Arial,sans-serif'; c.fillText(r[0].slice(0,20),22,y+42); c.fillText(r[2],22,y+96); c.textAlign='right'; c.font='92px Anton,Impact,sans-serif'; c.fillText(r[1],490,y+78); });
    a.at.needsUpdate=true;
  }
  /* --- Konfetti --- */
  let konf, konfettiAn=0; const kd=[];
  function baueKonfetti(){ konf=new T.InstancedMesh(new T.PlaneGeometry(.35,.22),new T.MeshBasicMaterial({side:T.DoubleSide}),220); konf.frustumCulled=false; konf.visible=false; const c=new T.Color(); for(let i=0;i<220;i++){ kd.push({p:new T.Vector3(),v:0,r:Math.random()*6}); konf.setColorAt(i,c.set(['#d2232a','#ffd23c','#fff4d6','#17a05d'][i%4])); } szene.add(konf); }
  function konfetti(z=20){ konfettiAn=7; konf.visible=true; kd.forEach(k=>{ k.p.set((Math.random()-.5)*26,24+Math.random()*22,z+(Math.random()-.5)*16); k.v=4+Math.random()*4; }); }
  function konfettiTick(dt){ konfettiAn-=dt; const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3(1,1,1); kd.forEach((k,i)=>{ k.p.y-=k.v*dt; k.p.x+=Math.sin(uT.value*2+k.r)*dt*2; e.set(uT.value*3+k.r,uT.value*2+k.r,k.r); m.compose(k.p,q.setFromEuler(e),s); konf.setMatrixAt(i,m); }); konf.instanceMatrix.needsUpdate=true; if(konfettiAn<=0) konf.visible=false; }

  const api={start,warte,lauf,leeren,kamera,baueOrt,flug,raeumeDarts,figur,fadenkreuz,markiere,anzeige,konfetti,groesse,BY,OCHE,
    jubel:v=>{jubelZiel=Math.max(jubelZiel,v);}, setWarp:v=>{warp=v;}, setQual:v=>{qual=v;groesse();},
    get W(){return W}, get H(){return H}, get ist(){return ist}, get lang(){return ort?.lang||50}, get stufe(){return stufe}, info:()=>({dreiecke:ren.info.render.triangles,aufrufe:ren.info.render.calls,dpr}),
    mmProPx:()=>2*ist.p.z*Math.tan(ist.fov*Math.PI/360)/H*100, proBild:null, beiGroesse:null};
  return api;
})();
