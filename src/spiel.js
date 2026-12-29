/* ===== SPIEL ===== */
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const {klemm,lerp,gauss}=Kern, tsd=n=>Math.round(n).toLocaleString('de-CH'), chf=n=>'CHF '+tsd(n), zuf=a=>a[Math.random()*a.length|0], dez=n=>n.toFixed(1).replace('.',',');
const KEY='dartkarriere_v1', KEYO='dartkarriere_opt';
let S=null, tab='saison', bereit=false;
let O={ton:true,stimme:true,auto:false,schwer:1,laenge:1,qual:'auto',ideal:2.4,tut:false};
const lies=k=>{ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } };
let speicherOk=true;
const VERSION='2026-12-29.4';                            // bei jedem Update erhöhen: löst eine Sicherung des alten Stands aus
function speichern(){ if(!S) return; S.kid??=Math.random().toString(36).slice(2,10); S.zeit=Date.now(); Sicher.spiegeln(); try{ localStorage.setItem(KEY,JSON.stringify(S)); speicherOk=true; }catch(e){ if(speicherOk) toast('Speichern ist hier blockiert. Sichere dich über «Export» im Profil.'); speicherOk=false; } }
const optSpeichern=()=>{ try{ localStorage.setItem(KEYO,JSON.stringify(O)); }catch(e){} };
Object.assign(O,lies(KEYO)||{});

/* --- Mehrfach gesichert: Browser (localStorage), Kopie in IndexedDB, im Claude-Artefakt zusätzlich im Konto des Spielers --- */
const IDB={ db:()=>new Promise((r,x)=>{ const q=indexedDB.open('dartkarriere',1); q.onupgradeneeded=()=>q.result.createObjectStore('d'); q.onsuccess=()=>r(q.result); q.onerror=()=>x(q.error); }),
  async hol(k){ const d=await this.db(); return new Promise((r,x)=>{ const q=d.transaction('d').objectStore('d').get(k); q.onsuccess=()=>{ d.close(); r(q.result); }; q.onerror=()=>x(q.error); }); },
  async leg(k,v){ const d=await this.db(); return new Promise((r,x)=>{ const t=d.transaction('d','readwrite'); t.objectStore('d').put(v,k); t.oncomplete=()=>{ d.close(); r(); }; t.onerror=()=>x(t.error); }); } };
const Sicher=(()=>{
  const gut=o=>o&&o.v===1&&o.spieler&&o.werte&&Array.isArray(o.npcs)&&o.npcs.length===64, lese=t=>{ try{ const o=JSON.parse(t); return gut(o)?o:null; }catch(e){ return null; } };
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  let ti=null, tw=null, wolke=null, wAlt=null, bereit=false, laeuft=false, nochmal=false, kette=Promise.resolve(); const info={wolke:false,letzte:0};
  function spiegeln(){ clearTimeout(ti); ti=setTimeout(()=>{ if(S) IDB.leg('stand',JSON.stringify(S)).catch(()=>{}); },600); if(bereit&&!tw) tw=setTimeout(()=>{ tw=null; hoch(); },8000); }
  async function hoch(){ if(!bereit||!S) return; if(laeuft){ nochmal=true; return; } laeuft=true; try{ await wolke.set({json:JSON.stringify(S),zeit:S.zeit,kid:S.kid}); info.letzte=Date.now(); }catch(e){} laeuft=false; if(nochmal){ nochmal=false; hoch(); } }
  function jetzt(){ if(!S) return; clearTimeout(ti); IDB.leg('stand',JSON.stringify(S)).catch(()=>{}); clearTimeout(tw); tw=null; hoch(); }
  function kopie(o,grund){ if(!gut(o)) return Promise.resolve(); const json=JSON.stringify(o); kette=kette.then(async()=>{ const l=await IDB.hol('sicherungen')||[]; if(l[0]?.json===json) return; l.unshift({zeit:Date.now(),grund,json}); l.length=Math.min(l.length,10); await IDB.leg('sicherungen',l); if(wAlt) await wAlt.set({liste:l.slice(0,5)}); }).catch(()=>{}); return Promise.race([kette,pause(1500)]); }   // nie das Spiel aufhalten
  async function liste(){ await Promise.race([kette,pause(1500)]); let l=[]; try{ l=await Promise.race([IDB.hol('sicherungen'),pause(2000)])||[]; }catch(e){} if(!l.length&&wAlt) try{ const s=await wAlt.get(); if(s.exists) l=s.data().liste||[]; }catch(e){} return l.map(x=>({...x,o:lese(x.json)})).filter(x=>x.o); }
  async function angebot(o){                           // Stand aus einer anderen Quelle: der neuere gewinnt, der andere wird aufgehoben
    if(!gut(o)) return; const hier=S||lese(roh()), z=x=>x?.zeit||0; if(hier&&z(o)<=z(hier)){ if(o.kid&&o.kid!==hier.kid) await kopie(o,'Andere Karriere'); return; }
    if(S){ await kopie(o,'Neuerer Stand von einem anderen Gerät'); toast('Es gibt einen neueren Spielstand: Profil, «Sicherungen»'); return; }
    if(hier) await kopie(hier,'Älterer Stand auf diesem Gerät'); try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){ ersatz=JSON.stringify(o); } if(!hier) toast('Spielstand wiederhergestellt'); if(!$('titel').hidden) titel(); }
  let ersatz=null; const roh=()=>{ try{ return localStorage.getItem(KEY)||ersatz; }catch(e){ return ersatz; } };
  async function start(){
    try{ navigator.storage?.persist?.()?.catch?.(()=>{}); }catch(e){}
    try{ await angebot(lese(await IDB.hol('stand'))); }catch(e){}
    if(!window.claude?.use) return; try{ const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]); if(!db||!user) return; const id=await user.id(); if(!id) return; const d=db.doc(`data/users/${id}/karriere`); wAlt=db.doc(`data/users/${id}/sicherungen`);
      const s=await d.get(); if(s.metadata?.fromCache&&!s.exists) return; if(s.exists) await angebot(lese(s.data().json)); wolke=d; bereit=info.wolke=true; if(S) hoch(); else if(lese(roh())) await wolke.set({json:roh(),zeit:lese(roh()).zeit||0,kid:lese(roh()).kid||''}); info.letzte=Date.now(); if(!$('menue').hidden&&S&&!E&&tab==='profil') zeige(); }catch(e){ console.warn('Konto-Speicher nicht verfügbar',e); } }
  return {spiegeln,jetzt,kopie,liste,start,info,lokal:()=>lese(roh()),defekt:()=>{ const t=roh(); return !!t&&!lese(t); }};
})();

/* --- Oberfläche: Bausteine --- */
function flagge(k){ const [n,a,...f]=NATIONEN[k]||NATIONEN.CH; let i=`<rect width="20" height="14" fill="${f[0]}"/>`;
  if(a==='h') i=f.map((c,j)=>`<rect y="${j*14/f.length}" width="20" height="${14/f.length+.1}" fill="${c}"/>`).join(''); if(a==='v') i=f.map((c,j)=>`<rect x="${j*20/f.length}" width="${20/f.length+.1}" height="14" fill="${c}"/>`).join('');
  if(a==='k') i+=`<path d="M10 ${k==='CH'?2.5:0}V${k==='CH'?11.5:14}M${k==='CH'?5.5:0} 7H${k==='CH'?14.5:20}" stroke="${f[1]}" stroke-width="3"/>`; if(a==='n') i+=`<path d="M7 0V14M0 7H20" stroke="${f[1]}" stroke-width="3"/>`; if(a==='x') i+=`<path d="M0 0L20 14M20 0L0 14" stroke="${f[1]}" stroke-width="2.6"/>`; if(a==='o') i+=`<circle cx="10" cy="7" r="4" fill="${f[1]}"/>`;
  if(a==='w') i=`<rect width="20" height="7" fill="#fff"/><rect y="7" width="20" height="7" fill="#00a651"/><path d="M4 10L7 5 10 7 14 3 13 7 16 10 12 9 10 11 8 9z" fill="#d30731"/>`; if(a==='s') i=[0,1,2,3,4,5,6].map(j=>`<rect y="${j*2}" width="20" height="2" fill="${j%2?f[1]:f[0]}"/>`).join('')+`<rect width="9" height="8" fill="${f[2]}"/>`;
  return `<svg class="flagge" viewBox="0 0 20 14" role="img" aria-label="${n}">${i}</svg>`; }
