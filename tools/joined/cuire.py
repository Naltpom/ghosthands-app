# trajectoire du centre du numéro à l'écran (0..1), de l'apparition à l'explosion, et état de gonflage
import numpy as np,json,math,os
ICI=os.path.dirname(os.path.abspath(__file__))
src=open(f'{ICI}/film.py',encoding='utf8').read();sm=lambda u:(lambda v:v*v*(3-2*v))(min(1,max(0,u)));out_=lambda u:1-(1-min(1,max(0,u)))**3
BOOM=4.05;CUT=2.06;g={'BOOM':BOOM};exec('\n'.join(l for l in src.split('\n') if l.startswith('FILL=')),g);H=[h for h in g['FILL'] if h[0]<BOOM];i=src.index('def camB');ns=dict(np=np,math=math,sm=sm,out_=out_,BOOM=BOOM,CUT=CUT);exec(src[i:src.index('def pose(')],ns);camB=ns['camB']
def proj(t,W):
    p,to=camB(t);f=to-p;f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);d=np.array(W)-p;z=d@f;k=62/36;return .5+(d@r)/z*k*844/390,.5-(d@u)/z*k,k/z
n=len(H);T=[h[0] for h in H]+[BOOM];out=[];F0=int(H[0][0]*60)
for f in range(F0,int(6.55*60)+1):
    t=f/60
    if t<BOOM:
        i=max(0,max([k for k in range(n) if T[k]<=t],default=0));u=(t-T[i])/(T[i+1]-T[i]);e=out_(min(1,(t-T[i])/.12));inf=(i+e)/n
        if t<T[0]:inf=0
        gap=T[i+1]-T[i];hop=.9*gap*4*u*(1-u) if t>=T[0] else 0;z=.35+1.65*inf**1.3+hop;s=.10+.52*inf+.10*math.exp(-(t-T[i])*16)*inf;st=min(4,inf*4.6)
    else:
        v=t-BOOM;z=3.62-1.62*math.exp(-v*9)*math.cos(v*9);s=1-.38*math.exp(-v*13)+.20*math.exp(-v*4.5)*math.sin(min(v*15,40))*1;st=4+min(1,v/.06)
    x,y,k=proj(t,(0,-.6,z));out.append([round(x,4),round(y,4),round(s*k*(14.9/(62/36)),4),round(st,2)])
open(f'{ICI}/../../src/members/track.ts','w').write("/** Centre du numéro (0 à 1), taille et gonflage à chaque image du film à partir de `from` ; écrit par `tools/joined/cuire.py`. */\nexport const track: { from: number; frames: number[][] } = {\n  from: %d,\n  frames: %s,\n}\n"%(F0,json.dumps(out,separators=(',',':'))))
