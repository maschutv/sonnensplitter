"""Prüfbilder: rendert Modelle in gewählten Posen nebeneinander.

Aufruf: blender -b -P vorschau.py -- <ausgabe.png> <spalten> <name[:clip[:t]]> ...   (Zusatz @dreh für Blickwinkel, z. B. bram:run:0.2@-30)
Umgebungsvariable TRANSPARENT=1: ohne Boden, für Vorlagen der gemalten Heldenbilder.
"""
import math
import os
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from katalog import MODELLE  # noqa: E402
from skelett import pose_matrices  # noqa: E402


def posed(m, clip, t):
    v, _, c, w, f = m.arrays()
    if clip and m.clips:
        mats = pose_matrices(m.bones, m.clips[clip][2](t))
        h = np.hstack([v, np.ones((len(v), 1))])
        i = w[:, :2].astype(int)
        v = sum(np.einsum('nij,nj->ni', mats[i[:, k]], h)[:, :3] * w[:, 2 + k:3 + k] for k in (0, 1))
    return v, c, f


def material():
    mat = bpy.data.materials.new('Farbe')
    mat.use_nodes = True
    nt = mat.node_tree; nt.nodes.clear()
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    diff = nt.nodes.new('ShaderNodeBsdfPrincipled'); diff.inputs['Roughness'].default_value = 0.75
    emit = nt.nodes.new('ShaderNodeEmission'); emit.inputs['Strength'].default_value = 1.6
    mix = nt.nodes.new('ShaderNodeMixShader'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(vc.outputs['Color'], diff.inputs['Base Color']); nt.links.new(vc.outputs['Color'], emit.inputs['Color'])
    nt.links.new(vc.outputs['Alpha'], mix.inputs[0]); nt.links.new(emit.outputs[0], mix.inputs[1]); nt.links.new(diff.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    return mat


def main():
    out, cols, *specs = sys.argv[sys.argv.index('--') + 1:]
    cols = int(cols)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    mat = material()
    items = []
    for s in specs:
        s, _, turn = s.partition('@')
        name, clip, t = (s.split(':') + ['', ''])[:3]
        v, c, f = posed(MODELLE[name](), clip, float(t or 0))
        items.append((v, c, f, float(turn or -28)))
    cell = max(max(np.ptp(v[:, 0]), np.ptp(v[:, 1]), v[:, 2].max()) for v, *_ in items) * 1.12
    rows = math.ceil(len(items) / cols)
    frei = os.environ.get('TRANSPARENT') == '1'
    el = math.radians(20 if frei else 32)
    for k, (v, c, f, turn) in enumerate(items):
        me = bpy.data.meshes.new('m'); me.from_pydata(v.tolist(), [], f.tolist())
        att = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); att.data.foreach_set('color', c.astype(np.float32).reshape(-1))
        me.materials.append(mat)
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        ob = bpy.data.objects.new('o', me); sc.collection.objects.link(ob)
        ob.rotation_euler = (0, 0, math.radians(turn))
        row = k // cols
        ob.location = ((k % cols) * cell, row * -cell * 1.0 / math.sin(el) if rows > 1 else 0, 0)
    if not frei:
        bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
        g = bpy.data.materials.new('Boden'); g.use_nodes = True
        g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.05, 0.09, 0.08, 1)
        bpy.context.object.data.materials.append(g)
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 3.6; sun.data.angle = 0.1
    sun.rotation_euler = (math.radians(48), 0, math.radians(-32)); sc.collection.objects.link(sun)
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.35, 0.42, 0.62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.7
    sc.world = w
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam
    W, H = cols * cell, rows * cell
    cam.data.ortho_scale = max(W, H)
    mid = np.array([(cols - 1) * cell / 2, -(rows - 1) * cell / math.sin(el) / 2, cell * 0.40])
    cam.location = mid + np.array([0, -60 * math.cos(el), 60 * math.sin(el)]); cam.rotation_euler = (math.pi / 2 - el, 0, 0)
    cam.data.clip_end = 400
    sc.render.engine = 'BLENDER_EEVEE'
    sc.view_settings.view_transform = 'Standard'
    px = int(os.environ.get('PX', '1500'))
    sc.render.resolution_x = px; sc.render.resolution_y = max(8, int(px * H / W)); sc.render.film_transparent = frei
    sc.render.filepath = str(Path(out).resolve())
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
