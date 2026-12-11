# Prepara um modelo de carro para o site: remove emblemas e interior, mapeia os
# materiais para os nomes canônicos usados em src/components/damage/carModels.ts,
# reorienta (x frente, chão em 0), reduz e exporta GLB com Draco.
#
# Uso:
#   blender --background --factory-startup --python scripts/blender/prepara-modelo.py -- <config> <entrada.fbx> <saida.glb>
#   config: sedan | picape   (o SUV usa prepara-suv.py)
import bpy, bmesh, sys, math, mathutils, re

argv = sys.argv[sys.argv.index("--") + 1:]
cfg_name, src, out = argv

# ---------------------------------------------------------------- configs
# island(obj, c, s, mats, n) -> None (segue o mapa), "delete" ou nome canônico.
# Coordenadas do Blender ANTES de girar (z para cima).

def sedan_island(obj, c, s, mats, n):
    big = max(s)
    if obj.startswith("Front Grid Remake") and big < 0.12:
        if c.y < -2.25 and -0.36 < c.x < -0.22 and 0.55 < c.z < 0.6: return "delete"  # "RS" da grade
        if c.y > 2.19 and 0.33 < c.x < 0.49 and 0.70 < c.z < 0.76: return "delete"  # "RS5" traseiro
    if obj.startswith("Rims") and mats == {"BrakePad"}: return "Black metal"  # calota
    return None

def picape_island(obj, c, s, mats, n):
    ax = abs(c.x)
    if obj == "body53" and abs(c.x) < 0.01 and 1.13 < c.z < 1.2 and max(s) < 0.11: return "delete"  # emblema da tampa
    if obj == "body56" and ax > 0.885 and s.x < 0.01 and max(s) < 0.06 and abs(c.z - 0.342) < 0.02: return "delete"  # emblema das rodas
    if obj in ("windows2",): return "Glass for SquareH"
    if obj.startswith("windows") and c.y < -2.3 and ax > 0.7:
        return "Glass Tail" if n > 300 else "Tail lights_Emission 1"
    if obj != "body52": return None
    if ax < 0.01 and c.y > 2.54 and s.x < 0.18 and s.y < 0.04: return "delete"  # emblema da grade
    if n == 750 and c.y > 2.5: return "Glossy Headlights"  # moldura da grade
    if c.y > 2.45 and ax < 0.5 and 0.74 < c.z < 0.97 and n <= 250: return "Black metal"  # tela da grade
    if c.y > 2.3 and 0.5 < ax < 0.8 and 0.75 < c.z < 1.0:
        if n >= 900: return "HeadLights_Grey"
        if n >= 190: return "Glossy Headlights"
        if n >= 150: return "Headlights_Emission"
        return "Turn_Emission"
    if c.y > 2.45 and 0.6 < ax < 0.8 and c.z < 0.6 and n < 150: return "Headlights_Emission"  # milha
    if c.y > 2.2 and c.z < 0.4 and s.y < 0.05: return "Black Matte"
    if c.y < -2.3:
        if c.z < 0.7: return "Black Matte"
    if 0.7 < ax < 0.8 and c.z < 0.45 and s.y > 1.0: return "Black Matte"  # estribo
    return None

CONFIGS = {
    "sedan": dict(
        front="-Y",
        delete_objects=[r"^Audi Logo", r"^Car Body\.002$", r"^Front Grid Remake\.003$"],
        island=sedan_island,
        island_objects=lambda o: o.startswith("Front Grid Remake") or o.startswith("Rims"),
        mat={
            "Shiny Black Metal": "Black metal", "Car Paint": "Car Paint", "Tire": "Tire",
            "Glossy metal": "Glossy Headlights", "Glass": "Glass for SquareH", "Iron Steel": "HeadLights_Grey",
            "Red glass": "Glass Tail", "Red glass.001": "Glass Tail", "BrakePad": "Red metal", "Black Glass": "Black Glass",
            "Platic": "Black Matte", "Matte Black": "Black Matte", "Red emission": "Tail lights_Emission 1",
            "Grey metal": "HeadLights_Grey", "Yellow Emission": "Turn_Emission", "Brake Disk": "Brake Disk",
            "Matte Grey": "Matte Grey", "Carbon Fibre": "Carbon Fibre", "Emission white": "Headlights_Emission",
            "Mirror": "Glossy Mirror", "Reflective": "Glass Tail", "Reflective.001": "Turn_Emission",
            "Reflective 2": "Glass Tail", "Blue Emission": "Headlights_Emission", "Material": "Black metal",
            "Yellow Glass": "Glass for SquareH", "NumberPlate": "Plate", "SideEmblem": "Black metal",
        },
        ratio={"Car Paint": 0.6, "Black metal": 0.1, "Tire": 0.08, "Glossy Headlights": 0.1, "Black Glass": 1, "Plate": 1},
        default_ratio=0.3,
    ),
    "picape": dict(
        front="+Y",
        delete_objects=[r"^seat_interior_body", r"^door_dashboard_console", r"^polySurface3403$"],
        island=picape_island,
        island_objects=lambda o: o in ("body52", "body53", "body56") or o.startswith("windows"),
        mat={"body1": "Car Paint", "windows1": "Black Glass", "tyre": "Tire", "engine_undercarrage": "Black Matte",
             "seat_interior_body": "Black Matte", "door_dashboard_console": "Black Matte", "Default_Material": "Black metal"},
        obj_mat=[(r"^body(4[1-9]|50|57|58)$", "Rims .001"), (r"^body56$", "Rims .001")],
        ratio={"Car Paint": 1, "Black Glass": 1, "Tire": 1, "Rims .001": 1},
        default_ratio=0.5,
    ),
}
cfg = CONFIGS[cfg_name]

