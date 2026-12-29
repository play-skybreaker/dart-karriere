/* ===== KERN: Regeln, Turniere, Speicherstand. Ohne DOM, damit alles testbar ist. ===== */
const Kern = (() => {
  const SEK = [20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
  const R = {bull:6.35, ring:15.9, ti:99, ta:107, di:162, da:170};   // Millimeter
  const lerp = (a,b,t) => a+(b-a)*t;
  const klemm = (v,a,b) => Math.max(a,Math.min(b,v));
  const gauss = () => Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random());

  // x nach rechts, y nach oben, Ursprung = Bull
  function trefferBei(x,y){
    const r = Math.hypot(x,y);
    if (r <= R.bull) return {n:25,m:2,v:50,t:'Bull'};
    if (r <= R.ring) return {n:25,m:1,v:25,t:'25'};
    if (r > R.da) return {n:0,m:0,v:0,t:'0'};
    let a = Math.atan2(x,y)*180/Math.PI; if (a < 0) a += 360;
    const n = SEK[Math.floor((a+9)/18)%20];
    const m = r>=R.ti && r<=R.ta ? 3 : r>=R.di ? 2 : 1;
    return {n,m,v:n*m,t:(m===3?'T':m===2?'D':'')+n};
  }
  function feld(t){                                   // 'T20', 'D16', '5', 'Bull', '25'
    if (t==='Bull') return {n:25,m:2,v:50,t};
    if (t==='25') return {n:25,m:1,v:25,t};
    const m = t[0]==='T'?3:t[0]==='D'?2:1, n = +(m>1?t.slice(1):t);
    return {n,m,v:n*m,t};
  }
  function mitte(t){
    const f = feld(t);
    if (f.n===25) return f.m===2 ? {x:0,y:0} : {x:0,y:-11};
    const a = SEK.indexOf(f.n)*18*Math.PI/180, r = f.m===3?103:f.m===2?166:132;
    return {x:Math.sin(a)*r, y:Math.cos(a)*r};
  }

  /* --- Checkout-Wege --- */
  const DOPPELKOSTEN = {20:0,16:0,18:.4,12:.5,10:.5,8:.3,14:.8,4:.7,6:.8,2:1,1:2};
  const WUERFE = [];
  for (let n=1;n<=20;n++){ WUERFE.push([String(n),n,1+(20-n)*.01]); WUERFE.push(['T'+n,n*3,3+(20-n)*.06]); }
  WUERFE.push(['25',25,2.6],['Bull',50,4.4]);
  const wege = [null,{},{},{}];
  for (let n=1;n<=20;n++) wege[1][n*2] = {k:DOPPELKOSTEN[n]??1.4, w:['D'+n]};
  wege[1][50] = {k:4, w:['Bull']};
  for (let d=2;d<=3;d++) for (let s=2;s<=170;s++){
    let best = wege[d-1][s] || null;
    for (const [t,v,k] of WUERFE){ const r = wege[d-1][s-v]; if (r && (!best || r.k+k < best.k-1e-9)) best = {k:r.k+k, w:[t,...r.w]}; }
    if (best) wege[d][s] = best;
  }
  const checkout = (rest,darts=3) => (wege[darts] && wege[darts][rest]) ? wege[darts][rest].w : null;
  function stellwurf(rest,darts){                     // bestes Ziel, auch ohne Finish
    const c = checkout(rest,darts); if (c) return c[0];
    if (rest <= 170 && checkout(rest,3)) return checkout(rest,3)[0];
    if (rest > 230) return 'T20';
    for (const t of ['T20','T19','T18','T17']) { const f = feld(t); if (checkout(rest-f.n,3) && (rest-f.v>1)) return t; }
    return 'T20';
  }

  /* --- Match --- */
  const neueWerte = () => ({pkt:0,darts:0,w180:0,w140:0,w100:0,maxCo:0,co100:0,dv:0,dt:0,legs:0});
  function neuesMatch({legs,sets=1,anwurf=0,start=501}){
    return {start,legs,sets,setAnwurf:anwurf,legAnwurf:anwurf,dran:anwurf,rest:[start,start],vorher:start,
      wurf:[],l:[0,0],s:[0,0],sieger:null,st:[neueWerte(),neueWerte()],legNr:1};
  }
  const aufDoppel = r => (r<=40 && r%2===0 && r>0) || r===50;
  function wirf(m,h){
    if (m.sieger!==null) throw new Error('Match ist beendet');
    const p = m.dran, st = m.st[p], vor = m.rest[p], neu = vor-h.v;
    const ev = {p,h,bust:false,leg:false,set:false,match:false,ende:false,summe:0,rest:neu};
    if (aufDoppel(vor)) st.dv++;
    m.wurf.push(h); st.darts++;
    if (neu<0 || neu===1 || (neu===0 && h.m!==2)){    // Bust: Stand wie vor der Aufnahme
      m.rest[p] = m.vorher; ev.bust = ev.ende = true; ev.rest = m.vorher;
      weiter(m,1-p); return ev;
    }
    m.rest[p] = neu;
    ev.summe = m.wurf.reduce((a,w)=>a+w.v,0);
    if (neu===0){                                      // Double Out
      st.pkt += m.vorher; st.dt++; st.legs++;
      st.maxCo = Math.max(st.maxCo,m.vorher); if (m.vorher>=100) st.co100++;
      ev.leg = ev.ende = true; ev.checkout = m.vorher;
      if (++m.l[p] >= m.legs){
        ev.set = true; ev.legStand = [...m.l];
        if (++m.s[p] >= m.sets){ ev.match = true; m.sieger = p; m.wurf = []; return ev; }
        m.l = [0,0]; m.setAnwurf = 1-m.setAnwurf; m.legAnwurf = m.setAnwurf;
      } else m.legAnwurf = 1-m.legAnwurf;
      m.legNr++; m.rest = [m.start,m.start]; weiter(m,m.legAnwurf);
      return ev;
    }
    if (m.wurf.length===3){
      st.pkt += ev.summe; ev.ende = true;
      if (ev.summe===180) st.w180++; else if (ev.summe>=140) st.w140++; else if (ev.summe>=100) st.w100++;
      weiter(m,1-p);
    }
    return ev;
  }
  function weiter(m,p){ m.dran = p; m.vorher = m.rest[p]; m.wurf = []; }
  const average = st => st.darts ? st.pkt/st.darts*3 : 0;
  // Average inklusive laufender Aufnahme, damit die Anzeige nicht springt
  function liveAverage(m,p){
    const st = m.st[p]; if (!st.darts) return 0;
    const offen = p===m.dran ? m.wurf.reduce((a,w)=>a+w.v,0) : 0;
    return (st.pkt+offen)/st.darts*3;
  }
  function entscheidend(m,p=m.dran){                  // Ist der nächste Dart ein Leg-, Satz- oder Matchdart?
    if (!aufDoppel(m.rest[p])) return null;
    if (m.l[p] < m.legs-1) return 'leg';
    return m.s[p] < m.sets-1 ? 'set' : 'match';
  }
  function druck(m,p,stufe,finale){
    let d = stufe*.05 + (finale?.08:0);
    const e = entscheidend(m,p); d += e==='match'?.5:e==='set'?.28:e==='leg'?.1:0;
    if (m.rest[1-p]<=170) d += .1;
    if (m.l[0]===m.legs-1 && m.l[1]===m.legs-1) d += .12;
    return klemm(d,0,1);
  }

  /* --- Gegner --- */
  // Streuung (mm) je Average, aus Simulation dieses Kerns ermittelt
  const TAB = /*TAB*/[[14.1,60],[17.5,48],[22.7,38],[28.4,30],[33.8,25],[39.5,21],[45.2,18],[53.7,15],[60.7,13],[70.3,11],[77.7,9.5],[85.7,8],[93.6,7],[102.3,6],[111.7,5],[123.4,4]]/*ENDE*/;
  function streuung(avg){
    if (avg<=TAB[0][0]) return TAB[0][1];
    for (let i=1;i<TAB.length;i++) if (avg<=TAB[i][0]) return lerp(TAB[i-1][1],TAB[i][1],(avg-TAB[i-1][0])/(TAB[i][0]-TAB[i-1][0]));
    return TAB[TAB.length-1][1];
  }
  // g: {avg, stil, stark, schwach}
  function kiZiel(rest,darts,g={}){
    let z = stellwurf(rest,darts);
    if (z==='T20' && rest>230 && (g.stil==='neunzehn' || (g.stil==='risiko' && Math.random()<.3))) z = 'T19';
    return z;
  }
  function kiWurf(m,g,dr=0,muede=0){
    const p = m.dran, rest = m.rest[p], ziel = kiZiel(rest,3-m.wurf.length,g), f = feld(ziel);
    let a = g.avg;
    const mod = k => g.stark===k ? 1 : g.schwach===k ? -1 : 0;
    if (f.m===3) a += 5*mod('scoring');
    let s = streuung(a);
    if (f.m===2) s *= 1-.2*mod('doppel');
    s *= 1+dr*(.42-.38*mod('nerven'));
    s *= 1+muede*(.18-.16*mod('ausdauer'));
    if (m.legNr===1) s *= 1-.12*mod('start');
    if (m.l[p]<m.l[1-p] || m.s[p]<m.s[1-p]) s *= 1-.12*mod('comeback');
    if (g.stil==='metronom') s *= .97;
    if (g.stil==='blitz' && Math.random()<.07) s *= 1.7;
    const c = mitte(ziel);
    return {ziel, x:c.x+gauss()*s, y:c.y+gauss()*s};
  }
  function schnellMatch(ra,rb,legs,sets){             // Ergebnis zweier Computergegner
    const pl = 1/(1+Math.exp(-(ra-rb+gauss()*5)/13)), s = [0,0]; let l = [0,0];
    for(;;){
      const w = Math.random()<pl?0:1;
      if (++l[w]>=legs){ s[w]++; if (sets===1) return {w,a:l[0],b:l[1]}; if (s[w]>=sets) return {w,a:s[0],b:s[1]}; l=[0,0]; }
    }
  }

  /* --- Turnierbaum: runden[r][i] = {a,b,sa,sb,w} --- */
  function neuerBaum(ids){
    const r = []; for (let i=0;i<ids.length;i+=2) r.push({a:ids[i],b:ids[i+1],sa:0,sb:0,w:null});
    return {runden:[r]};
  }
  const rundenZahl = b => Math.log2(b.runden[0].length*2);
  const paarung = (b,id) => b.runden[b.runden.length-1].find(x=>x.a===id||x.b===id) || null;
  function spieleRunde(b,rat,fmt,ausser=null){        // alle offenen Paarungen ohne «ausser»
    const nr = b.runden.length-1, f = fmt(nr);
    for (const x of b.runden[nr]) if (x.w===null && x.a!==ausser && x.b!==ausser){
      const e = schnellMatch(rat(x.a),rat(x.b),f.legs,f.sets); x.sa=e.a; x.sb=e.b; x.w=e.w?x.b:x.a;
    }
  }
  function naechsteRunde(b){
    const l = b.runden[b.runden.length-1];
    if (l.length===1 || l.some(x=>x.w===null)) return false;
    b.runden.push(neuerBaum(l.map(x=>x.w)).runden[0]); return true;
  }
  const champion = b => { const l=b.runden[b.runden.length-1]; return l.length===1 ? l[0].w : null; };
  function spieleZuEnde(b,rat,fmt){ do spieleRunde(b,rat,fmt); while (naechsteRunde(b)); return champion(b); }
  // Gewonnene Runden je Teilnehmer (0 = Erstrundenaus, Anzahl Runden = Titel)
  function platzierungen(b){
    const o = {}; b.runden.forEach((r,i)=>r.forEach(x=>{ o[x.a]??=i; o[x.b]??=i; o[x.a]=Math.max(o[x.a],i); o[x.b]=Math.max(o[x.b],i); if(x.w!==null) o[x.w]=i+1; }));
    return o;
  }
  function mische(a){ a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];} return a; }

  /* --- Speichercode: DART1.<Base64url>.<Prüfsumme> --- */
  function pruef(s){ let h=2166136261; for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);} return (h>>>0).toString(36); }
  function zuCode(obj){
    const by = new TextEncoder().encode(JSON.stringify(obj)); let b=''; for (const c of by) b += String.fromCharCode(c);
    const k = btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    return 'DART1.'+k+'.'+pruef(k);
  }
  function vonCode(code){
    const t = String(code).replace(/\s+/g,'').split('.');
    if (t.length!==3 || t[0]!=='DART1') throw new Error('Das ist kein gültiger Spielstand-Code.');
    if (pruef(t[1])!==t[2]) throw new Error('Der Code ist unvollständig oder beschädigt.');
    const b = atob(t[1].replace(/-/g,'+').replace(/_/g,'/'));
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(b,c=>c.charCodeAt(0))));
    if (!o || o.v!==1 || !o.spieler || !o.werte || !Array.isArray(o.npcs) || o.npcs.length!==64) throw new Error('Der Spielstand passt nicht zu diesem Spiel.');
    return o;
  }
  return {SEK,R,TAB,lerp,klemm,gauss,trefferBei,feld,mitte,checkout,stellwurf,neuesMatch,wirf,average,liveAverage,entscheidend,aufDoppel,druck,
    streuung,kiZiel,kiWurf,schnellMatch,neuerBaum,rundenZahl,paarung,spieleRunde,naechsteRunde,champion,spieleZuEnde,platzierungen,mische,zuCode,vonCode};
})();
if (typeof module!=='undefined') module.exports = Kern;
