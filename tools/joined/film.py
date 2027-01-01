# pose(t) : tout le film. Coups : (temps, force, côté)
import os,sys
ICI=os.environ.get('ICI') or os.path.dirname(os.path.abspath(__file__));B=os.environ.get('SORTIE','/tmp/joined');MAINS=os.environ['MAINS']
exec(open(f'{ICI}/scene.py',encoding='utf8').read())
ROLL=.05;CLICS=[.3,.8,1.3,1.8];CUT=2.06;BOOM=4.05;L0,L1=6.55,8.55
FILL=[(2.3,.8,'R'),(2.55,.7,'L'),(2.8,.85,'R'),(2.925,.6,'L'),(3.05,.75,'R'),(3.175,.7,'L'),(3.3,.8,'R'),(3.4,.75,'L'),(3.5,.85,'R'),(3.6,.85,'L'),(3.7,1,'R'),(BOOM,1.5,'R'),(BOOM,1.5,'L')]
BAR=[(0,.55,'R'),(.25,.28,'R'),(.5,.62,'L'),(.75,.3,'R'),(.875,.25,'L'),(1,.5,'R'),(1.25,.3,'R'),(1.5,.66,'L'),(1.75,.34,'R')]
GROOVE=[(L0-.5+.25*0,.3,'R')]+[(L0+k*2+a,v,q) for k in range(-1,3) for a,v,q in BAR if L0+k*2+a>5.4]
GROOVE=sorted(set(GROOVE));HITS=FILL+GROOVE
out_=lambda u:1-(1-min(1,max(0,u)))**3
world(.55,math.radians(90))
KEY=area('cle',(-6,-3,7),(0,0,0),1.6,1300,(1,.80,.58));CON=area('contre',(5,7,6),(0,1,1),3,2600,(.38,.58,1));CO2=area('contre2',(-6,6,4),(0,1,1),2,1300,(1,.32,.62))
FL=area('eclair',(0,-2,6),(0,0,0),3,0,(1,.8,.5));DG=area('reflet',(0,-.4,5.2),(0,0,0),2.4,0,(1,.62,.2))
# guirlandes floues au fond
rg=np.random.default_rng(4);BUL=mat('ampoule',lambda nt,N,o:(lambda e,oi:(nt.links.new(oi.outputs['Color'],e.inputs[0]),nt.links.new(oi.outputs['Alpha'],e.inputs[1]),nt.links.new(e.outputs[0],o.inputs[0])))(N('ShaderNodeEmission'),N('ShaderNodeObjectInfo')))
bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.11);SP=D.meshes.new('ampoule');bm.to_mesh(SP);bm.free();SP.materials.append(BUL);AMP=[]
for r in range(4):
    for i in range(16):
        x=(i-7.5)*2.3+rg.uniform(-.4,.4);y=19+r*4;z=5.5+r*1.9-1.6*math.cos((i-7.5)/7.5*math.pi*1.5)+rg.uniform(-.3,.3);o=D.objects.new('ampoule',SP);COL.objects.link(o);o.location=(x,y,z);o.color=(1,.60,.24,1);AMP.append((o,rg.uniform(0,6.28),rg.uniform(.6,1.2)))
# anneaux de lumière sur la peau
RG=[]
for i in range(6):o=D.objects.new('anneau',RGE);COL.objects.link(o);RG.append(o)
for n_ in RGM.node_tree.nodes:
    if n_.type=='EMISSION':n_.inputs[1].default_value=14
CR_,CL_=(1,.50,.06),(.03,.60,1)
# faisceaux de projecteurs dans la fumée
def fcone(nt,N,o):
    L=nt.links.new;tc=N('ShaderNodeTexCoord');sx=N('ShaderNodeSeparateXYZ');L(tc.outputs['Object'],sx.inputs[0]);lw=N('ShaderNodeLayerWeight');lw.inputs[0].default_value=.5;iv=N('ShaderNodeMath',operation='SUBTRACT');iv.inputs[0].default_value=1;L(lw.outputs['Facing'],iv.inputs[1]);pw=N('ShaderNodeMath',operation='POWER');L(iv.outputs[0],pw.inputs[0]);pw.inputs[1].default_value=2.4
    mr=N('ShaderNodeMapRange');L(sx.outputs[2],mr.inputs[0]);mr.inputs[1].default_value=-16;mr.inputs[2].default_value=0;ns=N('ShaderNodeTexNoise',_Scale=.35,_Detail=3.0);L(tc.outputs['Object'],ns.inputs['Vector']);m=N('ShaderNodeMath',operation='MULTIPLY');L(pw.outputs[0],m.inputs[0]);L(mr.outputs[0],m.inputs[1]);m2=N('ShaderNodeMath',operation='MULTIPLY');L(m.outputs[0],m2.inputs[0]);L(ns.outputs[0],m2.inputs[1]);oi=N('ShaderNodeObjectInfo');m3=N('ShaderNodeMath',operation='MULTIPLY');L(m2.outputs[0],m3.inputs[0]);L(oi.outputs['Alpha'],m3.inputs[1]);e=N('ShaderNodeEmission');L(oi.outputs['Color'],e.inputs[0]);L(m3.outputs[0],e.inputs[1]);a=N('ShaderNodeAddShader');L(e.outputs[0],a.inputs[0]);L(N('ShaderNodeBsdfTransparent').outputs[0],a.inputs[1]);L(a.outputs[0],o.inputs[0])