function portrait(l,g=52){ const h=HAUT[l.haut],f=HAARF[l.haarf]; return `<svg width="${g}" height="${g}" viewBox="0 0 60 60" style="border-radius:8px;flex:none;background:#17513b" aria-hidden="true"><path d="M8 60c0-14 9-18 22-18s22 4 22 18z" fill="${l.farbe}"/><rect x="24" y="34" width="12" height="12" fill="${h}"/><ellipse cx="30" cy="25" rx="13" ry="15.5" fill="${h}"/>${l.haar==='lang'?`<path d="M15 24c0-26 30-26 30 0v18h-5V22H20v20h-5z" fill="${f}"/>`:l.haar==='kurz'?`<path d="M16 23c-2-20 30-20 28 0-3-6-8-8-14-8s-11 2-14 8z" fill="${f}"/>`:l.haar==='iro'?`<path d="M27 14l-1-11 4 3 4-3-1 11z" fill="${f}"/>`:l.haar==='locken'?[[18,15],[24,10],[31,9],[38,11],[43,17]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${f}"/>`).join(''):''}${l.bart?`<path d="M17 28c1 20 25 20 26 0-3 5-7 5-13 5s-10 0-13-5z" fill="${f}"/>`:''}${l.kappe?`<path d="M16 20c0-18 28-18 28 0z" fill="#222"/><rect x="28" y="18" width="22" height="4" rx="2" fill="#222"/>`:''}<circle cx="25" cy="25" r="1.7"/><circle cx="35" cy="25" r="1.7"/>${l.brille?'<g fill="none" stroke="#111" stroke-width="1.6"><circle cx="25" cy="25" r="4.6"/><circle cx="35" cy="25" r="4.6"/></g>':''}<path d="M26 34q4 2 8 0" stroke="#7a2b24" stroke-width="1.6" fill="none"/></svg>`; }
let tt; function toast(t){ const e=$('toast'); e.textContent=t; e.style.opacity=1; clearTimeout(tt); tt=setTimeout(()=>e.style.opacity=0,2800); }
function dialog({titel,text='',html='',opt=['Weiter'],bild=null}){ return new Promise(r=>{ $('karte').innerHTML=`<div class="kopfz">${bild?portrait(bild,64):''}<h2>${esc(titel)}</h2></div>${text?`<p>${esc(text)}</p>`:''}${html}<div class="opt">${opt.map((o,i)=>`<button class="k ${i&&opt.length<4?'z':''}" data-d="${i}">${esc(o)}</button>`).join('')}</div>`; $('huelle').hidden=false; $('karte').scrollTop=0; dialog.r=r; $('karte').querySelector('[data-d]').focus({preventScroll:true}); }); }
$('karte').addEventListener('click',e=>{ const b=e.target.closest('[data-d]'); if(b){ $('huelle').hidden=true; Ton.klick(); const r=dialog.r; dialog.r=null; r&&r(+b.dataset.d); } });
let at; function ansage(t,unter='',ms=1500,mittel=false){ $('ansage').innerHTML=t?`<b class="${mittel||String(t).length>6?'m':''}">${esc(t)}</b>${unter?`<span>${esc(unter)}</span>`:''}`:''; clearTimeout(at); if(t) at=setTimeout(()=>$('ansage').innerHTML='',ms); }

/* --- Spielstand --- */
const HEMDEN={};
function neuerStand(sp){
  return {v:1,spieler:sp,werte:{pra:26,dop:24,ner:25,aus:28},ep:3,geld:120,fans:3,stimmung:0,punkte:0,saison:1,woche:1,train:3,
    npcs:PROFIS.map(p=>{ const k=(65-p.id)/64; return {p:zielPunkte(p.id)*(.85+Math.random()*.3),r:32+66*k}; }),
    turnier:null,live:null,inv:['haus','papier','shirt'],eq:{darts:'haus',flights:'papier',trikot:'shirt'},spons:[],sFertig:{},rab:{s:0,n:0},namen:{...(O.namen||{})},
    stat:{matches:0,siege:0,titel:{},preis:0,w180:0,bestAvg:0,maxCo:0,pkt:0,darts:0,co100:0},story:{},erg:{},chronik:[],bester:65};
}
const zielPunkte=r=>30+3000*Math.pow((65-r)/64,2.6);
const profi=id=>id?(S?.namen?.[id]?{...PROFIS[id-1],...S.namen[id]}:PROFIS[id-1]):{id:0,name:S.spieler.name,nick:S.spieler.nick,nat:S.spieler.nat,look:meinLook()};
const ware=(l,id)=>l.find(x=>x.id===id)||l[0];
function meinLook(){ const t=ware(TRIKOTS,S.eq.trikot); return {...S.spieler.look,farbe:t.id==='shirt'?S.spieler.look.farbe:t.f,muster:t.m}; }
function rangliste(){ return [{id:0,p:S.punkte},...S.npcs.map((n,i)=>({id:i+1,p:n.p}))].sort((a,b)=>b.p-a.p||b.id-a.id); }
const meinRang=()=>rangliste().findIndex(x=>x.id===0)+1;
const eff=()=>{ const d=ware(DARTS,S.eq.darts); return {pra:S.werte.pra+d.pra,dop:S.werte.dop+d.dop,ner:klemm(S.werte.ner+S.stimmung*.6,1,99),aus:S.werte.aus,ruhe:1-ware(FLIGHTS,S.eq.flights).ruhe*.02}; };
function rating(id){ if(id===0) return 30+.6*(S.werte.pra+S.werte.dop)/2; let r=S.npcs[id-1].r+(S.saison-1)*3.5;
  if(id===RIVALE){ const st=STUFEN.findIndex(x=>x.k===(S.turnier?.k||'K')); r=Math.max(r,[42,57,69,81,91][st]+(S.saison-1)*2,(S.form||0)-2); } return Math.min(110,r); }
const stufeVon=k=>STUFEN.findIndex(x=>x.k===k);
const format=(k,r)=>{ const q=STUFEN[stufeVon(k)].fmt[r]; return O.laenge?q:{legs:Math.max(2,q.legs-1),sets:Math.max(1,q.sets-1)}; };
const turnierName=(k,w)=>{ const n=TNAMEN[k]; return n[(w*3+(k==='L'?0:S.saison))%n.length]; };

/* --- Eigene Namen: je Zeile «Name; Spitzname; Land», Reihenfolge = Stärke. Der Rabe bleibt, weil die Story an ihm hängt. --- */
const landVon=t=>{ t=(t||'').trim().toLowerCase(); return Object.keys(NATIONEN).find(k=>k.toLowerCase()===t||NATIONEN[k][0].toLowerCase()===t); };
function namenLesen(text){ const ids=PROFIS.map(p=>p.id).filter(i=>i!==RIVALE), o={}, z=text.split('\n').map(x=>x.trim()).filter(Boolean); z.slice(0,63).forEach((x,i)=>{ const [n,s,l]=x.split(/\s*[;|\t]\s*/), p=PROFIS[ids[i]-1], name=n.replace(/^\d+[.)]\s*/,'').trim().slice(0,26); if(!name) return; const e={name,nick:(s||'').trim().slice(0,20)||(name===p.name?p.nick:name.split(' ').pop()),nat:landVon(l)||p.nat}; if(e.name!==p.name||e.nick!==p.nick||e.nat!==p.nat) o[p.id]=e; }); return {o,n:Math.min(63,z.length)}; }
const namenText=()=>PROFIS.filter(p=>p.id!==RIVALE).map(p=>{ const q=profi(p.id); return `${q.name}; ${q.nick}; ${NATIONEN[q.nat][0]}`; }).join('\n');
async function namen(){
  let wert=namenText(); setTimeout(()=>$('namenfeld').oninput=e=>wert=e.target.value);
  const w=await dialog({titel:'Namen ändern',html:`<p>Ein Spieler pro Zeile, vom stärksten zum schwächsten. Spitzname und Land kannst du weglassen.</p><textarea id="namenfeld" style="min-height:240px;word-break:normal;font-size:16px;white-space:pre;overflow-x:auto" spellcheck="false" aria-label="Spielernamen">${esc(wert)}</textarea>`,opt:['Speichern','Originalnamen','Abbrechen']}); if(w===2) return;
  const r=w===0?namenLesen(wert):{o:{}}; S.namen=r.o; O.namen=r.o; optSpeichern(); speichern(); zeige(); toast(w?'Originalnamen sind zurück':`${Object.keys(r.o).length} Spieler geändert`); }
function namenPruefen(x){ const o={}; for(const k in x||{}){ const e=x[k]; if(+k>=1&&+k<=64&&+k!==RIVALE&&e&&typeof e.name==='string'&&e.name.trim()) o[+k]={name:e.name.slice(0,26),nick:String(e.nick||'').slice(0,20),nat:NATIONEN[e.nat]?e.nat:PROFIS[k-1].nat}; } return o; }

/* --- Eigener Einlaufsong: Datei bleibt in diesem Browser (IndexedDB) --- */
const Lied={ hol:()=>IDB.hol('lied'), leg:v=>IDB.leg('lied',v),
  daten:null, async start(){ try{ const v=await this.hol(); if(v){ this.daten=v; await Ton.liedLaden(v.b,v.start||0); } }catch(e){} } };
function liedWaehlen(){ return new Promise(r=>{ const i=document.createElement('input'); i.type='file'; i.accept='audio/*,.mp3,.m4a,.ogg,.wav'; i.onchange=()=>r(i.files[0]||null); i.oncancel=()=>r(null); i.click(); }); }
async function eigenesLied(){                          // true, wenn danach ein Song bereitsteht
  if(Lied.daten){ const w=await dialog({titel:'Eigener Song',text:`Aktuell: ${Lied.daten.name}`,opt:['Diesen nehmen','Startstelle ändern','Andere Datei wählen','Abbrechen']}); if(w===0) return true; if(w===3) return false; if(w===1) return liedStart(); }
  const f=await liedWaehlen(); if(!f) return false; if(f.size>30e6){ toast('Die Datei ist zu gross (höchstens 30 MB).'); return false; }
  toast('Song wird geladen …'); try{ const b=await f.arrayBuffer(); const d=await Ton.liedLaden(b,0); Lied.daten={b,name:f.name,start:0,dauer:d}; }catch(e){ toast('Diese Datei lässt sich hier nicht abspielen. Nimm am besten eine MP3.'); return false; }
  return liedStart(); }
async function liedStart(){ const L=Lied.daten, max=Math.max(0,Math.floor(L.dauer-5)); let s=L.start; const zeit=x=>`${Math.floor(x/60)}:${String(x%60).padStart(2,'0')}`;
  setTimeout(()=>{ const r=$('liedab'); r.oninput=()=>{ s=+r.value; $('liedz').textContent=zeit(s); }; r.onchange=async()=>{ await Ton.liedLaden(L.b,s); Ton.musik('eigen'); }; });
  Ton.musik('eigen'); await dialog({titel:'Wo soll der Song starten?',html:`<p>${esc(L.name)}</p><label class="feld"><span>Start bei <b id="liedz">${zeit(s)}</b></span><input type="range" id="liedab" min="0" max="${max}" value="${s}"></label><p class="klein">Beim Loslassen hörst du die Stelle.</p>`,opt:['Übernehmen']}); Ton.musikAus();
  L.start=s; await Ton.liedLaden(L.b,s); try{ await Lied.leg(L); }catch(e){ toast('Der Song gilt nur bis zum Neuladen, Speichern ist hier blockiert.'); } return true; }

/* --- YouTube: sichtbarer Player, ein Link genügt. Läuft nur, wenn das Spiel auf einer eigenen Webseite liegt. --- */
const YT=(()=>{ const U='https://www.youtube.com'; let fr=null, bereit=false, will=false, laeuft=false, fehler=null, takt=null, zu=false, aufFehler=null;
  document.addEventListener('securitypolicyviolation',e=>{ if(/youtube/.test(e.blockedURI)) zu=true; });
  const sende=(func,args=[])=>fr?.contentWindow?.postMessage(JSON.stringify({event:'command',func,args}),U);
  addEventListener('message',e=>{ if(e.origin!==U||!fr||e.source!==fr.contentWindow) return; let d; try{ d=JSON.parse(e.data); }catch(_){ return; } if(!bereit){ bereit=true; clearInterval(takt); if(will) sende('playVideo'); }
    const st=d.event==='onStateChange'?d.info:d.info?.playerState; if(st!==undefined) laeuft=st===1; if(d.event==='onError'){ fehler=d.info; aufFehler?.(fehler); } });
  function weg(){ clearInterval(takt); fr?.remove(); fr=null; bereit=will=laeuft=false; fehler=null; aufFehler=null; $('ytbox').hidden=true; $('ytbox').style.visibility=''; }
  function lade(box,v){ weg(); fr=document.createElement('iframe'); fr.title='YouTube-Player'; fr.allow='autoplay; encrypted-media'; fr.referrerPolicy='strict-origin-when-cross-origin'; fr.src=`${U}/embed/${v.id}?enablejsapi=1&playsinline=1&rel=0&start=${v.start||0}&origin=${encodeURIComponent(location.origin)}`; box.replaceChildren(fr);
    fr.onload=()=>{ takt=setInterval(()=>fr?.contentWindow?.postMessage(JSON.stringify({event:'listening',id:1,channel:'widget'}),U),250); }; }
  function lies(text){ const t=String(text).trim(); let id=null, s=0; if(/^[\w-]{11}$/.test(t)) return {id:t,start:0}; try{ const u=new URL(/^https?:/i.test(t)?t:'https://'+t), h=u.hostname.replace(/^(www|m|music)\./,''); if(h==='youtu.be') id=u.pathname.slice(1,12); else if(h==='youtube.com') id=u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1]; const z=u.searchParams.get('t')||u.searchParams.get('start')||''; const m=z.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/); if(m) s=(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0); }catch(e){ return null; } return id&&/^[\w-]{11}$/.test(id)?{id,start:s}:null; }
  return {lies,weg,gueltig:v=>v&&/^[\w-]{11}$/.test(v.id)?{id:v.id,start:Math.max(0,Math.min(36000,Math.floor(+v.start)||0))}:null,
    async moeglich(){ if(!/^https?:$/.test(location.protocol)) return false; if(zu) return false; const i=document.createElement('iframe'); i.hidden=true; i.src=U+'/embed/'; document.body.append(i); for(let k=0;k<9&&!zu;k++) await new Promise(r=>setTimeout(r,100)); i.remove(); return !zu; },
    vorladen(v){ const b=$('ytbox'); lade(b,v); b.hidden=false; b.style.visibility='hidden'; },
    spiele(){ if(!fr) return; $('ytbox').style.visibility=''; will=true; sende('playVideo'); },
    probe(box,v,f){ lade(box,v); aufFehler=f; will=true; }, get laeuft(){return laeuft}, get fehler(){return fehler}, get gesperrt(){return zu||!/^https?:$/.test(location.protocol)}};
})();
const meinYT=()=>S?.spieler.yt||null;
{ const spiel=Ton.musik, aus=Ton.musikAus;             // YouTube klinkt sich in die normale Musiksteuerung ein
  Ton.musik=id=>{ if(id!=='youtube') return spiel(id); aus(); const v=meinYT(); if(!O.ton) return; if(!v||YT.gesperrt) return spiel('rock'); if($('ytbox').hidden) YT.vorladen(v); YT.spiele(); };
  Ton.musikAus=()=>{ aus(); YT.weg(); }; }
const sek=t=>{ const m=String(t).trim().match(/^(?:(\d+):)?(\d+)$/); return m?(+m[1]||0)*60+ +m[2]:0; }, minsek=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
async function youtubeWaehlen(alt){
  if(!await YT.moeglich()){ await dialog({titel:'YouTube geht hier nicht',text:'Claude und lokal geöffnete Dateien blockieren den YouTube-Player. Sobald das Spiel auf einer eigenen Webseite liegt, zum Beispiel bei GitHub Pages, kannst du hier einen Link einfügen. Bis dahin nimm «Eigener Song» mit einer Musikdatei.',opt:['Verstanden']}); return null; }
  let link=alt?`https://youtu.be/${alt.id}`:'', ab=alt?minsek(alt.start):'0:00';
  for(;;){ setTimeout(()=>{ const l=$('ytlink'), s=$('ytab'), m=$('ytmeld'); l.oninput=()=>{ link=l.value; const v=YT.lies(link); if(v?.start){ ab=s.value=minsek(v.start); } }; s.oninput=()=>ab=s.value;
      $('ythoer').onclick=()=>{ const v=YT.lies(link); if(!v){ m.textContent='Das ist kein gültiger YouTube-Link.'; return; } v.start=sek(ab); m.textContent='Startet er nicht von selbst, tippe auf den Player.'; $('ytprobe').hidden=false; YT.probe($('ytprobe'),v,f=>m.textContent=f===101||f===150?'Dieses Video darf nicht auf anderen Seiten laufen. Versuch eine andere Fassung, zum Beispiel ein Lyric-Video.':'Dieses Video lässt sich nicht abspielen.'); }; });
    const w=await dialog({titel:'Song von YouTube',html:`<label class="feld" style="margin:0"><span>Link zum Video</span><input id="ytlink" type="url" inputmode="url" autocomplete="off" placeholder="https://youtu.be/…" value="${esc(link)}"></label><label class="feld" style="margin:0"><span>Start bei (Minuten:Sekunden)</span><input id="ytab" autocomplete="off" value="${esc(ab)}"></label><button class="k h" id="ythoer">Anhören</button><div id="ytprobe" hidden></div><p class="klein" id="ytmeld" role="status"></p>`,opt:['Übernehmen','Abbrechen']}); YT.weg(); if(w) return null;
    const v=YT.lies(link); if(v){ v.start=sek(ab); return v; } toast('Das ist kein gültiger YouTube-Link.'); } }
