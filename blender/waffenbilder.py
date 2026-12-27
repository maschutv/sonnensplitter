"""Rendert alle zwölf Waffen einzeln vor durchsichtigem Grund; tools/waffenblatt.py setzt daraus das Symbolblatt zusammen.

Aufruf: blender -b -P waffenbilder.py -- <ordner>
"""
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from formen import Modell  # noqa: E402
from helden import knochen  # noqa: E402
from vorschau import material  # noqa: E402
from waffen import WAFFEN  # noqa: E402

ordner = Path(sys.argv[sys.argv.index('--') + 1])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
mat = material()
for name, kraft, dreh in (('haupt', 4.0, (48, 0, 60)), ('kante', 2.2, (70, 0, 230))):
    s = bpy.data.objects.new(name, bpy.data.lights.new(name, 'SUN')); s.data.energy = kraft; s.rotation_euler = [math.radians(a) for a in dreh]; sc.collection.objects.link(s)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.45, 0.5, 0.75, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.8; sc.world = w
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam
r = sc.render
r.engine = 'BLENDER_EEVEE'
r.film_transparent = True; r.resolution_x = r.resolution_y = 512; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'Standard'

# Blick von links vorn, die Waffe liegt schräg im Bild. Tikks Waffen zeigen nach unten statt nach vorn.
for held, waffen in WAFFEN.items():
    for nr, (baue, _) in enumerate(waffen):
        m = Modell('waffe', knochen()); baue(m); v, _, c, _, f = m.arrays(); v = np.array(v)
        kippe = Matrix.Rotation(math.radians(90 if held == 'tikk' else 0), 3, 'X') if held == 'tikk' else Matrix.Identity(3)
        blick = Matrix.Rotation(math.radians(38), 3, 'Y') @ Matrix.Rotation(math.radians(-62), 3, 'Z') @ kippe
        v = v @ np.array(blick).T; lo, hi = v.min(0), v.max(0); v -= (lo + hi) / 2
        me = bpy.data.meshes.new('m'); me.from_pydata(v.tolist(), [], f.tolist()); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.asarray(c, np.float32).reshape(-1)); me.materials.append(mat)
        ob = bpy.data.objects.new('o', me); sc.collection.objects.link(ob)
        cam.location = Vector((0, -20, 0)); cam.rotation_euler = (math.radians(90), 0, 0); cam.data.ortho_scale = max(hi[0] - lo[0], hi[2] - lo[2]) * 1.16
        r.filepath = str(ordner / f'{held}{nr}.png'); bpy.ops.render.render(write_still=True); bpy.data.objects.remove(ob)
