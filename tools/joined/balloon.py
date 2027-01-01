# venv/bin/python balloon.py chiffre... : gonfle un chiffre en feuille métallique (tissu sous pression), garde des étapes
import bpy,sys,numpy as np,time
F=os.path.dirname(os.path.abspath(__file__))+'/../../assets/fonts/BricolageGrotesque-Bold.ttf'
for ch in sys.argv[1:]:
    t0=time.time();bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
    c=bpy.data.curves.new('c','FONT');c.body=ch;c.font=bpy.data.fonts.load(F);c.size=2.9;c.extrude=.05;c.offset=.02 if ch not in '69' else .008;c.align_x='CENTER';c.resolution_u=12
    o=bpy.data.objects.new('c',c);S.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o=bpy.context.object
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=.021 if ch not in '69' else .0233;bpy.ops.object.modifier_apply(modifier='r')
    s=o.modifiers.new('s','SMOOTH');s.factor=.5;s.iterations=4;bpy.ops.object.modifier_apply(modifier='s')
    m=o.modifiers.new('k','CLOTH');q=m.settings;q.quality=8;q.mass=.1;q.air_damping=4;q.tension_stiffness=q.compression_stiffness=60;q.shear_stiffness=30;q.bending_stiffness=.08;q.tension_damping=q.compression_damping=10
    q.use_pressure=True;q.uniform_pressure_force=9;q.effector_weights.gravity=0;q.shrink_min=-.02;m.collision_settings.use_collision=False;m.point_cache.frame_end=60
    V=[];
    for f in range(1,46):
        S.frame_set(f);e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        if f in(1,3,5,8,12,18,26,36,45):a=np.empty(len(e.data.vertices)*3,np.float32);e.data.vertices.foreach_get('co',a);V.append(a.reshape(-1,3))
    fc=[tuple(p.vertices) for p in o.data.polygons];V=np.array(V)
    np.savez_compressed(f'dig/{ch}.npz',V=V,F=np.array([f if len(f)==4 else (*f,f[-1]) for f in fc]));print(ch,V.shape,V[-1].min(0),V[-1].max(0),round(time.time()-t0,1),flush=True)