async function musikWahl(k,setzen){ if(k==='youtube'){ const z=S&&!E?S.spieler:E, v=await youtubeWaehlen(z.yt); if(!v) return; z.yt=v; setzen(k); return; } if(k==='eigen'){ if(!await eigenesLied()) return; } setzen(k); Ton.musik(k); clearTimeout(AKTION.m); AKTION.m=setTimeout(Ton.musikAus,7000); }
const musikHtml=(a,an)=>`<div class="wahl">${MUSIK.map(([k,t])=>`<button data-a="${a}:${k}" class="${an===k?'an':''}" aria-pressed="${an===k}">${k==='eigen'&&Lied.daten?'Eigener Song: '+esc(Lied.daten.name.slice(0,24)):t}</button>`).join('')}</div>`;

/* --- Turnier --- */
function feldWaehlen(k){ const st=STUFEN[stufeVon(k)]; const l=rangliste().filter(x=>x.id).map(x=>x.id); let p=k==='W'?l.slice(0,st.feld):Kern.mische(l.slice(st.pool[0]-1,st.pool[1])); return p; }
function turnierStart(k){
  const st=STUFEN[stufeVon(k)], n=st.feld; let g=feldWaehlen(k).filter(i=>i!==RIVALE).slice(0,n-2); g=Kern.mische(g);
  const platz=Array(n).fill(null); platz[0]=0; const rz=Math.log2(n), rr=1+(Math.random()*(rz-1)|0); platz[(1<<rr)+(Math.random()*(1<<rr)|0)]=RIVALE; for(let i=0;i<n;i++) if(platz[i]===null) platz[i]=g.pop();
  const maske=Math.random()*n|0; const ids=platz.map((_,i)=>platz[i^maske]);
  S.turnier={k,woche:S.woche,name:turnierName(k,S.woche),baum:Kern.neuerBaum(ids),darts:0,fertig:false}; speichern();
}
const simRat=id=>rating(id)+(id===RIVALE?12:0);
function turnierWeiter(gewonnen){                      // nach dem eigenen Match
  const t=S.turnier, st=STUFEN[stufeVon(t.k)], fmt=r=>format(t.k,r);
  if(gewonnen){ Kern.spieleRunde(t.baum,simRat,fmt); if(!Kern.naechsteRunde(t.baum)) return turnierEnde(); }
  else { Kern.spieleZuEnde(t.baum,simRat,fmt); return turnierEnde(); }
  return null;
}
function punkteVerteilen(baum,st){ const pl=Kern.platzierungen(baum); for(const id in pl) if(+id) S.npcs[id-1].p+=st.pkt[pl[id]]; return pl; }
function turnierEnde(){
  const t=S.turnier, st=STUFEN[stufeVon(t.k)], vor=meinRang(), pl=punkteVerteilen(t.baum,st)[0]??0, sieg=Kern.champion(t.baum);
  const fansPlus=Math.round(st.fans*(.4+pl*.7)*(1+ware(TRIKOTS,S.eq.trikot).fans/100));
  S.punkte+=st.pkt[pl]; S.geld+=st.preis[pl]; S.stat.preis+=st.preis[pl]; S.fans+=fansPlus; t.fertig=true;
  if(sieg===0){ S.stat.titel[t.k]=(S.stat.titel[t.k]||0)+1; sponsor('titel',1); }
  S.erg[t.woche+t.k]=sieg; const nach=meinRang(); S.bester=Math.min(S.bester,nach); S.chronik.unshift({s:S.saison,w:t.woche,n:t.name,pl,von:st.preis.length-1}); S.chronik.length=Math.min(S.chronik.length,30);
  speichern(); return {pl,sieg,preis:st.preis[pl],pkt:st.pkt[pl],fans:fansPlus,vor,nach};
}
function plText(pl,von){ return pl===von?'Titel':pl===von-1?'Final':pl===von-2?'Halbfinal':pl===von-3?'Viertelfinal':pl===0?'Erste Runde':'Achtelfinal'; }
async function wocheWeiter(){
  for(const k of KALENDER[S.woche-1]) if(S.erg[S.woche+k]===undefined){ const st=STUFEN[stufeVon(k)]; const b=Kern.neuerBaum(Kern.mische(feldWaehlen(k).slice(0,st.feld))); if(b.runden[0].length*2===st.feld){ S.erg[S.woche+k]=Kern.spieleZuEnde(b,rating,r=>format(k,r)); punkteVerteilen(b,st); } }
  S.npcs.forEach((n,i)=>{ n.p+=(zielPunkte(i+1)*(.8+Math.random()*.4)-n.p)*.05; });
  const r=S.npcs[RIVALE-1]; if(S.punkte>60) r.p=Math.max(r.p,S.punkte*(.75+Math.random()*.32));
  S.turnier=null; S.live=null; S.train=3; S.stimmung=Math.round(S.stimmung*.6);
  for(const a of [...S.spons]){ const s=SPONSOREN.find(x=>x.id===a.id); S.geld+=s.woche; if(--a.rest<=0){ S.spons=S.spons.filter(x=>x!==a); toast(`${s.name}: Ziel verpasst, Vertrag beendet.`); } }
  if(++S.woche>KALENDER.length) await saisonEnde(); speichern(); zeige();
}
async function saisonEnde(){
  const r=meinRang(), wm=S.erg[KALENDER.length+'W']; const wn=profi(wm||0).name;
  await dialog({titel:`Saison ${S.saison} ist vorbei`,html:`<div class="zahlen"><div><b>${r}.</b><span>Weltrangliste</span></div><div><b>${S.chronik.filter(c=>c.s===S.saison&&c.pl===c.von).length}</b><span>Titel dieses Jahr</span></div><div><b>${tsd(S.fans)}</b><span>Fans</span></div></div><p>Weltmeister: <b>${esc(wn)}</b>. In der neuen Saison werden die Ranglistenpunkte gekürzt und alle Gegner stärker.</p>`,opt:[`Saison ${S.saison+1} starten`]});
  S.saison++; S.woche=1; S.erg={}; Sicher.kopie(S,'Saisonwechsel'); S.punkte=Math.round(S.punkte*.7); S.npcs.forEach(n=>n.p*=.85); speichern(); if(S.saison===2) await geschichte('s2');
}
async function geschichte(k){ if(S.story[k]) return; S.story[k]=1; speichern(); await dialog({titel:STORY[k][0],text:STORY[k][1],bild:PROFIS[RIVALE-1].look}); }

