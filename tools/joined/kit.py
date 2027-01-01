# matières, lumières et mains fantômes, reprises du film promo « table-piano »
def mat(n,f):
    m=D.materials.new(n);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();N=lambda t,**k:mk(nt,t,**k);o=N('ShaderNodeOutputMaterial');f(nt,N,o);return m
def mk(nt,t,**k):
    n=nt.nodes.new(t)
    for a,v in k.items():
        if a[0]=='_':n.inputs[a[1:].replace('_',' ')].default_value=v
        else:setattr(n,a,v)
    return n
def img(p,nc=False):
    i=D.images.load(p,check_existing=True)
    if nc:i.colorspace_settings.name='Non-Color'
    return i
def glow(name,k):
    def f(nt,N,o):
        oi=N('ShaderNodeObjectInfo');e=N('ShaderNodeEmission');m=N('ShaderNodeMath',operation='MULTIPLY');m.inputs[1].default_value=k;nt.links.new(oi.outputs['Alpha'],m.inputs[0]);nt.links.new(oi.outputs['Color'],e.inputs[0]);nt.links.new(m.outputs[0],e.inputs[1]);nt.links.new(e.outputs[0],o.inputs[0])
    return mat(name,f)
def area(n,loc,to,size,e,c,sp=math.pi):
    l=D.lights.new(n,'AREA');l.energy=e;l.color=c;l.size=size;l.spread=sp;o=D.objects.new(n,l);COL.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;return o

def rx(a):c,s=math.cos(a),math.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def rz(a):c,s=math.cos(a),math.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def ry(a):c,s=math.cos(a),math.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
# mains fantômes : peau calculée en numpy, doigts posés par cinématique inverse
def loadhand(side):
    b=set(D.objects);bpy.ops.import_scene.gltf(filepath=f'{MAINS}/{side}.glb');n=[o for o in D.objects if o not in b]
    ar=[o for o in n if o.type=='ARMATURE'][0];me=max((o for o in n if o.type=='MESH' and o.vertex_groups),key=lambda o:len(o.data.vertices))
    M=me.matrix_world;V=np.array([M@v.co for v in me.data.vertices]);J={b.name.replace('-finger',''):np.array(ar.matrix_world@b.head_local) for b in ar.data.bones}
    # repère : avant +y, haut +z, latéral x ; unité 10 cm. Blender importe déjà le glTF en z vers le haut : on repart des axes de la main
    f=J['middle-tip']-J['wrist'];f/=np.linalg.norm(f);l=J['index-phalanx-proximal']-J['pinky-phalanx-proximal'];l-=f*(l@f);l/=np.linalg.norm(l)
    s=1 if side=='right' else -1
    X=-l*s;Zv=np.cross(X,f);B=np.array([X,f,Zv]);o=J['wrist'];tr=lambda p:(p-o)@B.T*10
    V=tr(V);J={k:tr(p) for k,p in J.items()}
    Wt=np.zeros((len(V),len(J)));names=list(J);gi={g.index:names.index(g.name.replace('-finger','')) for g in me.vertex_groups}
    for v in me.data.vertices:
        for g in v.groups:Wt[v.index,gi[g.group]]=g.weight
    Wt/=np.maximum(Wt.sum(1,keepdims=True),1e-9)
    faces=[tuple(p.vertices) for p in me.data.polygons]
    for q in n:D.objects.remove(q)
    # soude les sommets doublés par le glTF
    k={};idx=[]
    for i,v in enumerate(np.round(V,4)):idx.append(k.setdefault(tuple(v),len(k)))
    first=[0]*len(k)
    for i,j in enumerate(idx):first[j]=i
    V=V[first];Wt=Wt[first];faces=[tuple(idx[i] for i in p) for p in faces];faces=[p for p in faces if len(set(p))==len(p)]
    # avant-bras ramené dans l'axe de la main
    q=V[V[:,1]<V[:,1].min()+.25].mean(0);az=math.atan2(q[0],-q[1]);ax=math.atan2(q[2],-q[1])
    for i in range(len(V)):
        w=sm((.12-V[i,1])/.55);V[i]=rx(ax*w*1.0)@(rz(-az*w)@V[i])
    print('bras',az,ax,V[V[:,1]<V[:,1].min()+.25].mean(0),V[:,1].min())
    m=D.meshes.new(side);m.from_pydata([tuple(v) for v in V],[],faces);m.validate();m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    a=m.attributes.new('bras','FLOAT','POINT');a.data.foreach_set('value',V[:,1].astype(np.float32));ob=D.objects.new(side,m);COL.objects.link(ob);m.materials.append(GH)
    sd=ob.modifiers.new('s','SUBSURF');sd.levels=1;sd.render_levels=1
    return dict(V=V,W=Wt,J=J,names=names,ob=ob,s=s)
