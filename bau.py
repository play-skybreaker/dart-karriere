# Baut aus den Teilen in src/ die eine Datei index.html
import base64
r=lambda n:open('src/'+n,encoding='utf8').read()
core=r('core.js').replace("if (typeof module!=='undefined') module.exports = Kern;\n",'')
ansager='/* Ansagerstimme «Thorsten» (CC0), erzeugt mit werkzeug/ansager.py */\nconst ANSAGER={marken:'+r('ansager.json')+',mp3:"'+base64.b64encode(open('src/ansager.mp3','rb').read()).decode()+'"};\n'
open('index.html','w',encoding='utf8').write(r('kopf.html')+'<script>\n'+ansager+core+r('daten.js')+r('ton.js')+r('welt.js')+r('spiel.js')+r('menue.js')+'</script>\n</body>\n</html>\n')