/* --- Sponsoren --- */
function sponsor(art,n){ for(const a of [...S.spons]){ const s=SPONSOREN.find(x=>x.id===a.id); if(s.art!==art) continue; a.stand+=n; if(a.stand>=s.ziel){ S.geld+=s.geld; S.sFertig[s.id]=S.saison; S.spons=S.spons.filter(x=>x!==a); Ton.kauf(); toast(`${s.name}: Ziel erreicht! ${chf(s.geld)} Prämie`); } } }

/* ===== EINGABE: ziehen zum Zielen, nach oben wischen zum Werfen ===== */
const Ein=(()=>{
  let o=null, r=null, ptr=null, h=[], fl=null, ziel={x:0,y:60}, zoom=1, t=0, lade=null, taste={}, streu=1, gefroren=null;
  const wo={x:0,y:0};
  const ref=()=>klemm(Welt.H,480,900);
  function werteFuer(x,y){ const e=o.eff, rr=Math.hypot(x,y), dop=(rr>150&&rr<182)||rr<12; const nerv=1+o.druck*1.7*(1-e.ner/115), mue=1+o.muede*.65*(1-e.aus/140), d=dop?lerp(1.2,.62,e.dop/100):1, s=[.72,1,1.22][O.schwer];
    return {amp:lerp(18,6,klemm(e.pra/100,0,1.08))*nerv*mue*d*s, sig:lerp(6.4,3,klemm(e.pra/100,0,1.08))*(1+(nerv-1)*.5)*d*e.ruhe*s}; }
  function schwank(tt,a){ const p=o.druck; return {x:a*(.62*Math.sin(tt*1.25)+.3*Math.sin(tt*2.9+1)+p*.25*Math.sin(tt*7.3)), y:a*(.62*Math.sin(tt*1.7+2)+.3*Math.sin(tt*2.3+.4)+p*.25*Math.sin(tt*8.1+1))}; }
  function werfen(v,quer,start){
    const w=werteFuer(ziel.x,ziel.y), s=start||schwank(t,w.amp); const e=Math.log2(v/O.ideal); let fy=0, txt='Gutes Tempo';
    if(Math.abs(e)>.6){ fy=Math.sign(e)*Math.min(46,(Math.abs(e)-.6)*34); txt=e>0?'Zu hart':'Zu sanft'; }
    if(!lade) O.ideal=klemm(lerp(O.ideal,v,.07),1.1,6); const fx=Math.abs(quer)>.3?Math.sign(quer)*Math.min(26,(Math.abs(quer)-.3)*26):0; if(fx&&!fy) txt='Schräg gewischt';
    const u={x:ziel.x+s.x+fx+gauss()*w.sig, y:ziel.y+s.y+fy+gauss()*w.sig}; Welt.fadenkreuz(0,0,0,false); const q=r; o=null; r=null; ptr=null; fl=null; lade=null; gefroren=null; $('ladung').hidden=true;
    if(q){ const te=$('tempo'); te.textContent=txt; te.style.opacity=1; setTimeout(()=>te.style.opacity=0,900); q(u); }
  }
  const c=$('c');
  c.addEventListener('pointerdown',e=>{ Ton.an(); if(!o){ if(api.tipp) api.tipp(); return; } if(ptr!==null) return; ptr=e.pointerId; try{c.setPointerCapture(ptr);}catch(_){} h=[{t:e.timeStamp,x:e.clientX,y:e.clientY,zx:ziel.x,zy:ziel.y,s:t}]; fl=null; });
  c.addEventListener('pointermove',e=>{ const l=e.getCoalescedEvents?.(); (l?.length?l:[e]).forEach(x=>zieh(x,e.pointerId)); });
  function zieh(e,id){ if(!o||id!==ptr) return; const l=h[h.length-1], dt=e.timeStamp-l.t; if(dt<=0&&l.x===e.clientX&&l.y===e.clientY) return;
    const k=Welt.mmProPx(); if(!fl){ ziel.x=klemm(ziel.x+(e.clientX-l.x)*k,-215,215); ziel.y=klemm(ziel.y-(e.clientY-l.y)*k,-215,215); }
    h.push({t:e.timeStamp,x:e.clientX,y:e.clientY,zx:ziel.x,zy:ziel.y,s:t}); if(h.length>40) h.shift(); tempo(); }
  function tempo(){
    const n=h[h.length-1]; let i=h.length-1; while(i>0&&n.t-h[i-1].t<=55) i--; const a=h[i], dt=Math.max(8,n.t-a.t)/1000, vy=(a.y-n.y)/ref()/dt, vx=(n.x-a.x)/ref()/dt;
    if(!fl&&vy>.95&&vy>Math.abs(vx)*.9&&a.y-n.y>10){          // Wischbeginn suchen: dort lag das Ziel
      let j=h.length-1; while(j>0){ const p=h[j-1],q=h[j], v=(p.y-q.y)/ref()/Math.max(.004,(q.t-p.t)/1000); if(v<.4||n.t-p.t>260) break; j--; }
      fl={max:vy,y0:h[j].y,x0:h[j].x,zu:h[j]}; ziel={x:h[j].zx,y:h[j].zy}; gefroren=schwank(h[j].s,werteFuer(ziel.x,ziel.y).amp);
    }
    if(fl){ fl.max=Math.max(fl.max,vy); if(vy<.25&&n.t-a.t>40){ fl=null; gefroren=null; } }
  }
  function hoch(e){ if(e.pointerId!==ptr) return; if(o&&e.type==='pointerup'&&h.length&&Math.abs(e.clientY-h[h.length-1].y)>3) zieh(e,ptr); ptr=null; if(!o||!fl){ fl=null; return; } const n=h[h.length-1]; if(e.type==='pointerup'&&e.timeStamp-n.t<130&&fl.y0-n.y>ref()*.035){ const dy=fl.y0-n.y; werfen(fl.max,(n.x-fl.x0)/dy,gefroren); } else { fl=null; gefroren=null; } }
  c.addEventListener('pointerup',hoch); c.addEventListener('pointercancel',hoch); c.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('keydown',e=>{ if(!o||!$('huelle').hidden) return; if(e.key.startsWith('Arrow')){ taste[e.key]=e.shiftKey?3:1; e.preventDefault(); } if(e.code==='Space'&&!lade){ e.preventDefault(); if(!e.repeat){ lade={t:0}; $('ladung').hidden=false; } } });
  addEventListener('keyup',e=>{ delete taste[e.key]; if(e.code==='Space'&&lade&&o){ e.preventDefault(); const p=lade.t; werfen(O.ideal*Math.pow(2,(p-.5)*4),0); } });
  function bild(dt){
    if(!o) return; t+=dt; const v=80*dt; if(taste.ArrowLeft) ziel.x-=v*taste.ArrowLeft; if(taste.ArrowRight) ziel.x+=v*taste.ArrowRight; if(taste.ArrowUp) ziel.y+=v*taste.ArrowUp; if(taste.ArrowDown) ziel.y-=v*taste.ArrowDown;
    if(lade){ lade.t=Math.min(1,lade.t+dt*.9); $('ladung').firstElementChild.style.width=lade.t*100+'%'; }
    const w=werteFuer(ziel.x,ziel.y); streu+=(w.sig*1.9-streu)*.15; const s=gefroren||schwank(t,w.amp); wo.x=ziel.x+s.x; wo.y=ziel.y+s.y; Welt.fadenkreuz(wo.x,wo.y,streu);
    zoom+=((ptr!==null||o.zoom||Object.keys(taste).length?1.75:1)-zoom)*Math.min(1,dt*5); if(ptr!==null||Object.keys(taste).length) o.zoom=true;
    if(o.puls){ o.pt=(o.pt||0)-dt; if(o.pt<=0){ o.pt=lerp(1.1,.55,o.druck); Ton.puls(); } } if(o.tick) o.tick(dt); kameraBrett(zoom,ziel);
  }
  const api={bild,tipp:null, start(opt){ o=opt; zoom=opt.zoom?1.75:zoom; h=[]; ptr=null; fl=null; gefroren=null; return new Promise(q=>r=q); }, stop(){ o=null; r=null; lade=null; $('ladung').hidden=true; Welt.fadenkreuz(0,0,0,false); },
    abbruch(){ if(r){ const q=r; api.stop(); q(null); } }, get aktiv(){return !!o}, get wo(){return wo}, setZiel(x,y){ziel={x,y};}, werfeAuf(x,y){ if(r){ const q=r; api.stop(); q({x,y}); } }};
  return api;
})();
function brettMasse(){ const q=Welt.W>Welt.H, oben=q?0:92, unten=q?0:138, frei=Welt.H-oben-unten-12, breit=q?Welt.W*.5:Welt.W*.97; const px=Math.min(breit,frei)/4.75; return {d:Welt.H/(2*Math.tan(35*Math.PI/360)*px),sy:(unten-oben)/2/Welt.H}; }
function kameraBrett(zoom=1,z={x:0,y:0},o={}){ const b=brettMasse(), k=(zoom-1)/.75*.62; Welt.kamera([z.x/100*k,Welt.BY+z.y/100*k,b.d/zoom],[z.x/100*k,Welt.BY+z.y/100*k,0],{sy:b.sy,k:7,...o}); }

