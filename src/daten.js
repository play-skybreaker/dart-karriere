/* ===== DATEN: alles frei erfunden ===== */
const NATIONEN = {CH:['Schweiz','k','#d52b1e','#fff'],DE:['Deutschland','h','#111','#d00','#fc0'],AT:['Österreich','h','#d8232a','#fff','#d8232a'],EN:['England','k','#fff','#ce1124'],
SC:['Schottland','x','#0065bd','#fff'],WL:['Wales','w','#fff'],IE:['Irland','v','#169b62','#fff','#ff883e'],NL:['Niederlande','h','#ae1c28','#fff','#21468b'],
BE:['Belgien','v','#111','#fae042','#ed2939'],FR:['Frankreich','v','#0055a4','#fff','#ef4135'],IT:['Italien','v','#009246','#fff','#ce2b37'],HR:['Kroatien','h','#e00','#fff','#171796'],
SE:['Schweden','n','#006aa7','#fecc00'],DK:['Dänemark','n','#c60c30','#fff'],FI:['Finnland','n','#fff','#003580'],PL:['Polen','h','#fff','#dc143c'],CZ:['Tschechien','h','#fff','#d7141a'],
HU:['Ungarn','h','#ce2939','#fff','#477050'],ES:['Spanien','h','#aa151b','#f1bf00','#f1bf00','#aa151b'],PT:['Portugal','v','#060','#f00','#f00'],RS:['Serbien','h','#c6363c','#0c4076','#fff'],
US:['USA','s','#b22234','#fff','#3c3b6e'],CA:['Kanada','v','#e00','#fff','#fff','#e00'],AU:['Australien','k','#012169','#fff'],JP:['Japan','o','#fff','#bc002d'],TR:['Türkei','o','#e30a17','#fff']};
// Name|Spitzname|Nation, vom Stärksten zum Schwächsten
const PROFIS = `Rory Blackmoor|Der Leuchtturm|EN
Joost Verhagel|Vollgas|NL
Callum Strathie|Highlander|SC
Dieter Kronwald|Der Uhrmacher|DE
Owain Trefusis|Drachenzahn|WL
Sjoerd Bakkerveld|Windmühle|NL
Nico Amstutz|Das Fallbeil|CH
Finbar O'Shaughran|Kleeblatt|IE
Wout Dessemans|Der Diamant|BE
Trevor Pinkhurst|Teatime|EN
Marko Vidanić|Adria|HR
Lasse Ekholtz|Eisfach|SE
Kenji Morisawa|Der Kranich|JP
Florian Hintertux|Lawine|AT
Barney Coldwell|Old Barn|EN
Tomasz Wilkowiecki|Hammer|PL
Hank Dellaroy|Lasso|US
Ruben Oosterling|Tulpe|NL
Gregor McAllanach|Dudelsack|SC
Bastian Rotlauf|Turbo|DE
Emil Kjærsgård|Wikinger|DK
Pavel Hruszek|Pils|CZ
Dai Pencarreg|Der Bergmann|WL
Jesús Montalvero|Matador|ES
Mick Farrowdale|Kante|EN
Reto Zumbühler|Der Sennenhund|CH
Declan Moyrath|Whiskey|IE
Aki Lehtovaara|Sauna|FI
Yannick Duforêt|Baguette|FR
Lukas Brennsteiner|Schmiede|AT
Cody Marrinup|Känguru|AU
Stijn Vanherpe|Praline|BE
Ryan Tuckwell|Zapfhahn|EN
Ante Bogdanušić|Kapitän|HR
Gábor Széplaki|Paprika|HU
Matteo Rivalonga|Espresso|IT
Jens Uckermark|Der Förster|DE
Wade Thornbury|Ahornblatt|CA
Oskar Lindevall|Elch|SE
Danilo Petrašin|Der Bäcker|RS
Hugo Alvarinho|Fado|PT
Cem Yıldızhan|Halbmond|TR
Beat Hürlibacher|Steinstoss|CH
Piet Zandkamp|Fahrrad|NL
Craig Dunmurray|Nebelhorn|SC
Sven Kaltofen|Frostbeule|DE
Radek Sobotníček|Mühlrad|CZ
Alfie Wrenshaw|Zaunkönig|EN
Poul Østerlund|Leuchtboje|DK
Rhys Llanfair|Schafhirt|WL
Severin Gstöttl|Jodler|AT
Kaspar Wielgosz|Der Elektriker|PL
Tim Rademaker|Pommes|NL
Urs Käslin|Der Rechen|CH
Paddy Gillmore|Sperrstunde|IE
Günter Schaluppke|Kegelkönig|DE
Laurent Pichonnet|Pastis|FR
Benno Tschudiwil|Bierdeckel|CH
Holger Mangoldt|Der Hausmeister|DE
Steve Nettlebed|Quizmaster|EN
Toni Vögtlin|Stammtisch|CH
Viktor Krähenbühl|Der Rabe|CH
Manni Bratschke|Currywurst|DE
Edi Knödelhuber|Schankwirt|AT`.split('\n').map(z=>{const [name,nick,nat]=z.split('|');return {name,nick,nat};});
const RIVALE = 62;                                       // Viktor Krähenbühl (IDs 1–64, 0 = du)
const STILE = {metronom:['Metronom','wirft jede Aufnahme gleich'],blitz:['Blitzwerfer','schnell, manchmal zu schnell'],denker:['Denker','lässt sich Zeit'],showman:['Showman','spielt mit dem Publikum'],risiko:['Risikospieler','wechselt gern auf die 19'],neunzehn:['19er-Spezialist','punktet über Triple 19']};
const EIGEN = {scoring:'Scoring',doppel:'Doppel',nerven:'Nerven',ausdauer:'Ausdauer',start:'Schnellstart',comeback:'Aufholjagd'};
const HAUT=['#f3cfb3','#e3b08c','#c98d63','#9c6440','#6b4128'], HAARF=['#2a1c14','#5b3a20','#a8742f','#d9b45b','#8d8d8d','#b1401f'], HAARE=['kurz','glatze','lang','iro','locken'];
const TRIKOTFARBEN=['#c8252b','#1f6fb2','#e6b422','#6b2f8a','#148a5b','#e8702a','#222222','#d84c8b'];
PROFIS.forEach((p,i)=>{
  p.id=i+1; const h=(i*7919+13)%9973, sk=Object.keys(STILE), ek=Object.keys(EIGEN);
  p.stil=sk[h%6]; p.stark=ek[(h>>3)%6]; p.schwach=ek[((h>>3)+1+(h>>5)%5)%6];
  p.look={haut:p.nat==='JP'?0:(h>>2)%4,haarf:(h>>4)%6,haar:HAARE[(h>>1)%5],bart:(h>>3)%3===0,brille:(h>>5)%4===0,kappe:(h>>6)%5===0,farbe:TRIKOTFARBEN[h%8]};
});
Object.assign(PROFIS[RIVALE-1],{stil:'showman',stark:'nerven',schwach:'doppel',look:{haut:0,haarf:0,haar:'iro',bart:true,brille:false,kappe:false,farbe:'#1b1b1f'}});