def fgh(nt,N,o):
    L=nt.links.new
    def M(op,a,b=None,c=None):
        n=N('ShaderNodeMath',operation=op,use_clamp=False)
        for i,v in enumerate((a,b,c)):
            if v is None:continue
            if isinstance(v,(int,float)):n.inputs[i].default_value=v
            else:L(v,n.inputs[i])
        return n.outputs[0]
    lw=N('ShaderNodeLayerWeight');lw.inputs[0].default_value=.5;fac=lw.outputs['Facing'];br=N('ShaderNodeAttribute',attribute_name='bras').outputs['Fac'];oi=N('ShaderNodeObjectInfo');app=oi.outputs['Alpha']
    tc=N('ShaderNodeTexCoord');nz=N('ShaderNodeTexNoise',_Scale=3.2,_Detail=4.0);L(tc.outputs['Object'],nz.inputs['Vector']);z=nz.outputs[0]
    # apparition des doigts vers le bras, bord lumineux ; le bras s'efface en volutes
    fr=M('ADD',M('MULTIPLY',M('SUBTRACT',1.75,br),.38),M('MULTIPLY',M('SUBTRACT',z,.5),.22));d=M('SUBTRACT',M('MULTIPLY',app,1.9),fr)
    on=N('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP');L(d,on.inputs[0]);on.inputs[1].default_value=0;on.inputs[2].default_value=.16;on=on.outputs[0]
    ed=M('MULTIPLY',on,M('SUBTRACT',1,on))
    fa=N('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP');sg_=N('ShaderNodeSeparateColor');L(oi.outputs['Color'],sg_.inputs[0]);L(M('ADD',M('ADD',br,M('MULTIPLY',M('SUBTRACT',sg_.outputs[1],1),1.0)),M('MULTIPLY',M('SUBTRACT',z,.5),.9)),fa.inputs[0]);fa.inputs[1].default_value=-1.45;fa.inputs[2].default_value=-.2;fa=fa.outputs[0]
    dm=N('ShaderNodeMapRange');L(br,dm.inputs[0]);dm.inputs[1].default_value=1.35;dm.inputs[2].default_value=.55;dm.inputs[3].default_value=.95;dm.inputs[4].default_value=.93;DN=dm.outputs[0]
    al=M('MULTIPLY',M('MULTIPLY',on,fa),M('ADD',DN,M('MULTIPLY',M('POWER',fac,1.7),M('SUBTRACT',1,DN))))
    p=N('ShaderNodeBsdfPrincipled',_Base_Color=(.10,.24,.62,1),_Roughness=.38);p.inputs['Coat Weight'].default_value=.6;p.inputs['Coat Roughness'].default_value=.12
    e=N('ShaderNodeEmission',_Color=(.30,.68,1,1));L(M('ADD',M('MULTIPLY',M('POWER',fac,2.6),1.1),M('ADD',.04,M('MULTIPLY',ed,5))),e.inputs[1])
    ad=N('ShaderNodeAddShader');L(p.outputs[0],ad.inputs[0]);L(e.outputs[0],ad.inputs[1])
    tr=N('ShaderNodeBsdfTransparent');mx=N('ShaderNodeMixShader');ge=N('ShaderNodeNewGeometry');lp=N('ShaderNodeLightPath').outputs['Transparent Depth'];sc_=N('ShaderNodeSeparateColor');L(oi.outputs['Color'],sc_.inputs[0]);al=M('MULTIPLY',al,sc_.outputs[0]);L(M('MULTIPLY',M('MULTIPLY',al,M('SUBTRACT',1,ge.outputs['Backfacing'])),M('ADD',.12,M('MULTIPLY',.88,M('LESS_THAN',lp,.5)))),mx.inputs[0]);L(tr.outputs[0],mx.inputs[1]);L(ad.outputs[0],mx.inputs[2]);L(mx.outputs[0],o.inputs[0])

