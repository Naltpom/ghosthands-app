# digits.py reste/mod : chaque chiffre, du plat au gonflé, puis en rotation lente, sur fond transparent
import os,sys;ICI=os.environ['ICI']=os.path.dirname(os.path.abspath(__file__));A_=sys.argv;sys.argv=['x'];exec(open(f'{ICI}/film.py',encoding='utf8').read())
a,m=map(int,A_[1].split('/'));pose(6.55)
for o in BGO+FGO:o.visible_camera=False
R.film_transparent=True;R.image_settings.file_format='PNG';R.image_settings.color_mode='RGBA';R.resolution_x,R.resolution_y=420,520;GOLD.node_tree.nodes['Principled BSDF' if 'Principled BSDF' in GOLD.node_tree.nodes else 0].inputs['Base Color'].default_value=(1,.78,.34,1);cy.samples=40;cy.adaptive_threshold=.04;cy.max_bounces=5
C=np.array([0,-.6,3.55]);look((0,-15.3,3.9),C,62,C,90);CAM.data.dof.use_dof=False;CAM.data.sensor_fit='VERTICAL';CAM.data.lens=36*14.7/2.28
ST=[(0,.35,0,.0),(0,1,0,.0),(1,.6,0,0),(1,.9,0,0),(1,1.15,0,0)]+[(2,1.25,0,(j-4)*4.5) for j in range(9)]
os.makedirs(f'{B}/spr',exist_ok=True)
J=[(d,i) for d in range(10) for i in range(len(ST))]
for d,i in J[a::m]:
    p=f'{B}/spr/{d}_{i:02d}.png'
    if os.path.exists(p) or ('q' in A_ and i!=9):continue
    k,th,_,yaw=ST[i];b=balloon(str(d),k);b.location=C;b.scale=(1.55,1.55,1.55*th);b.rotation_euler=(math.pi/2,0,math.radians(yaw));R.filepath=p;bpy.ops.render.render(write_still=True);D.objects.remove(b);print('D',d,i,flush=True)
