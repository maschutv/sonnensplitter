"""Schreibt ein Modell als kompakte Datei fürs Spiel.

Aufbau: 4 Byte Kopflänge, Kopf (JSON), dann Puffer hintereinander:
Punkte f32x3, Normalen i8x4, Farbe u8x4 (Wurzel der linearen Werte, Alpha = 1 - Leuchten), Knochen u8x2 + Gewicht u8x2,
Dreiecke u16, Bewegungen f32 (Bild x Knochen x 12, zeilenweise 3x4).
Achsen werden auf Three.js umgerechnet: y oben, Figuren blicken nach +z.
"""
import json
import struct

import numpy as np

from skelett import sample, FPS

AXES = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1]], float)  # Blender -> Three.js


def write(model, path, upper=()):
    v, n, c, w, f = model.arrays()
    assert len(v) < 65536, f'{model.name}: zu viele Punkte ({len(v)})'
    v3, n3 = v @ AXES[:3, :3].T, n @ AXES[:3, :3].T
    frames, clips = [], {}
    start = 0
    for name, clip in model.clips.items():
        m = sample(model.bones, clip)
        m = AXES @ m @ AXES.T
        frames.append(m[:, :, :3, :].reshape(len(m), -1))
        clips[name] = {'start': start, 'frames': len(m), 'loop': clip[1], 'fps': FPS}
        start += len(m)
    n8 = np.zeros((len(v), 4), np.int8); n8[:, :3] = np.round(n3 * 127)
    c8 = np.round(np.sqrt(np.clip(c, 0, 1)) * 255).astype(np.uint8)
    c8[:, 3] = np.round(c[:, 3] * 255)
    b8 = np.zeros((len(v), 4), np.uint8); b8[:, :2] = w[:, :2]; b8[:, 2:] = np.round(w[:, 2:] * 255)
    buffers = [v3.astype('<f4').tobytes(), n8.tobytes(), c8.tobytes(), b8.tobytes(), f.astype('<u2').tobytes()]
    if len(buffers[-1]) % 4:
        buffers[-1] += b'\0\0'
    if frames:
        buffers.append(np.vstack(frames).astype('<f4').tobytes())
    head = json.dumps({
        'name': model.name, 'verts': len(v), 'tris': len(f), 'frames': start, 'clips': clips,
        'bones': [b[0] for b in model.bones], 'upper': [model.index[b] for b in upper if b in model.index],
        'height': round(float(v[:, 2].max()), 3),
    }).encode()
    head += b' ' * (-(len(head) + 4) % 4)
    with open(path, 'wb') as fh:
        fh.write(struct.pack('<I', len(head)) + head + b''.join(buffers))
    return len(f)