CNM=mat('faisceau',fcone);bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=False,segments=64,radius1=3.0,radius2=.25,depth=17);bmesh.ops.translate(bm,verts=bm.verts,vec=(0,0,-8.5));CNG=D.meshes.new('faisceau');[setattr(f,'smooth',True) for f in bm.faces];bm.to_mesh(CNG);bm.free();CNG.materials.append(CNM);CNE=[]
for i,(x,c) in enumerate(((-6.5,(.03,.45,1)),(-2.4,(1,.5,.1)),(2.4,(.45,.16,1)),(6.5,(1,.2,.35)))):
    o=D.objects.new('faisceau',CNG);COL.objects.link(o);o.location=(x,8+abs(x)*.2,12.5);o.visible_shadow=False;o.visible_diffuse=False;CNE.append((o,x,c,i))
# confettis en feuille
PAL=[(1,.66,.2),(1,.66,.2),(.03,.60,1),(1,.5,.06),(.42,.2,1),(1,.2,.32)]
CM=mat('confetti',lambda nt,N,o:(lambda p,oi:(nt.links.new(oi.outputs['Color'],p.inputs['Base Color']),nt.links.new(p.outputs[0],o.inputs[0])))(N('ShaderNodeBsdfPrincipled',_Metallic=.85,_Roughness=.22),N('ShaderNodeObjectInfo')))
bm=bmesh.new();V=[[bm.verts.new((x*.16,y*.06,.05*math.sin(x*2.4))) for y in(-1,1)] for x in np.linspace(-1,1,7)]
for a,b in zip(V,V[1:]):bm.faces.new((a[0],b[0],b[1],a[1])).smooth=True
CF=D.meshes.new('confetti');bm.to_mesh(CF);bm.free();CF.materials.append(CM);CONF=[]
for i in range(170):
    o=D.objects.new('confetti',CF);COL.objects.link(o);o.color=(*PAL[i%6],1);a=rg.uniform(0,6.28);v=rg.uniform(5,17);e=rg.uniform(.9,1.45);s=rg.uniform(.7,1.5);o.scale=(s,s*rg.uniform(.7,1.3),s);CONF.append((o,np.array([math.cos(a)*math.cos(e)*v,math.sin(a)*math.cos(e)*v,math.sin(e)*v]),rg.uniform(-9,9,3),rg.uniform(0,6.28,3),np.array([(r:=.95*rg.uniform()**.5)*math.cos(h:=rg.uniform(0,6.28)),r*math.sin(h),rg.uniform(0,.5)])))
def conf(t):
    u=t-BOOM
    for o,v,w,p,q in CONF:
        o.hide_render=not 0<u<2.45
        if o.hide_render:continue
        k=2.6;s=(1-math.exp(-k*u))/k;g=4.2;z=.1+q[2]+v[2]*s-g*(u-s)*1.25
        o.location=(q[0]+v[0]*s+.18*math.sin(3*u+p[0]),q[1]+v[1]*s+.18*math.cos(2.6*u+p[1]),z);o.rotation_euler=tuple(p+w*(s*1.6+.35*u))
def lift(t,q):
    h=[a for a in HITS if a[2]==q];p=[a for a in h if a[0]<=t];n=[a for a in h if a[0]>t]
    if not p:a=(CUT-.5,0,q)
    else:a=p[-1]
    if not n:return 0
    b=n[0];g=b[0]-a[0];u=(t-a[0])/g;A=min(1.25,(g/.42)**.8)*(.35+.75*b[1])*(1 if b[0]<5 else .62);A=min(A,1.25)
    return A*(sm(u/.55) if u<.55 else 1-sm((u-.55)/.45)**1.0*1.0) if u<.55 else A*(1-((u-.55)/.45)**2.2)