# ---------------------------------------------------------------- pipeline
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)
for o in list(bpy.data.objects):
    if o.type != "MESH" or any(re.search(p, o.name) for p in cfg["delete_objects"]):
        bpy.data.objects.remove(o, do_unlink=True)

# renomeia os materiais originais para os canônicos não colidirem (senão viram "Car Paint.001")
for m in list(bpy.data.materials): m.name = "src::" + m.name
# peças instanciadas (mesma malha em 2 objetos) viram cópias, para não processar duas vezes
for o in bpy.data.objects:
    if o.data.users > 1: o.data = o.data.copy()
canon = {}  # nome canônico -> material

def canon_mat(name):
    if name not in canon:
        canon[name] = bpy.data.materials.new(name)
    return canon[name]

stats = {"deleted_islands": 0}
for o in list(bpy.data.objects):
    me = o.data
    me.transform(o.matrix_world)
    o.matrix_world = mathutils.Matrix.Identity(4)
    orig = [m.name.removeprefix("src::") if m else "-" for m in me.materials]
    forced = next((m for p, m in cfg.get("obj_mat", []) if re.search(p, o.name)), None)
    names = sorted(set(cfg["mat"].get(n, "Black metal") for n in orig) | ({forced} if forced else set()) |
                   {"Car Paint", "Black metal", "Black Matte", "Glass for SquareH", "Glass Tail", "Glossy Headlights",
                    "HeadLights_Grey", "Headlights_Emission", "Turn_Emission", "Tail lights_Emission 1", "Rims .001"})
    idx = {}
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    face_canon = [forced or cfg["mat"].get(orig[f.material_index] if orig else "-", "Black metal") for f in bm.faces]
    kill = []
    if cfg["island_objects"](o.name):
        bm.verts.ensure_lookup_table()
        parent = list(range(len(bm.verts)))
        def find(a):
            while parent[a] != a:
                parent[a] = parent[parent[a]]; a = parent[a]
            return a
        for e in bm.edges:
            a, b = find(e.verts[0].index), find(e.verts[1].index)
            if a != b: parent[a] = b
        box = {}
        for v in bm.verts:
            r = find(v.index); d = box.get(r)
            if d is None: box[r] = [v.co.copy(), v.co.copy(), 1]
            else:
                d[0] = mathutils.Vector(map(min, d[0], v.co)); d[1] = mathutils.Vector(map(max, d[1], v.co)); d[2] += 1
        fmats = {}
        for f in bm.faces: fmats.setdefault(find(f.verts[0].index), set()).add(orig[f.material_index] if orig else "-")
        decision = {}
        for r, (mn, mx, n) in box.items():
            if r not in fmats: continue
            decision[r] = cfg["island"](o.name, (mn + mx) / 2, mx - mn, fmats[r], n)
            if decision[r] == "delete": stats["deleted_islands"] += 1
        for f in bm.faces:
            d = decision.get(find(f.verts[0].index))
            if d == "delete": kill.append(f)
            elif d: face_canon[f.index] = d
    me.materials.clear()
    for n in names:
        idx[n] = len(me.materials); me.materials.append(canon_mat(n))
    for f in bm.faces: f.material_index = idx[face_canon[f.index]]
    bmesh.ops.delete(bm, geom=kill, context="FACES")
    bm.to_mesh(me); bm.free()
print("DELETED ISLANDS", stats["deleted_islands"])

# junta, gira (frente para +X), chão em 0
bpy.ops.object.select_all(action="SELECT")
bpy.context.view_layer.objects.active = bpy.data.objects[0]
bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
o.rotation_euler = (0, 0, math.pi / 2 if cfg["front"] == "-Y" else -math.pi / 2)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
zmin = min(v.co.z for v in o.data.vertices)
xs = [v.co.x for v in o.data.vertices]
o.location = (-(min(xs) + max(xs)) / 2, 0, -zmin)
bpy.ops.object.transform_apply(location=True)
for p in o.data.polygons: p.use_smooth = True

bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.separate(type="MATERIAL"); bpy.ops.object.mode_set(mode="OBJECT")
tot = 0
for ob in list(bpy.data.objects):
    if not ob.data.polygons:
        bpy.data.objects.remove(ob, do_unlink=True); continue
    m = ob.data.materials[ob.data.polygons[0].material_index].name
    ob.name = m
    r = cfg["ratio"].get(m, cfg["default_ratio"])
    if r < 1:
        mod = ob.modifiers.new("dec", "DECIMATE"); mod.ratio = r; mod.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier="dec")
    n = sum(len(p.vertices) - 2 for p in ob.data.polygons); tot += n
    print(f"  {m:28s} {n}")
print("TOTAL", tot)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=7, export_draco_position_quantization=14, export_draco_normal_quantization=10,
    export_materials="EXPORT", export_yup=True, export_apply=True)
print("EXPORTED", out)