CH={1:['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip']}
for i,q in enumerate(('index','middle','ring','pinky')):CH[i+2]=[f'{q}-phalanx-proximal',f'{q}-phalanx-intermediate',f'{q}-phalanx-distal',f'{q}-tip']
def chain(P,q,th,s):
    y,a,b=q
    if th:R1=rz(y)@rx(a);R2=R1@rz(b*s*.8)@rx(-abs(b)*.3);R3=R2@rz(b*s*.8)
    else:R1=rz(y)@rx(a);R2=R1@rx(b);R3=R2@rx(b*.62)
    p1=P[0];p2=p1+R1@(P[1]-P[0]);p3=p2+R2@(P[2]-P[1]);p4=p3+R3@(P[3]-P[2]);return[(R1,p1),(R2,p2),(R3,p3)],p4
def ik(P,tg,th,s,rest,q0):
    q=np.array(q0,float);W0=np.array([.05,.02,.03])
    for _ in range(14):
        e=chain(P,q,th,s)[1]-tg;Jm=np.zeros((3,3))
        for i in range(3):dq=q.copy();dq[i]+=1e-4;Jm[:,i]=(chain(P,dq,th,s)[1]-tg-e)/1e-4
        A_=Jm.T@Jm+np.diag(W0**2);q-=np.clip(np.linalg.solve(A_,Jm.T@e+W0**2*(q-rest)),-.3,.3);q=np.clip(q,[-.6 if th else -.30,-1.4,-1.9 if not th else -1.0],[.6 if th else .30,.7,.02 if not th else .9])
    return q

def ring_(nt,N,o):
    L=nt.links.new;tc=N('ShaderNodeTexCoord');ln=N('ShaderNodeVectorMath',operation='LENGTH');L(tc.outputs['Object'],ln.inputs[0]);oi=N('ShaderNodeObjectInfo');sp=N('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP');L(ln.outputs['Value'],sp.inputs[0]);sp.inputs[1].default_value=.90;sp.inputs[2].default_value=.97;s2=N('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP');L(ln.outputs['Value'],s2.inputs[0]);s2.inputs[1].default_value=1.0;s2.inputs[2].default_value=.965
    m=N('ShaderNodeMath',operation='MULTIPLY');L(sp.outputs[0],m.inputs[0]);L(s2.outputs[0],m.inputs[1]);m2=N('ShaderNodeMath',operation='MULTIPLY');L(m.outputs[0],m2.inputs[0]);L(oi.outputs['Alpha'],m2.inputs[1]);e=N('ShaderNodeEmission');e.inputs[1].default_value=4;L(oi.outputs['Color'],e.inputs[0]);x=N('ShaderNodeMixShader');L(m2.outputs[0],x.inputs[0]);L(N('ShaderNodeBsdfTransparent').outputs[0],x.inputs[1]);L(e.outputs[0],x.inputs[2]);L(x.outputs[0],o.inputs[0])
RGM=mat('anneau',ring_);bm=bmesh.new();bmesh.ops.create_circle(bm,cap_ends=True,segments=64,radius=1);RGE=D.meshes.new('anneau');bm.to_mesh(RGE);bm.free();RGE.materials.append(RGM);RG=[]