/* ===== MATCH ===== */
let M=null, figIch=null, figGeg=null;                    // M = {m, geg, stufe, k, finale, runde}
function hud(){
  const m=M.m; $('stand').innerHTML=[0,1].map(p=>{ let n=p?M.geg.name:S.spieler.name; if(n.length>13&&n.includes(' ')) n=n.split(' ').pop(); return `<div class="sp1 ${m.dran===p&&m.sieger===null?'dran':''}"><div class="n ${m.legAnwurf===p?'aw':''}" ${m.legAnwurf===p?'title="hat Anwurf"':''}>${esc(n)}</div><div class="r">${m.rest[p]}</div><div class="a">${m.sets>1?`Sets ${m.s[p]} · `:''}Legs ${m.l[p]}</div><div class="a">Average ${dez(Kern.liveAverage(m,p))}</div></div>`; }).join('');
  zeigeWuerfe(m.wurf); const e=Kern.entscheidend(m), c=Kern.checkout(m.rest[m.dran],3-m.wurf.length);
  $('weg').innerHTML=c?`${e==='match'?'Matchdart: ':e==='set'?'Satzdart: ':'Checkout: '}${c.map(t=>`<em>${t}</em>`).join('')}`:m.rest[m.dran]<=170?`Kein Finish möglich, stell mit <em>${Kern.stellwurf(m.rest[m.dran],3-m.wurf.length)}</em>`:m.dran===0&&S.stat.matches<2?'Ziehen zum Zielen, nach oben wischen zum Werfen':'';
  $('pulsi').style.width=(14+Kern.druck(m,0,M.stufe,M.finale)*86)+'%'; $('pulsz').style.visibility=m.dran===0?'visible':'hidden';
  Welt.anzeige([0,1].map(p=>[p?M.geg.name:S.spieler.name,m.rest[p],m.sets>1?`Sets ${m.s[p]}  Legs ${m.l[p]}`:`Legs ${m.l[p]}`,m.dran===p]));
}
function zeigeWuerfe(w,summe=w.reduce((a,x)=>a+x.v,0)){ $('wuerfe').innerHTML=[0,1,2].map(i=>w[i]?`<i class="g">${w[i].t}</i>`:'<i></i>').join('')+`<b>${summe||''}</b>`; }
const muede=()=>klemm((M.m.st[0].darts+(S.turnier?.darts||0)*.4)/(110+S.werte.aus*5),0,1);
const dartF=()=>({farbe:ware(DARTS,S.eq.darts).f,flight:ware(FLIGHTS,S.eq.flights).f});