const f=(legs,sets=1)=>({legs,sets});
const STUFEN = [
 {k:'K',name:'Kneipenturnier',ort:'Kneipe',feld:8,min:99,pool:[50,64],fmt:[f(2),f(2),f(3)],preis:[20,60,120,300],pkt:[5,12,22,42],fans:12},
 {k:'R',name:'Regionalliga',ort:'Vereinsheim',feld:16,min:60,pool:[38,64],fmt:[f(3),f(3),f(3),f(4)],preis:[60,150,350,700,1500],pkt:[10,25,48,80,130],fans:60},
 {k:'L',name:'Landesmeisterschaft',ort:'Sporthalle',feld:16,min:48,pool:[22,52],fmt:[f(3),f(4),f(4),f(5)],preis:[400,900,2000,4000,9000],pkt:[25,60,120,200,330],fans:260},
 {k:'P',name:'Profi-Tour',ort:'Tour-Halle',feld:32,min:32,pool:[1,44],fmt:[f(2,2),f(2,2),f(2,2),f(2,3),f(2,3)],preis:[1500,3000,6000,12000,25000,60000],pkt:[40,90,170,280,430,650],fans:1500},
 {k:'W',name:'Weltmeisterschaft',ort:'WM-Arena',feld:32,min:24,pool:[1,40],fmt:[f(2,2),f(3,2),f(3,2),f(3,3),f(3,3)],preis:[7500,15000,35000,80000,200000,500000],pkt:[80,180,350,600,1000,1800],fans:12000}];