def camB(t):
    u=min(1,max(0,(t-CUT)/(BOOM-CUT)));e=u*u*(3-2*u)
    p=np.array([1.1,-10.6,3.6])*(1-e)+np.array([0,-13.8,5.6])*e;to=np.array([0,.2,.6])*(1-e)+np.array([0,.2,.86])*e
    s=t-BOOM
    if s>0:p=p+np.array([0,-1.1,.15])*out_(s/1.1)+np.array([.03*math.sin(s*60),0,.05*math.cos(s*47)])*math.exp(-s*6);
    return p,to
def pose(t):
    A=t<CUT
    tt=t
    if A:
        c=min(CLICS,key=lambda a:abs(a-t) if t<a+.25 else 9);d=t-c;op=abs(math.sin(math.pi*min(1,abs(d)/.25)*.5)) if abs(d)<.25 else 1
        op=.9*op;w=.05*math.sin(t*2)
        hold(HR,'R',(-.62+.55*op,.5,3.05+.25*op+w),-.50-.18*op,.50-.16*op,ROLL);hold(HL,'L',(.62-.55*op,.36,3.0+.25*op-w),-.46-.18*op,-.50+.16*op,-ROLL)
        e=t/CUT;look((.9-.5*e,-9.6+1.0*e,3.0+.2*e),(0,.3,2.35),50,(0,-1.2,2.6),2.6)
    else:
        for H,q,x in((HR,'R',.22),(HL,'L',-.24)):
            l=lift(t,q);side=1 if q=='R' else -1;yw=.36*(1 if q=='R' else -1)
            if l is None:l=0
            b=max([0]+[v*math.exp(-(t-a)*7) for a,v,s in HITS if s==q and a<=t])
            pt=.16-.80*l;L_=4.06-GRIP;yw*=1-.2*l;gz=.055+L_*math.sin(.16)+.95*l
            hold(H,q,(x+side*.2*l,.05-.35*l,gz-L_*math.sin(pt)),pt,yw,ROLL*side)
        p,to=camB(t);look(p,to,62,(0,-1.3,.9),3.2)
    # peau, anneaux, lumières
    z=np.zeros(len(HV));r=np.hypot(HV[:,0],HV[:,1])
    hs=[] if A else [h for h in HITS if 0<=t-h[0]<.7]
    for a,v,q in hs:
        u=t-a;z+=.035*v*np.exp(-u*11)*np.cos(r*5-u*60)*(1-(r/RD)**2)
    V=HV.copy();V[:,2]=z;HEAD.data.vertices.foreach_set('co',V.astype(np.float32).ravel());HEAD.data.update()
    for o in RG:o.hide_render=True
    for o,(a,v,q) in zip(RG,hs[::-1]):
        u=t-a;f=.25+1.2*out_(u/.45);o.hide_render=False;o.scale=(f,f,1);o.location=((-.22 if q=='R' else .24)*(1-min(1,u*4)),-.1*(1-min(1,u*4)),.012+.002*RG.index(o));o.color=(*(CR_ if q=='R' else CL_),min(1,1.6*v)*math.exp(-u*4.5)*(1-sm((f-1.2)/.25)))
    # lumières : sombres au décompte, tout s'ouvre sur l'explosion
    b=t-BOOM;dim=.45 if A else .55+.45*sm((t-CUT)/(BOOM-CUT)) if b<0 else 1
    KEY.data.energy=1300*(.35 if A else dim);CON.data.energy=2600*(1.1 if A else .8+.2*dim);CO2.data.energy=1300*(1.2 if A else 1)
    FL.data.energy=(5200*math.exp(-b*7) if b>=0 else 0)
    DG.data.energy=0 if A else 500*sm((t-2.4)/1.6)
    pu=0 if A else max([0]+[v*math.exp(-(t-a)*6) for a,v,q in hs])
    for o,p,k in AMP:o.color=(1,.58,.22,k*((7+2*math.sin(t*math.pi*2+p))*(.5 if A else dim)+9*pu*(.5+.5*math.sin(p*3))+ (30*math.exp(-b*3) if b>=0 else 0)))
    conf(t)
    for o,x,c,i in CNE:
        on=(.35 if t>=CLICS[i] else 0)+.8*math.exp(-max(0,t-CLICS[i])*5)*(t>=CLICS[i]) if A else .4+.5*pu+(1.6*math.exp(-b*2.5)+.35 if b>=0 else 0)
        sw=.30*math.sin(t*math.pi+i*1.57) if b>=0 else .5*math.sin(t*math.pi*1.5+i*2)*(1-sm((t-3.4)/.6))
        o.color=(*c,on*.9);o.rotation_euler=(.35,-math.atan2(-x*.8,12)+sw*.5,0)
