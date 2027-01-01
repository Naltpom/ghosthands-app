import numpy as np,os,subprocess
SR=48000;ICI=os.path.dirname(os.path.abspath(__file__));A=f'{ICI}/../../assets/';L=14.6;N=int(L*SR);rg=np.random.default_rng(2)
def rd(p):
    b=subprocess.run(['ffmpeg','-v','error','-i',A+p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout;return np.frombuffer(b,np.float32).reshape(-1,2).astype(float)
_c={}
def smp(b,n):
    k=(b,n)
    if k not in _c:
        import os
        av=sorted(int(f.split('.')[0]) for f in os.listdir(A+'sounds/'+b) if f[0].isdigit());s=min(av,key=lambda q:abs(q-n));x=rd(f'sounds/{b}/{s}.mp3' if os.path.exists(A+f'sounds/{b}/{s}.mp3') else f'sounds/{b}/{s}.wav');r=2**((n-s)/12);i=np.arange(0,len(x)-1,r);x=np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in(0,1)],1);_c[k]=x/max(1e-6,np.abs(x).max())
    return _c[k]
D={k:rd(f'drums/{k}.wav') for k in(36,37,38,46,49,76,51)};D={k:v/np.abs(v).max() for k,v in D.items()}
dry=np.zeros((N,2));wet=np.zeros((N,2))
def put(x,t,g,pan=0,w=.3,dur=None,rel=.08,att=0):
    x=x.copy()
    if dur:
        n=min(len(x),int((dur+rel)*SR));x=x[:n];r=int(rel*SR);x[-r:]*=np.linspace(1,0,r)[:,None]**2
    if att:a=int(att*SR);x[:a]*=np.linspace(0,1,a)[:,None]
    i=int(t*SR)
    if i>=N:return
    x=x[:N-i]*g*np.array([1-max(0,pan),1+min(0,pan)]);dry[i:i+len(x)]+=x;wet[i:i+len(x)]+=x*w
src=open(f'{ICI}/film.py',encoding='utf8').read();g={};exec('\n'.join(l for l in src.split('\n') if l.startswith(('FILL=','BAR='))),{'BOOM':4.05},g);FILL,BAR=g['FILL'],g['BAR']
B=4.05
for i,t in enumerate((.3,.8,1.3,1.8)):put(D[37],t,.75+.08*i,(-.2,.2)[i%2],.55);put(D[76],t,.22,0,.5)
for t,v,q in FILL[:-2]:put(D[38],t,.62*v**1.3,-.15 if q=='R' else .15,.28)
put(D[38],B,1,0,.5);put(D[36],B,1.1,0,.3);put(D[49],B,.75,.1,.5)
# montée des cordes : sol puis do majeur
for n,a in((43,.5),(55,.5),(59,.4),(62,.4),(65,.45),(71,.35)):
    for k in range(14):
        t=2.3+k*.125;put(smp('violin-strings' if n>54 else 'backing-strings',n),t,a*.28*(k/13)**1.6+.01,(k%2-.5)*.3,.5,.13,.06,.02)
# le ballon se gonfle : souffle dont la hauteur monte à chaque coup
for i,(t,v,q) in enumerate(FILL[:-2]):
    n=int(.11*SR);u=np.arange(n)/SR;f=300+70*i+900*u/.11;ph=2*np.pi*np.cumsum(f)/SR;x=(np.sin(ph+2.2*np.sin(ph*.5))*.5+rg.normal(size=n)*.25)*np.sin(np.pi*u/.11)**1.5;put(np.stack([x,x],1),t+.02,.085,0,.2)
for n,a,b in((48,.6,'backing-brass'),(55,.5,'backing-brass'),(60,.6,'backing-brass'),(64,.55,'backing-brass'),(67,.6,'backing-brass'),(72,.55,'backing-brass'),(76,.35,'backing-brass'),(84,.3,'violin-strings'),(79,.3,'violin-strings'),(36,.7,'backing-bass')):put(smp(b,n),B,a*.42,rg.uniform(-.4,.4),.5,.95,.5)
for i,n in enumerate((72,76,79,84,88,91,96,100,103,108)):put(smp('piano',n),B+.04+i*.045,.30-.012*i,-.5+i*.1,.6)
# applaudissements : centaines de claquements
ap=np.zeros((N,2))
for k in range(1500):
    t=B+.1+rg.exponential(.95);n=int(.018*SR);i=int(t*SR)
    if i+n>=N:continue
    x=rg.normal(size=n)*np.exp(-np.arange(n)/SR*rg.uniform(190,420));x=np.convolve(x,np.ones(3)/3,'same')-np.convolve(x,np.ones(24)/24,'same');p=rg.uniform(.15,.85);ap[i:i+n]+=np.stack([x*(1-p),x*p],1)*rg.uniform(.3,1)
e=np.interp(np.arange(N)/SR,[B,B+.35,B+1.6,B+4.5],[0,1,.8,0]);dry+=ap*e[:,None]*.13;wet+=ap*e[:,None]*.13
# groove : balais, basse, piano électrique ; s'éteint doucement
L0=6.55
for k in range(-1,4):
    f=1 if k<2 else .7 if k==2 else .4
    for a,v,q in BAR:
        t=L0+k*2+a
        if t>5.4 and t<L-.3:put(D[38],t,.42*v*f,-.15 if q=='R' else .15,.3)
    for a,n in((0,36),(.5,40),(1,41),(1.5,43)):
        t=L0+k*2+a
        if t>5.4:put(smp('backing-bass',n),t,.26*f,0,.1,.42,.08)
    for j,(a,c) in enumerate(((0,(64,67,71,74)),(.875,(64,67,71,74)),(1,(65,69,72,76)),(1.625,(65,71,74,77)))):
        t=L0+k*2+a
        if t>5.4:
            for n in c:put(smp('piano-electric',n),t,.13*f,rg.uniform(-.3,.3),.45,.5 if a in(0,1) else .2,.2)
    for a in(.5,1.5):
        t=L0+k*2+a
        if t>5.4:put(D[46],t,.10*f,.3,.3,.06,.05)
for n in(60,64,67,71,74,79):put(smp('piano-electric',n),L0+4*2-.0,.0,0)
# salle : réverbération courte
n=int(1.5*SR);ir=rg.normal(size=(n,2))*np.exp(-np.arange(n)/SR*4.2)[:,None];ir[:int(.012*SR)]=0
M=1<<int(np.ceil(np.log2(N+n)));rv=np.fft.irfft(np.fft.rfft(wet,M,0)*np.fft.rfft(ir,M,0),M,0)[:N]
F=np.fft.rfft(rv,axis=0);fq=np.fft.rfftfreq(N,1/SR);F*=(1/np.sqrt(1+(fq/5500)**4)*np.minimum(1,fq/220))[:,None];rv=np.fft.irfft(F,N,0)
x=dry+rv*.018;x*=np.interp(np.arange(N)/SR,[0,11.5,L-.1,L],[1,1,0,0])[:,None]
x=np.tanh(x*1.05/np.percentile(np.abs(x),99.97)*.95)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-','-af','loudnorm=I=-15:TP=-1.5:LRA=14','-ar','48000','-c:a','aac','-b:a','128k',A+'joined/sound.m4a'],input=x.astype(np.float32).tobytes(),check=True)
