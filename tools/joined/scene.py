# Scène : caisse claire, mains fantômes à baguettes, ballons. 1 unité = 10 cm. Batteur en +y, caméra en -y.
import bpy,bmesh,math,numpy as np,sys,os,random
from mathutils import Vector,Matrix,Euler
D=bpy.data;bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;COL=S.collection
sm=lambda u:(lambda v:v*v*(3-2*v))(min(1,max(0,u)))
exec(open(f'{ICI}/kit.py',encoding='utf8').read())


def pbsdf(name,col,rough,metal=0,**k):
    def f(nt,N,o):
        p=N('ShaderNodeBsdfPrincipled');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
        for a,v in k.items():p.inputs[a.replace('_',' ')].default_value=v
        nt.links.new(p.outputs[0],o.inputs[0])
    return mat(name,f)
def lathe(name,prof,m,seg=128,closed=False):
    bm=bmesh.new();V=[[bm.verts.new((r*math.cos(2*math.pi*j/seg),r*math.sin(2*math.pi*j/seg),z)) for r,z in prof] for j in range(seg)];n=len(prof)
    for j in range(seg):
        for i in range(n if closed else n-1):bm.faces.new((V[j][i],V[(j+1)%seg][i],V[(j+1)%seg][(i+1)%n],V[j][(i+1)%n]))
    l=bm.loops.layers.uv.new('UV');bm.normal_update()
    for fa in bm.faces:
        fa.smooth=True
        for q in fa.loops:
            a=math.atan2(q.vert.co.y,q.vert.co.x)/(2*math.pi);q[l].uv=(a*11,q.vert.co.z)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);me=D.meshes.new(name);bm.to_mesh(me);bm.free();o=D.objects.new(name,me);COL.objects.link(o);me.materials.append(m);return o
def rod(name,a,b,r,m,r2=None,seg=20):
    a,b=Vector(a),Vector(b);bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r2 or r,depth=(b-a).length);me=D.meshes.new(name);[setattr(f,'smooth',True) for f in bm.faces];bm.to_mesh(me);bm.free();o=D.objects.new(name,me);COL.objects.link(o);o.location=(a+b)/2;o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();me.materials.append(m);return o
# ---- caisse claire
DR=D.objects.new('caisse',None);COL.objects.link(DR)
RD=1.46;BR=pbsdf('laiton',(1,.62,.26),.16,1);CR=pbsdf('chrome',(.86,.87,.9),.10,1)
def fshell(nt,N,o):# laque bleu nuit pailletée
    L=nt.links.new;tc=N('ShaderNodeTexCoord');v=N('ShaderNodeTexVoronoi',_Scale=42.0);L(tc.outputs['Object'],v.inputs['Vector']);p=N('ShaderNodeBsdfPrincipled',_Base_Color=(.045,.03,.30,1),_Roughness=.25,_Metallic=.75);p.inputs['Coat Weight'].default_value=1;p.inputs['Coat Roughness'].default_value=.03
    hs=N('ShaderNodeHueSaturation');hs.inputs['Color'].default_value=(.10,.05,.55,1);sp=N('ShaderNodeSeparateColor');L(v.outputs['Color'],sp.inputs[0]);mr=N('ShaderNodeMapRange');L(sp.outputs[0],mr.inputs[0]);mr.inputs[3].default_value=.25;mr.inputs[4].default_value=2.2;L(mr.outputs[0],hs.inputs['Value']);mh=N('ShaderNodeMapRange');L(sp.outputs[1],mh.inputs[0]);mh.inputs[3].default_value=.44;mh.inputs[4].default_value=.60;L(mh.outputs[0],hs.inputs['Hue']);L(hs.outputs[0],p.inputs['Base Color'])
    nm=N('ShaderNodeNormalMap');cb=N('ShaderNodeMix',data_type='RGBA');cb.inputs[0].default_value=.16;cb.inputs[6].default_value=(.5,.5,1,1);L(v.outputs['Color'],cb.inputs[7]);L(cb.outputs[2],nm.inputs[1]);L(nm.outputs[0],p.inputs['Normal']);L(p.outputs[0],o.inputs[0])