const KALENDER = ['K','KR','KRL','KR','KLP','KR','KRP','KL','KRP','KLP','KR','KLP','KRP','KL','KRP','KW'];
const TNAMEN = {K:['Goldener Ochsen Cup','Feierabend-Turnier','Bierdeckel-Pokal','Pub zur Post Open','Stammtisch-Masters','Zapfhahn-Trophy','Rössli-Cup','Sperrstunden-Cup'],
 R:['Seeland-Liga','Dreiländer-Pokal','Alpenrand-Open','Rheintal-Cup','Oberland-Liga'],L:['Landesmeisterschaft Nord','Landesmeisterschaft Süd','Landesmeisterschaft Finale'],
 P:['Tour-Stopp Rotterdam','Tour-Stopp Wien','Tour-Stopp Glasgow','Tour-Stopp Dortmund','Tour-Stopp Antwerpen'],W:['Weltmeisterschaft']};
const RUNDEN = n => ({1:'Final',2:'Halbfinal',4:'Viertelfinal',8:'Achtelfinal',16:'1. Runde'})[n];

const MUSIK = [['rock','Kneipenrock'],['techno','Bassgewitter'],['hiphop','Hinterhof-Beat'],['schlager','Schunkelschlager'],['synth','Neon-Synth'],['laendler','Alpen-Ländler'],
 // Echte Stücke, deren Melodien gemeinfrei sind; die Begleitung ist eigen
 ['ode','Ode an die Freude (Beethoven)'],['berg','Halle des Bergkönigs (Grieg)'],['tell','Wilhelm Tell (Rossini)'],['cancan','Can-Can (Offenbach)'],['saints','When the Saints (Traditional)'],['eigen','Eigener Song …'],['youtube','YouTube …']];
const DARTS = [
 {id:'haus',name:'Hausdarts',preis:0,pra:0,dop:0,f:'#b9a06a',txt:'Liegen neben der Theke. Krumm, aber gratis.'},
 {id:'messing',name:'Messing 22 g',preis:250,pra:2,dop:0,f:'#d9a93a',txt:'Präzision +2'},
 {id:'nickel',name:'Nickel-Silber 23 g',preis:1200,pra:3,dop:2,f:'#c9ced2',txt:'Präzision +3, Doppel +2'},
 {id:'wolf80',name:'Wolfram 80 %',preis:6000,pra:5,dop:3,f:'#7d858c',txt:'Präzision +5, Doppel +3'},
 {id:'wolf90',name:'Wolfram 90 % «Nadel»',preis:25000,pra:7,dop:5,f:'#3f464d',txt:'Präzision +7, Doppel +5'},
 {id:'gold',name:'Goldpfeile',preis:150000,pra:8,dop:8,f:'#ffcf3f',txt:'Präzision +8, Doppel +8'}];
const FLIGHTS = [
 {id:'papier',name:'Papier-Flights',preis:0,ruhe:0,f:'#e8e2d0',txt:'Standard.'},
 {id:'rot',name:'Rote Standard',preis:80,ruhe:1,f:'#d2232a',txt:'Wurffehler −2 %'},
 {id:'slim',name:'Slim Blau',preis:600,ruhe:2,f:'#1f6fb2',txt:'Wurffehler −4 %'},
 {id:'kite',name:'Kite Grün',preis:3500,ruhe:3,f:'#17a05d',txt:'Wurffehler −6 %'},
 {id:'carbon',name:'Carbon-Form',preis:18000,ruhe:5,f:'#26262a',txt:'Wurffehler −10 %'}];
const TRIKOTS = [
 {id:'shirt',name:'Altes T-Shirt',preis:0,fans:0,f:'#6f7d86',m:'uni',txt:'Mit Fleck.'},
 {id:'verein',name:'Vereinstrikot',preis:150,fans:5,f:'#148a5b',m:'streif',txt:'Fans +5 %'},
 {id:'flamme',name:'Flammenhemd',preis:900,fans:10,f:'#e8551f',m:'flamme',txt:'Fans +10 %'},
 {id:'karo',name:'Karo Royal',preis:4000,fans:15,f:'#c8252b',m:'karo',txt:'Fans +15 %'},
 {id:'blitz',name:'Blitztrikot',preis:15000,fans:22,f:'#2b2bd0',m:'blitz',txt:'Fans +22 %'},
 {id:'goldt',name:'Champion Gold',preis:90000,fans:35,f:'#d6a419',m:'streif',txt:'Fans +35 %'}];
