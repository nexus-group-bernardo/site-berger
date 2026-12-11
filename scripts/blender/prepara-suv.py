# Prepara o SUV: remove emblemas, reorienta (x frente, chão em 0), reduz e exporta GLB+Draco.
# Uso: blender --background --factory-startup --python scripts/blender/prepara-suv.py -- "Audi RS Q8 2019.fbx" public/models/suv.glb
import bpy, bmesh, sys, math, mathutils
argv = sys.argv[sys.argv.index("--")+1:]
src, out = argv[0], argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)
o=[x for x in bpy.data.objects if x.type=='MESH'][0]
bpy.context.view_layer.objects.active=o; o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me=o.data; matname=[m.name if m else '' for m in me.materials]
bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
parent=list(range(len(bm.verts)))
def f(a):
    while parent[a]!=a:
        parent[a]=parent[parent[a]]; a=parent[a]
    return a
for e in bm.edges:
    a,b=f(e.verts[0].index),f(e.verts[1].index)
    if a!=b: parent[a]=b
box={}
for v in bm.verts:
    r=f(v.index); co=v.co
    d=box.get(r)
    if d is None: box[r]=[co.copy(),co.copy()]
    else: d[0]=mathutils.Vector(map(min,d[0],co)); d[1]=mathutils.Vector(map(max,d[1],co))
def badge(r, mats):
    mn,mx=box[r]; c=(mn+mx)/2; s=max(mx-mn)
    if s>0.13: return False
    # anéis da grade
    if c.y<-2.4 and abs(c.x)<0.12 and -0.07<c.z<-0.04: return True
    # "RS" da grade
    if c.y<-2.4 and -0.37<c.x<-0.27 and -0.112<c.z<-0.095: return True
    # anéis da tampa traseira
    if c.y>2.39 and abs(c.x)<0.08 and 0.19<c.z<0.22: return True
    # "RS Q8" traseiro
    if 2.34<c.y<2.40 and 0.41<c.x<0.59 and -0.005<c.z<0.02: return True
    # anéis das calotas
    if abs(c.x)>0.88 and abs(abs(c.y)-1.5)<0.06 and abs(c.z+0.463)<0.02 and s<0.03 and mats=={'Glossy Headlights'}: return True
    return False
fm={}
for fc in bm.faces: fm.setdefault(f(fc.verts[0].index), set()).add(matname[fc.material_index])
kill=[fc for fc in bm.faces if badge(f(fc.verts[0].index), fm[f(fc.verts[0].index)])]
print("BADGE FACES", len(kill), "ISLANDS", len({f(fc.verts[0].index) for fc in kill}))
# calota: o que sobrou do emblema vira metal preto
bmi = matname.index('Black metal')
caps=0
for fc in bm.faces:
    r=f(fc.verts[0].index); mn,mx=box[r]; c=(mn+mx)/2
    if matname[fc.material_index]=='Glossy Headlights' and abs(c.x)>0.88 and abs(abs(c.y)-1.5)<0.06 and max(mx-mn)<0.07:
        fc.material_index=bmi; caps+=1
print("CAP FACES recolored", caps)
bmesh.ops.delete(bm, geom=kill, context='FACES')
bm.to_mesh(me); bm.free()
# frente para +X, chão em z=0 (glTF: x frente, y cima, z direita)
o.rotation_euler=(0,0,math.pi/2)
bpy.ops.object.transform_apply(rotation=True)
zmin=min(v.co.z for v in me.vertices)
o.location=(0,0,-zmin); bpy.ops.object.transform_apply(location=True)
# separa por material e reduz
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
ratio={'Car Paint':0.5,'Black metal':0.05,'Tire':0.05,'Red metal':0.06,'Brake Disk':0.06,'Rims .001':0.35,'Glass':1,'Glass Darker':1,'Glossy Mirror':1,'Black Glass':1}
tot=0
for ob in list(bpy.data.objects):
    if ob.type!='MESH': continue
    m=ob.data.materials[0].name
    ob.name=m
    r=ratio.get(m,0.15)
    if r<1:
        mod=ob.modifiers.new("dec",'DECIMATE'); mod.ratio=r; mod.use_collapse_triangulate=True
        bpy.context.view_layer.objects.active=ob
        bpy.ops.object.modifier_apply(modifier="dec")
    n=sum(len(p.vertices)-2 for p in ob.data.polygons); tot+=n
    print(f"  {m:28s} {n}")
print("TOTAL", tot)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=7, export_draco_position_quantization=14, export_draco_normal_quantization=10,
    export_materials='EXPORT', export_yup=True, export_apply=True)
print("EXPORTED", out)