SH=mat('fut',fshell)
def fhead(nt,N,o):# peau sablée, un peu usée au centre
    L=nt.links.new;tc=N('ShaderNodeTexCoord');n=N('ShaderNodeTexNoise',_Scale=60.0,_Detail=3.0);L(tc.outputs['Object'],n.inputs['Vector']);n2=N('ShaderNodeTexNoise',_Scale=2.2,_Detail=6.0);L(tc.outputs['Object'],n2.inputs['Vector'])
    ln=N('ShaderNodeVectorMath',operation='LENGTH');L(tc.outputs['Object'],ln.inputs[0]);mr=N('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP');L(ln.outputs['Value'],mr.inputs[0]);mr.inputs[1].default_value=.15;mr.inputs[2].default_value=.95;mr.inputs[3].default_value=.5;mr.inputs[4].default_value=0
    mm=N('ShaderNodeMath',operation='MULTIPLY');L(mr.outputs[0],mm.inputs[0]);L(n2.outputs[0],mm.inputs[1]);c=N('ShaderNodeMix',data_type='RGBA');L(mm.outputs[0],c.inputs[0]);c.inputs[6].default_value=(.27,.25,.235,1);c.inputs[7].default_value=(.10,.09,.085,1)
    p=N('ShaderNodeBsdfPrincipled',_Roughness=.55);L(c.outputs[2],p.inputs['Base Color']);p.inputs['Subsurface Weight'].default_value=.15;b=N('ShaderNodeBump');b.inputs['Strength'].default_value=.12;b.inputs['Distance'].default_value=.02;L(n.outputs[0],b.inputs['Height']);L(b.outputs[0],p.inputs['Normal']);L(p.outputs[0],o.inputs[0])
HEAD=lathe('peau',[(RD*i/26,0) for i in range(1,27)],mat('peau',fhead));bm=bmesh.new();bm.from_mesh(HEAD.data);e=[x for x in bm.edges if len(x.link_faces)==1 and x.verts[0].co.length<.2];bmesh.ops.contextual_create(bm,geom=e);bm.to_mesh(HEAD.data);bm.free()
HV=np.array([v.co for v in HEAD.data.vertices])
parts=[HEAD,lathe('fut',[(RD-.03,-.18),(RD+.01,-.2),(RD+.01,-1.38),(RD-.03,-1.4)],SH)]
def hoop(z,s):# cercle embouti : bord roulé et collerette
    p=[(RD+.02,z-s*.02),(RD+.10,z-s*.02),(RD+.115,z+s*.10),(RD+.13,z+s*.17),(RD+.19,z+s*.19),(RD+.20,z+s*.155),(RD+.155,z+s*.13),(RD+.145,z+s*.04),(RD+.14,z-s*.12),(RD+.24,z-s*.15),(RD+.24,z-s*.185),(RD+.10,z-s*.185),(RD+.04,z-s*.1)]
    o=lathe('cercle',p,BR,160,True);b=o.modifiers.new('b','BEVEL');b.width=.012;b.segments=3;b.limit_method='ANGLE';return o
parts+=[hoop(.0,1),hoop(-1.58,-1)]
for k in range(10):
    a=2*math.pi*(k+.5)/10;c,s=math.cos(a),math.sin(a);q=lambda r,z:(r*c,r*s,z)
    parts+=[rod('tirant',q(RD+.19,-.1),q(RD+.19,-1.5),.022,CR),rod('ecrou',q(RD+.19,-.10),q(RD+.19,.10),.045,CR,seg=6),rod('tete',q(RD+.19,-.13),q(RD+.19,-.10),.06,CR),rod('ecrou',q(RD+.19,-1.72),q(RD+.19,-1.5),.045,CR,seg=6)]
    o=rod('coquille',q(RD+.13,-1.12),q(RD+.13,-.48),.075,BR,seg=32);b=o.modifiers.new('b','BEVEL');b.width=.03;b.segments=4;b.limit_method='ANGLE';parts.append(o)
    parts+=[rod('pied',q(RD-.02,-.62),q(RD+.13,-.62),.05,BR),rod('pied',q(RD-.02,-.98),q(RD+.13,-.98),.05,BR)]