// art: Zähler, der im Match hochläuft
const SPONSOREN = [
 {id:'bier',name:'Brauerei Hopfenblick',min:0,ziel:3,art:'w180',txt:'Wirf drei 180er',wochen:8,geld:400,woche:15},
 {id:'metz',name:'Metzgerei Wursthaus',min:0,ziel:4,art:'siege',txt:'Gewinne 4 Matches',wochen:4,geld:250,woche:20},
 {id:'taxi',name:'Taxi Blitzschnell',min:20,ziel:2,art:'co60',txt:'Checke 2-mal 60 oder höher',wochen:6,geld:350,woche:10},
 {id:'velo',name:'Velo Kettenöl',min:80,ziel:1,art:'titel',txt:'Hol einen Titel',wochen:5,geld:900,woche:40},
 {id:'matr',name:'Matratzen Schlummer',min:200,ziel:1,art:'co100',txt:'Checke 100 oder höher',wochen:6,geld:1500,woche:60},
 {id:'werk',name:'Werkzeug Nagelfest',min:500,ziel:8,art:'w180',txt:'Wirf acht 180er',wochen:6,geld:3500,woche:150},
 {id:'kaff',name:'Kaffee Schwarzgold',min:1200,ziel:3,art:'avg70',txt:'Gewinne 3 Matches mit Average über 70',wochen:6,geld:7000,woche:300},
 {id:'auto',name:'Autohaus Vollgas',min:4000,ziel:2,art:'titel',txt:'Hol zwei Titel',wochen:8,geld:20000,woche:800},
 {id:'uhr',name:'Uhren Ticktack',min:9000,ziel:20,art:'w180',txt:'Wirf zwanzig 180er',wochen:8,geld:45000,woche:1500},
 {id:'flug',name:'Fluglinie Weitwurf',min:20000,ziel:5,art:'avg85',txt:'Gewinne 5 Matches mit Average über 85',wochen:10,geld:120000,woche:4000}];
// Antworten: [Text, Fans in %, Stimmung, Reaktion]
const INTERVIEWS = {
 sieg:[
  ['Starkes Match! Was war heute der Schlüssel?',[['Ruhe bewahren. Dart für Dart.',1,5,'Sachlich, aber die Trainer nicken.'],['Ich bin einfach besser als alle hier.',6,-3,'Die Halle tobt. Jetzt musst du liefern.'],['Das Publikum hat mich getragen.',5,2,'Die Fans singen deinen Namen.']]],
  ['Dein Gegner sagt, du hattest Glück. Stimmt das?',[['Glück? Schau auf die Anzeigetafel.',5,0,'Der Spruch landet auf T-Shirts.'],['Ein bisschen schon. Das gehört dazu.',2,4,'Ehrlichkeit kommt an.'],['Kein Kommentar.',-2,2,'Die Reporterin schaut enttäuscht.']]],
  ['Wie feierst du diesen Sieg?',[['Mit einer Runde für alle!',7,-3,'Lautester Jubel des Abends. Kurze Nacht.'],['Gar nicht. Morgen wird trainiert.',0,6,'Deine Konkurrenz wird nervös.'],['Ich rufe meine Familie an.',4,3,'Ein warmer Applaus.']]],
  ['Hattest du auf dem letzten Doppel Zweifel?',[['Mir haben die Knie gezittert.',4,3,'Es auszusprechen hilft.'],['Null. Eiskalt.',4,0,'Ein cooler Auftritt.'],['Welches Doppel? Ich war im Tunnel.',2,5,'Das klingt nach Champion.']]]],
 niederlage:[
  ['Das tut weh. Was ist schiefgelaufen?',[['Die Doppel. Daran arbeite ich.',2,5,'Eine klare Ansage an dich selbst.'],['Das Licht war eine Katastrophe!',-4,1,'Die Fans rollen mit den Augen.'],['Er war heute besser. Respekt.',4,2,'Fairer Verlierer, das merken sich die Leute.']]],
  ['Denkst du ans Aufhören?',[['Niemals. Ich komme stärker zurück!',5,5,'Gänsehaut im Saal.'],['Ich muss eine Nacht drüber schlafen.',0,2,'Verständlich.'],['Vielleicht reicht es einfach nicht.',-3,-6,'Ein stiller Moment.']]],
  ['Die Kritiker sagen, du hättest Nervenflattern.',[['Die sollen selbst mal hier oben stehen.',5,-1,'Applaus von den Mitspielern.'],['Stimmt. Ich lerne noch.',2,5,'Der erste Schritt zur Besserung.'],['Welche Kritiker? Ich lese nichts.',1,3,'Gut gekontert.']]]],
 titel:[
  ['Der Pokal gehört dir! Wem widmest du ihn?',[['Den Fans. Ohne euch stünde ich nicht hier.',10,2,'Der Saal bebt.'],['Allen, die nie an mich geglaubt haben.',7,3,'Ein Satz für die Schlagzeilen.'],['Meinem Team und meiner Familie.',5,6,'Tränen in der ersten Reihe.']]],
  ['Was kommt als Nächstes?',[['Der Weltmeistertitel. Punkt.',9,-3,'Das Ziel steht jetzt in jeder Zeitung.'],['Schritt für Schritt.',2,6,'Bodenständig bleiben zahlt sich aus.'],['Ferien!',5,3,'Gelächter im Presseraum.']]]],
 rivale:[
  ['Gleich geht es gegen Krähenbühl. Er nennt dich einen «Thekenwerfer».',[['Dann serviere ich ihm heute die Rechnung.',8,-2,'Die Halle johlt. Der Rabe grinst.'],['Ich antworte am Board.',3,5,'Kurz und stark.'],['Er war mal ein Vorbild von mir.',2,3,'Damit hat er nicht gerechnet.']]],
  ['Schon wieder der Rabe! Geht er dir langsam auf die Nerven?',[['Raben vertreibt man mit Lärm. Macht Lärm!',9,0,'Ohrenbetäubend.'],['Er macht mich besser.',4,5,'Selbst der Rabe nickt kurz.'],['Ja. Ehrlich gesagt schon.',1,-3,'Er hat es gehört.']]]]};
