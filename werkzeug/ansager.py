# Erzeugt die Ansagerstimme (Stimme «Thorsten», CC0) als eine Tonspur mit Sprungmarken.
# 1) python3 ansager.py sprechen <Ordner vits-piper-de_DE-thorsten-high>   spricht jede Ansage mehrmals
# 2) python3 ansager.py waehlen <Ordner sherpa-onnx-whisper-base>          Spracherkennung wählt die deutlichste Fassung
import sys,os,json,re,difflib,subprocess,numpy as np,soundfile as sf
E=['','ein','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn']
Z=['','','zwanzig','dreißig','vierzig','fünfzig','sechzig','siebzig','achtzig','neunzig']
def wort(n):
    if n>=100: return 'einhundert'+(wort(n-100) if n>100 else '')
    if n==1: return 'eins'
    if n<20: return E[n]
    return (E[n%10]+'und' if n%10 else '')+Z[n//10]
NIE={163,166,169,172,173,175,176,178,179}
P={'leg':('Und das [[lˈɛɡ]]!',1),'satz':('Und der Satz!',1),'match':('Spiel und [[mˈɛtʃ]]!',2),'titel':('Der Turniersieger steht fest!',2),'wm':('Meine Damen und Herren: der neue Weltmeister!',2),
   'bust':('Überworfen!',0),'null':('Keine Punkte!',0),'brauche':('Sie benötigen',0),'start':('Achtung, das Spiel beginnt!',1),'einlauf':('Meine Damen und Herren, begrüßen Sie den nächsten Spieler!',2),'letztes':('Das entscheidende [[lˈɛɡ]]!',1)}
L=[(k,*v) for k,v in P.items()]+[(str(n),wort(n)+'!',3 if n==180 else 2 if n>=140 else 1 if n>=100 else 0) for n in range(1,181) if n not in NIE]
ST=[(1.12,0,.66),(1.2,.8,.78),(1.32,1.8,.9),(1.8,2.8,1.0)]    # Stufe: Dehnung, Tonhöhe in Halbtönen, Pegel
SR=22050; FASSUNGEN=5
if sys.argv[1]=='sprechen':
    from piper import PiperVoice,SynthesisConfig
    stimme=PiperVoice.load(sys.argv[2]+'/de_DE-thorsten-high.onnx'); os.makedirs('takes',exist_ok=True)
    for i in range(FASSUNGEN):
        for k,t,s in L:
            z=f'takes/{k}_{i}.wav'
            if os.path.exists(z): continue
            d,h,g=ST[s]; d=1.02 if k in('brauche','null') else d; f=2**(h/12)
            a=np.concatenate([c.audio_float_array for c in stimme.synthesize(t,SynthesisConfig(length_scale=d*(1+.03*i),noise_scale=.4,noise_w_scale=.5))]).astype(np.float32)
            if h: a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'asetrate={int(SR*f)},aresample={SR},atempo={1/f:.5f}','-f','f32le','-'],input=a.tobytes(),capture_output=True,check=True).stdout,np.float32).copy()
            e=np.convolve(np.abs(a),np.ones(220)/220,'same'); w=np.where(e>e.max()*.012)[0]; sf.write(z,a[max(0,w[0]-500):w[-1]+1700],SR,subtype='FLOAT')
        print('Fassung',i+1,flush=True)
else:
    import sherpa_onnx
    WH=sys.argv[2]; ohr=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=WH+'/base-encoder.int8.onnx',decoder=WH+'/base-decoder.int8.onnx',tokens=WH+'/base-tokens.txt',language='de',num_threads=1)
    norm=lambda q:re.sub(r'[^a-zäöüß]','',re.sub(r'\[\[.*?\]\]','leg' if 'ɛɡ' in q else 'match',q.lower()))
    def guete(k,t,a):
        s=ohr.create_stream(); s.accept_waveform(SR,np.concatenate([np.zeros(11000,'f'),a,np.zeros(11000,'f')])); ohr.decode_stream(s); h=s.result.text.strip(); z=re.findall(r'\d+',h)
        if k.isdigit() and ((z and set(z)=={k}) or norm(wort(int(k))) in norm(h)): return 1,h
        if k.isdigit() and z: return .3,h
        return difflib.SequenceMatcher(None,norm(t),norm(h)).ratio()*(.95 if not k.isdigit() else .8),h
    teile=[]; idx={}; pos=0
    for k,t,s in L:
        beste=(-1,None,'')
        for i in range(FASSUNGEN):
            a,_=sf.read(f'takes/{k}_{i}.wav',dtype='float32'); p,q=guete(k,t,a)
            if p>beste[0]: beste=(p,a,q)
            if p>=.93: break
        if beste[0]<.93: print('unsicher',k,'->',beste[2],flush=True)
        a=beste[1].copy(); a[:200]*=np.linspace(0,1,200); a[-900:]*=np.linspace(1,0,900)
        a=np.tanh(a/np.abs(a).max()*(1.3+s*.35)); a=a/np.abs(a).max()*ST[s][2]       # dichter, wie über eine Hallenanlage gerufen
        teile+=[a,np.zeros(int(.14*SR),np.float32)]; idx[k]=[round(pos/SR,3),round(len(a)/SR,3)]; pos+=len(a)+int(.14*SR)
    sf.write('roh.wav',np.concatenate(teile),SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i','roh.wav','-af','highpass=f=110,equalizer=f=2600:t=q:w=1:g=4,equalizer=f=300:t=q:w=1:g=-2,alimiter=limit=.95','-ar',str(SR),'-ac','1','-c:a','libmp3lame','-b:a','32k','ansager.mp3'],check=True)
    json.dump(idx,open('ansager.json','w'),separators=(',',':')); print(len(idx),'Ansagen',round(pos/SR),'s')