for o in parts:o.parent=DR
# pied
for k in range(3):
    a=math.radians(-90+120*k);c,s=math.cos(a),math.sin(a);rod('bras',(0,0,-2.3),(1.98*c,1.98*s,-1.85),.06,CR).parent=DR;rod('crochet',(1.98*c,1.98*s,-1.88),(1.98*c,1.98*s,-1.55),.075,pbsdf('gomme',(.02,.02,.02),.6)).parent=DR
rod('mat',(0,0,-2.2),(0,0,-7),.11,CR).parent=DR
# ---- mains et baguettes
GH=mat('fantome',fgh);HR,HL=loadhand('right'),loadhand('left')
WD=pbsdf('hickory',(.72,.43,.20),.38,0,Coat_Weight=.5,Coat_Roughness=.15)
def stick():
    L_=4.06;pr=[(0,0),(.05,.012),(.07,.05),(.072,.3),(.072,2.9),(.055,3.45),(.032,3.84),(.030,3.88),(.044,3.93),(.050,3.98),(.040,4.04),(.0,4.06)];o=lathe('baguette',[(r+1e-4,z) for r,z in pr],WD,28);o.data.transform(Matrix.Rotation(-math.pi/2,4,'X'));return o
STK={'R':stick(),'L':stick()}
GRIP=1.35
def fist(s):
    Q=np.zeros((6,3));Q[1]=[-.10*s,-.62,-.35]
    for f,(y,a,b) in {2:(.02*s,-.95,-1.02),3:(0,-1.12,-1.25),4:(0,-1.18,-1.32),5:(-.03*s,-1.20,-1.30)}.items():Q[f]=[y,a,b]
    return Q
def skin(H,QQ,R,w,fw):
    J=H['J'];s=H['s'];out={'wrist':(np.eye(3),J['wrist'])}
    for f,c in CH.items():
        ch,tp=chain([J[n] for n in c],QQ[f],f==1,s)
        for (Rj,pj),n in zip(ch,c):out[n]=(Rj,pj)
        out[c[3]]=(ch[2][0],tp)
    V=np.zeros_like(H['V'])
    for i,n in enumerate(H['names']):
        W=H['W'][:,i:i+1]
        if W.any():Rj,pj=out.get(n,(np.eye(3),J[n]));V+=W*(pj+(H['V']-J[n])@Rj.T)
    TA=np.array(Vector((0,-1,0)).rotation_difference(Vector(R.T@fw)).to_matrix());u=np.clip((.15-V[:,1])/.75,0,1);u=(u*u*(3-2*u))[:,None];V=V*(1-u)+((V-J['wrist'])@TA.T+J['wrist'])*u
    H['ob'].data.vertices.foreach_set('co',(w+V@R.T).astype(np.float32).ravel());H['ob'].data.update()
nrm=lambda v:np.array(v,float)/np.linalg.norm(v)
def gripc(H):# centre du poing et axe de la baguette, repère de la main
    J=H['J'];s=H['s'];a=J['index-phalanx-proximal'];b=J['ring-phalanx-proximal'];return (a+b)/2+np.array([-.05*s,-.05,-.27]),nrm((-.38*s,.90,.06))