async function matchStarten(){
  const t=S.turnier, p=Kern.paarung(t.baum,0), rn=t.baum.runden.length-1, gid=p.a===0?p.b:p.a, st=stufeVon(t.k);
  if(!S.live) await geschichte(t.k==='K'?'start':t.k);
  if(gid===RIVALE&&!S.live) await interview('rivale');
  const fin=t.baum.runden[rn].length===1, f=format(t.k,rn);
  if(!S.live) S.live={m:Kern.neuesMatch({...f,anwurf:Math.random()<.5?0:1}),geg:{id:gid,avg:Math.max(26,rating(gid)+gauss()*3+[-9,1,8][O.schwer]-(t.k==='K'?6:0))},neu:true};
  const g=profi(gid); M={m:S.live.m,geg:{...g,avg:S.live.geg.avg},stufe:st,k:t.k,finale:fin,runde:RUNDEN(t.baum.runden[rn].length)};
  document.activeElement?.blur(); $('menue').hidden=true; Welt.baueOrt(st); Ton.ort(st); hubFigurWeg(); figIch=Welt.figur(meinLook()); figGeg=Welt.figur(g.look);
  if(S.live.neu){ S.live.neu=false; speichern(); await einlauf(); } figIch.g.visible=figGeg.g.visible=false; $('hud').hidden=false; $('pause').hidden=false; hud(); Ein.setZiel(0,40); kameraBrett(1,undefined,{hart:true});
  if(!O.tut){ O.tut=true; optSpeichern(); await dialog({titel:'So wirfst du',html:`<p><b>Zielen:</b> Finger oder Maus gedrückt halten und ziehen. Das Fadenkreuz bewegt sich mit.</p><p><b>Werfen:</b> zügig nach oben wischen und loslassen. Gleichmässiges Tempo trifft genau. Zu hart fliegt zu hoch, zu sanft zu tief.</p><p><b>Ziel:</b> von 501 auf genau 0, der letzte Dart muss ins Double (äusserer Ring) oder ins Bull.</p><p class="klein">PC-Tastatur: Pfeiltasten zielen, Leertaste halten und im markierten Bereich loslassen.</p>`,opt:['Los geht’s']}); }
  await matchSchleife();
}
async function einlauf(){
  const L=Welt.lang, z=$('einl'), ab=()=>{Welt.setWarp(80);}; Ein.tipp=ab; $('hud').hidden=true; const an=(p,geg)=>{ z.className=geg?'geg':''; z.innerHTML=`<b>${esc(p.name)}</b><span>${flagge(p.nat)} «${esc(p.nick)}»${geg?` · ${STILE[p.stil][0]}, stark: ${EIGEN[p.stark]}, schwach: ${EIGEN[p.schwach]}`:''}</span>`; z.hidden=false; };
  const gang=async(f,ms,v)=>{ f.g.visible=true; f.gehen=1; f.g.rotation.y=Math.PI; const a=Math.min(L,92),b=33;
    await Welt.lauf(ms*.55,t=>{ const zz=lerp(a,lerp(a,b,.55),t); f.g.position.set(0,0,zz); Welt.kamera([3.5-t*5,15,zz-(v?31:19)],[0,12.5,zz],{fov:46,sy:v?-.1:.08,k:12,hart:t<.02}); });
    await Welt.lauf(ms*.45,t=>{ const zz=lerp(lerp(a,b,.55),b,t); f.g.position.z=zz; Welt.kamera([-4,18,zz+(v?26:19)],[0,15,zz-30],{fov:52,sy:v?-.12:.05,k:12,hart:t<.02}); }); f.gehen=0; };
  const yt=S.spieler.musik==='youtube'&&meinYT()&&!YT.gesperrt&&O.ton; if(yt) YT.vorladen(meinYT()); figIch.g.visible=false; Welt.anzeige(M.geg.nick); an(M.geg,true); Welt.jubel(M.geg.id===RIVALE?.15:.5); Ton.jubel(.5); await gang(figGeg,2600); figGeg.g.visible=false;
  Welt.anzeige(S.spieler.nick); an(profi(0)); Ton.musik(S.spieler.musik); if(yt){ for(let i=0;i<14&&!YT.laeuft&&YT.fehler===null;i++) await Welt.warte(250); if(YT.fehler!==null){ YT.weg(); Ton.musik('rock'); toast('Das YouTube-Video lässt sich nicht abspielen.'); } } Ton.ruf('einlauf'); const tj=setInterval(()=>Welt.jubel(.75),400); Ton.jubel(.8); await gang(figIch,yt?14000:7500,yt&&!$('ytbox').hidden); clearInterval(tj); z.hidden=true; Ton.musikAus();
  Ein.tipp=null; Welt.setWarp(1); ansage(M.runde,`${M.m.sets>1?`Erster auf ${M.m.sets} Sets`:`Erster auf ${M.m.legs} Legs`} · ${M.m.dran?M.geg.name:S.spieler.name} beginnt`,1700,true); Welt.kamera([0,22,52],[0,17,0],{fov:48,k:3}); Ton.ruf('start'); await Welt.warte(1500);
}
async function matchSchleife(){
  const m=M.m; Ton.stille(1);
  for(;;){
    const p=m.dran; S.live.m=JSON.parse(JSON.stringify(m)); speichern(); hud(); const ev=p===0?await ichWerfe():await gegWirft();
    if(ev.match) return matchEnde(ev);
    if(ev.leg){ await legPause(ev); }
    Welt.raeumeDarts(); 
  }
}
async function legPause(ev){
  const n=ev.p?M.geg.name:S.spieler.name; Ton.ruf(ev.set?'satz':'leg'); ansage(ev.set?'Satz':'Leg',`${n} · ${ev.checkout} gecheckt`,1700); if(ev.p===0){ Ton.jubel(.8); Welt.jubel(.9);} else { Ton.jubel(.35); Welt.jubel(.35);} 
  await Welt.warte(700); Welt.raeumeDarts(); hud(); if(M.stufe>1||ev.set){ Welt.kamera([0,16,24],[0,8,70],{fov:55,k:4}); await Welt.warte(1300);} else await Welt.warte(700);
  const w=m=>m.dran?M.geg.name:S.spieler.name; toast(`${w(M.m)} hat Anwurf`); if(M.m.l[0]===M.m.legs-1&&M.m.l[1]===M.m.legs-1&&(M.m.sets===1||(M.m.s[0]===M.m.sets-1&&M.m.s[1]===M.m.sets-1))) Ton.ruf('letztes');
}
async function ichWerfe(){
  const m=M.m; figGeg.g.visible=false; let ev, zoom=false; kameraBrett(1);
  for(;;){
    hud(); const e=Kern.entscheidend(m), dr=Kern.druck(m,0,M.stufe,M.finale), mt=e==='match'; Ton.stille(mt?.12:e?.5:1); if(m.wurf.length===0&&Kern.checkout(m.rest[0])) Ton.ruf('brauche',m.rest[0]);
    const w=await Ein.start({eff:eff(),druck:dr,muede:muede(),puls:dr>.35,zoom}); zoom=true; if(mt) kameraBrett(1.3,{x:w.x,y:w.y});
    if(mt){ const s=()=>Welt.setWarp(6); Ein.tipp=s; } await Welt.flug(w.x,w.y,{...dartF(),zeitlupe:mt}); Ein.tipp=null; Welt.setWarp(1);
    const h=Kern.trefferBei(w.x,w.y); treffer(h); ev=Kern.wirf(m,h); if(!ev.ende){ hud(); if(h.m===3){ Welt.jubel(.25);} if(m.wurf.length===2&&ev.summe===120&&m.wurf.every(x=>x.t==='T20')) { Ton.jubel(.4); Welt.jubel(.5);} await Welt.warte(mt?500:120); continue; }
    await aufnahmeEnde(ev,mt); return ev;
  }
}
function treffer(h){ Ton.einschlag(); if(h.v===0) Ton.draht(); if(h.v===0&&navigator.vibrate) try{navigator.vibrate(30)}catch(e){} }
async function aufnahmeEnde(ev,war){
  const m=M.m, p=ev.p; if(ev.match) return; $('pulsz').style.visibility='hidden';
  if(ev.bust){ ansage('Überworfen',`Zurück auf ${ev.rest}`,1300,true); Ton.raunen(); Ton.ruf('bust'); await Welt.warte(1200); return; }
  if(ev.leg) return; const s=ev.summe;
  document.querySelectorAll('.sp1 .r')[p].textContent=ev.rest; const w=$('wuerfe'); zeigeWuerfe(ev.w||[],s); 
  if(s===180){ if(p===0){ sponsor('w180',1);} Ton.ruf(180); ansage('180!',p?M.geg.name:'',2200); Welt.anzeige('180!'); Ton.jubel(p?.7:1.2); Welt.jubel(1); kameraBrett(1.7,{x:0,y:103}); await Welt.warte(900); Welt.kamera([6,18,20],[-4,6,75],{fov:56,k:5}); await Welt.warte(1500); return; }
  Ton.ruf(s||'null'); if(s>=100){ ansage(String(s),'',900); Ton.jubel(p?.3:.55); Welt.jubel(.4);} else if(war) Ton.raunen(); await Welt.warte(p?650:750);
}
async function gegWirft(){
  const m=M.m, g=M.geg, st=g.stil, tempo={blitz:.6,denker:1.7,showman:1.15,metronom:1,risiko:.95,neunzehn:1}[st]||1; let ev, i=0; const wl=[];
  const auto=O.auto, skip=()=>Welt.setWarp(80); if(auto) skip(); else { $('skip').hidden=false; } M.skip=skip;
  const F=figGeg; F.g.visible=true; F.g.position.set(1.4,0,25.6); F.g.rotation.y=Math.PI;
  for(;;){
    const e=Kern.entscheidend(m), mt=e==='match', dr=Kern.druck(m,1,M.stufe,M.finale); hud(); Ton.stille(mt?.2:1);
    if(i===0&&!auto){ Welt.kamera([7.5,18.4,44],[-.8,15.6,0],{fov:Welt.W>Welt.H?38:52,sy:.02,k:6}); F.wurf=1; F.streck=0; await Welt.warte(620*tempo+300); } else { kameraBrett(1.05); await Welt.warte(420*tempo); }
    const w=Kern.kiWurf(m,g,dr,klemm(m.st[1].darts/300,0,1)); if(i===0) Welt.lauf(170,t=>{F.streck=t;});
    if(mt&&!auto){ F.g.visible=false; } await Welt.flug(w.x,w.y,{farbe:'#8f979d',flight:g.look.farbe,zeitlupe:mt&&!auto,von:i===0?[3.4,19.6,23]:[-.6,16.6,20]}); if(i===0){ kameraBrett(1.05); }
    const h=Kern.trefferBei(w.x,w.y); treffer(h); wl.push(h); ev=Kern.wirf(m,h); i++;
    if(ev.ende) break;
  }
  F.wurf=0; F.g.visible=false; $('skip').hidden=true; ev.w=wl; Welt.setWarp(1); await Welt.warte(120); if(!ev.bust&&!ev.leg&&auto) toast(`${g.name}: ${wl.map(x=>x.t).join(', ')} = ${ev.summe}`); await aufnahmeEnde(ev,false); return ev;
}
async function matchEnde(ev){
  const m=M.m, sieg=ev.p===0, st=m.st[0], av=Kern.average(st), t=S.turnier, x=S.stat, titel=sieg&&M.finale, rabe=M.geg.id===RIVALE; $('pause').hidden=true;
  hud(); document.querySelectorAll('.sp1 .r')[ev.p].textContent=0;
  // Spielstand zuerst sichern, dann feiern
  const pa=Kern.paarung(t.baum,0), a=m.sets>1?m.s:m.l; const ich=pa.a===0; pa.sa=ich?a[0]:a[1]; pa.sb=ich?a[1]:a[0]; pa.w=sieg?0:M.geg.id; t.darts+=st.darts;
  x.matches++; if(sieg) x.siege++; x.w180+=st.w180; x.co100+=st.co100; x.pkt+=st.pkt; x.darts+=st.darts; x.maxCo=Math.max(x.maxCo,st.maxCo); const neuBest=av>x.bestAvg; x.bestAvg=Math.max(x.bestAvg,av); if(st.darts>8) S.form=S.form?S.form*.75+av*.25:av; if(rabe) sieg?S.rab.s++:S.rab.n++;
  const ep=sieg?(M.stufe>1?2:1):0; S.ep+=ep; S.live=null; if(sieg) sponsor('siege',1); if(st.co100) sponsor('co100',1); if(st.maxCo>=60) sponsor('co60',1); if(sieg&&av>70) sponsor('avg70',1); if(sieg&&av>85) sponsor('avg85',1);
  S.stimmung=klemm(S.stimmung+(sieg?2:-3),-20,20); const ende=turnierWeiter(sieg); speichern();
  const n=sieg?S.spieler.name:M.geg.name; Ton.stille(1); Ton.ruf(...titel?['match',M.k==='W'?'wm':'titel']:['match']); ansage(titel?(M.k==='W'?'Weltmeister!':'Turniersieg!'):sieg?'Sieg!':'Niederlage',`${n} gewinnt ${Math.max(...a)}:${Math.min(...a)}`,3200,true); Welt.anzeige(sieg?S.spieler.nick:M.geg.nick); Ton.jubel(sieg?1.3:.6); Welt.jubel(1); await Welt.warte(700);
  Welt.raeumeDarts(); const F=sieg?figIch:figGeg; F.g.visible=true; F.g.position.set(0,0,27); F.g.rotation.y=Math.PI; F.jubelT=4; if(titel) Welt.konfetti(24); $('hud').hidden=true; const tj=setInterval(()=>Welt.jubel(sieg?1:.5),500); if(titel){ Ton.musik(S.spieler.musik); }
  Ein.tipp=()=>Welt.setWarp(20); await Welt.lauf(titel?6500:3300,q=>Welt.kamera([Math.sin(q*1.4-.5)*13,15,27-Math.cos(q*1.4-.5)*15],[0,12.5,27],{fov:50,k:9,hart:q<.02})); Ein.tipp=null; Welt.setWarp(1); clearInterval(tj); Ton.musikAus();
  const g=m.st[1], z=(l,a,b)=>`<tr><td>${a}</td><td style="text-align:center">${l}</td><td>${b}</td></tr>`, q=s=>s.dv?Math.round(s.dt/s.dv*100)+' %':'0 %';
  const info=ende?`<p><b>${ende.pl===STUFEN[M.stufe].preis.length-1?'Turniersieg':'Ausgeschieden'}:</b> ${chf(ende.preis)}, ${ende.pkt} Ranglistenpunkte, ${tsd(ende.fans)} neue Fans. Rang ${ende.vor} → <b>${ende.nach}</b>.</p>`:'';
  await dialog({titel:sieg?`Sieg gegen ${M.geg.name}`:`${M.geg.name} war stärker`,html:`<table class="vgl"><tr><th>Du</th><th></th><th>Gegner</th></tr>${z(m.sets>1?'Sets':'Legs',a[0],a[1])}${z('Average',dez(av),dez(Kern.average(g)))}${z('180er',st.w180,g.w180)}${z('140+',st.w140,g.w140)}${z('Höchster Checkout',st.maxCo||'–',g.maxCo||'–')}${z('Doppelquote',q(st),q(g))}</table>${neuBest&&x.matches>1?'<p>Neuer Bestwert beim Average!</p>':''}${ep?`<p>+${ep} Trainingspunkt${ep>1?'e':''}</p>`:''}${info}`});
  if(rabe) await dialog({titel:'Der Rabe',text:zuf(sieg?RABE_NIEDER:RABE_SIEG)+` Bilanz: ${S.rab.s} Siege, ${S.rab.n} Niederlagen.`,bild:PROFIS[RIVALE-1].look});
  if(rabe&&S.rab.s+S.rab.n>=3) await geschichte('h3');
  if(titel) await interview('titel'); else if(Math.random()<(M.stufe>1?.6:.4)) await interview(sieg?'sieg':'niederlage');
  if(titel&&M.k==='W') await dialog({titel:'Du bist Weltmeister!',text:`Vom Hausdart zum WM-Pokal: ${S.spieler.name} «${S.spieler.nick}» steht ganz oben. Deine Geschichte geht weiter, denn nächste Saison wollen alle deinen Titel.`,opt:['Weiter']});
  zumMenue('saison');
}
async function interview(art){
  const l=INTERVIEWS[art]; let i=Math.random()*l.length|0; if(art==='rivale') i=S.rab.s+S.rab.n?1:0; const [f,a]=l[i], w=await dialog({titel:'Interview',text:f,opt:a.map(x=>x[0]),bild:{haut:1,haarf:2,haar:'lang',farbe:'#e6b422'}}); const [,fa,st,re]=a[w];
  const d=Math.round(Math.min(S.fans,25000)*fa/100)+(fa>0?1+Math.round(fa/2):0); S.fans=Math.max(0,S.fans+d); S.stimmung=klemm(S.stimmung+st,-20,20); speichern(); await dialog({titel:re,html:`<p>Fans ${d>=0?'+':'−'}${tsd(Math.abs(d))} · Stimmung ${st>=0?'+':'−'}${Math.abs(st)} (wirkt auf deine Nerven)</p>`});
}
async function pause(){
  if(M?.tr){ const w=await dialog({titel:'Training',opt:['Weiter trainieren','Abbrechen (Einheit verfällt)']}); if(w){ abbrechen(); zumMenue('training'); } return; }
  const w=await dialog({titel:'Pause',opt:['Weiterspielen','Zum Menü (Match bleibt gespeichert)','Match aufgeben']}); if(w===1){ abbrechen(); zumMenue('saison'); }
  if(w===2&&await dialog({titel:'Wirklich aufgeben?',text:'Du scheidest aus dem Turnier aus.',opt:['Nein, weiterkämpfen','Ja, aufgeben']})===1){ const m=M.m; abbrechen(); if(m.sets>1) m.s=[m.s[0],m.sets]; else m.l=[m.l[0],m.legs]; m.sieger=1; await matchEnde({p:1}); }
}
function abbrechen(){ Ein.stop(); Ein.tipp=null; Welt.leeren(); Welt.setWarp(1); Welt.raeumeDarts(); Welt.markiere([]); ansage(''); $('skip').hidden=true; $('atem').hidden=true; Ton.musikAus(); Ton.stille(1); }