const RABE_SIEG=['«Kräh, kräh. Üb noch ein bisschen, dann reden wir weiter.»','«Dein Doppel klemmt. Schon wieder. Frag mal nach Öl.»','«Ich hab dir den Pokal schon mal poliert. Für mich.»','«Nett, dass du mitgespielt hast.»'];
const RABE_NIEDER=['«Glück. Reines Glück. Beim nächsten Mal rupfe ich dich.»','«Mein Flight war lose. Zählt nicht.»','«…gut geworfen. Sag das bloss keinem weiter.»','«Du wirst gefährlich. Das gefällt mir gar nicht.»'];
const STORY = {
 start:['Der Rabe','«Neu hier? Das Board hängt an der Wand, falls du es suchst.» Viktor Krähenbühl, genannt «Der Rabe», lehnt an der Theke. Er gewinnt hier seit Jahren alles. Der Wirt schiebt dir drei Hausdarts zu: «Zeig es ihm.»'],
 R:['Raus aus der Kneipe','Das Vereinsheim riecht nach Bohnerwachs und Kaffee. An der Tür hängt die Meldeliste, und direkt über deinem Namen steht: Krähenbühl. Natürlich.'],
 L:['Zum ersten Mal auf einer Bühne','Scheinwerfer, ein Ansager, richtige Tribünen. «Hier fallen die Leute reihenweise um», flüstert der Rabe im Vorbeigehen. «Vor Lampenfieber.»'],
 P:['Profi','Dein Name leuchtet auf einer Videowand. Der Rabe hat jetzt einen Manager, einen Umhang und eine eigene Nebelmaschine. Du hast deine Darts. Das reicht.'],
 W:['Die grösste Bühne der Welt','Tausende singen, bevor der erste Dart fliegt. Im Spielertunnel steht der Rabe neben dir. Zum ersten Mal sagt er nichts. Dann streckt er dir die Hand hin: «Bis zum Final.»'],
 s2:['Ein neues Jahr','Alle haben zugelegt. Junge Talente drängen nach, die Alten haben trainiert, und der Rabe hat angeblich ein Board im Schlafzimmer. Die neue Saison wird härter.'],
 h3:['Gespräch am Tresen','Nach dem Match bleibt der Rabe sitzen. «Mein Vater hat mir das Werfen beigebracht. Er sagte: Such dir einen Gegner, der dich wütend macht. Dann wirst du gut.» Er trinkt aus. «Danke dafür.»']};
const ZAHL = n => n===0?'Null':String(n);