def hold(H,side,tip,pitch,yaw,roll=0):# baguette : pointe, montée, direction (0 : vers le fond) ; la main suit, vue de dos
    d=np.array([-math.sin(yaw)*math.cos(pitch),math.cos(yaw)*math.cos(pitch),-math.sin(pitch)]);g=np.array(tip)-d*(4.06-GRIP);s=H['s'];J=H['J']
    fy=s*.30;fd=.22+.35*max(0,-pitch);fw=np.array([math.sin(fy)*math.cos(fd),-math.cos(fy)*math.cos(fd),-math.sin(fd)])# avant-bras : vers le joueur, coude un peu dehors et plus bas
    c,dl=gripc(H);up=np.array([0,0,1.])-roll*np.array([math.cos(yaw),math.sin(yaw),0]);zt=nrm(up-d*(up@d));z0=np.array([0,0,1.]);zl=nrm(z0-dl*(z0@dl))
    A=np.array([dl,zl,np.cross(dl,zl)]).T;B=np.array([d,zt,np.cross(d,zt)]).T;R=B@A.T
    Q=fist(s);pr=nrm(np.cross(dl,zl))*s
    if pr[1]>0:pr=-pr
    for f in(2,3,4,5):# le bout des doigts passe sous la baguette et revient vers la paume
        if f>3:Q[f]=np.array([0,-1.25-.1*(f-4),-1.45]);continue
        b=J[CH[f][0]];p=c+dl*((b[0]-c[0])/dl[0])
        if p[1]<b[1]-.30:p=p+np.array([0,b[1]-.30-p[1],0])
        q0=np.array([0,-1.15,-1.25]);Q[f]=ik([J[n] for n in CH[f]],p-zl*.13+pr*.10,False,s,q0,q0)
    r=np.array([-.3*s,-.3,0.]);Q[1]=ik([J[n] for n in CH[1]],c+dl*.28+pr*.10+zl*-.02,True,s,r,r)
    skin(H,Q,R,g-R@c,fw)
    o=STK[side];x=nrm(np.cross(d,zt));M=np.array([x,d,np.cross(x,d)]).T;o.matrix_world=Matrix([[*M[i],(np.array(tip)-d*4.03)[i]] for i in range(3)]+[[0,0,0,1]])
# ---- fond : salle floue et guirlande
def world(k=.35,rot=0,h='theater_01'):
    w=D.worlds.new('w');S.world=w;w.use_nodes=True;nt=w.node_tree;n=nt.nodes.new('ShaderNodeTexEnvironment');n.image=D.images.load(f'{B}/hdr/{h}.hdr');m=nt.nodes.new('ShaderNodeMapping');m.inputs['Rotation'].default_value=(0,0,rot);t=nt.nodes.new('ShaderNodeTexCoord');b=nt.nodes['Background'];b.inputs[1].default_value=k
    nt.links.new(t.outputs['Generated'],m.inputs[0]);nt.links.new(m.outputs[0],n.inputs[0]);nt.links.new(n.outputs[0],b.inputs[0])
# ---- caméra, rendu
CAM=D.objects.new('cam',D.cameras.new('cam'));COL.objects.link(CAM);S.camera=CAM
def look(p,to,lens,foc,fst,roll=0):
    CAM.location=p;CAM.rotation_euler=((Vector(to)-Vector(p)).to_track_quat('-Z','Y')@Euler((0,0,roll)).to_quaternion()).to_euler();c=CAM.data;c.lens=lens;c.sensor_fit='VERTICAL';c.sensor_height=36;c.dof.use_dof=True;c.dof.focus_distance=(Vector(foc)-Vector(p)).length;c.dof.aperture_fstop=fst/10;c.dof.aperture_blades=0
GOLD=pbsdf('ballon',(1,.78,.34),.11,1)
def balloon(ch,k,m=GOLD):
    z=np.load(f'{B}/dig/{ch}.npz');me=D.meshes.new('ballon');V=z['V'][k].copy();V-=[(V[:,0].min()+V[:,0].max())/2,(V[:,1].min()+V[:,1].max())/2,0];me.from_pydata(V.tolist(),[],[tuple(dict.fromkeys(f)) for f in z['F'].tolist()]);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.materials.append(m);o=D.objects.new('ballon',me);COL.objects.link(o);o.modifiers.new('s','SUBSURF').render_levels=1;o.rotation_euler=(math.pi/2,0,0);return o
R=S.render;R.engine='CYCLES';cy=S.cycles;cy.samples=32;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.05;cy.use_denoising=True;cy.max_bounces=6;cy.transparent_max_bounces=40;cy.caustics_reflective=cy.caustics_refractive=False;R.use_persistent_data=True;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';R.image_settings.file_format='PNG'