IMG=[]
def fond(f):
    a=f//2*2;b=min(a+2,512) if f%2 else a
    if f==123:b=a
    for j,q in enumerate((a,b)):
        p=f'{B}/flou/{q:04d}.exr';o=IMG[j].image;IMG[j].image=D.images.load(p,check_existing=True)
    IMG[2].inputs[0].default_value=.5 if f%2 else 0
BGO=[c[0] for c in CNE]+[a[0] for a in AMP]
FGO=[o for o in COL.objects if o.type=='MESH' and o not in BGO]
def layer(k,w,n):# net : objets sur fond transparent ; flou : salle seule, petite, agrandie au montage
    setup(w,n);R.film_transparent=False
    for o in BGO:o.visible_camera=k!='net'
    for o in FGO:o.visible_camera=k=='net'
    R.image_settings.file_format='PNG' if k=='net' else 'OPEN_EXR';R.image_settings.color_mode='RGB'
    if k=='net':# la salle déjà calculée sert de fond, vue de la caméra seulement
        nt=S.world.node_tree;L=nt.links.new;b0=nt.nodes['Background'];out=[x for x in nt.nodes if x.type=='OUTPUT_WORLD'][0];tc=nt.nodes.new('ShaderNodeTexCoord');IMG.clear()
        for j in(0,1):t=nt.nodes.new('ShaderNodeTexImage');t.interpolation='Cubic';t.extension='EXTEND';L(tc.outputs['Window'],t.inputs[0]);IMG.append(t)
        mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';L(IMG[0].outputs[0],mx.inputs[6]);L(IMG[1].outputs[0],mx.inputs[7]);IMG.append(mx);b1=nt.nodes.new('ShaderNodeBackground');L(mx.outputs[2],b1.inputs[0]);lp=nt.nodes.new('ShaderNodeLightPath');ms=nt.nodes.new('ShaderNodeMixShader');L(lp.outputs['Is Camera Ray'],ms.inputs[0]);L(b0.outputs[0],ms.inputs[1]);L(b1.outputs[0],ms.inputs[2]);L(ms.outputs[0],out.inputs[0])
def setup(w,n):
    R.resolution_x=w;R.resolution_y=int(round(w*844/390/2)*2);cy.samples=n;cy.adaptive_threshold=.08;cy.max_bounces=5;cy.denoising_quality='BALANCED'
    if os.environ.get('GPU'):
        p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices()
        for d in p.devices:d.use=d.type=='OPTIX'
        cy.device='GPU';cy.denoising_use_gpu=True
if __name__=='__main__' and 'still' in sys.argv:
    import time
    setup(int(sys.argv[2]),int(sys.argv[3]))
    for t in map(float,sys.argv[5:]):
        pose(t);b=[]
        if os.environ.get('NUM'):
            for i,c in enumerate(os.environ['NUM']):bb=balloon(c,8);bb.location=((i-(len(os.environ['NUM'])-1)/2)*1.55,-.6,3.55);bb.scale=(1.45,)*3
        t0=time.time();R.filepath=f'{B}/{sys.argv[4]}_{t:05.2f}.png';bpy.ops.render.render(write_still=True);print('IMG',t,round(time.time()-t0,1),flush=True)

if __name__=='__main__' and 'seq' in sys.argv:# film.py seq couche largeur ech n0 n1 pas reste/mod
    import time
    k,w,n,n0,n1,st=sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6]),int(sys.argv[7]);a,m=map(int,sys.argv[8].split('/'));layer(k,w,n);os.makedirs(f'{B}/{k}',exist_ok=True)
    for f in [q for i,q in enumerate(sorted(range(n0,n1,st),key=lambda q:(0 if q%4==0 else 1 if q%2==0 else 2,q))) if i%m==a]:
        p=f'{B}/{k}/{f:04d}.'+('png' if k=='net' else 'exr')
        if os.path.exists(p):continue
        t0=time.time();pose(f/60);k=='net' and fond(f);R.filepath=p+'.tmp'+p[-4:];bpy.ops.render.render(write_still=True);os.rename(p+'.tmp'+p[-4:],p);print('IMG',f,round(time.time()-t0,1),flush=True)
