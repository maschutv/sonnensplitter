"""Figuren und Dinge der Ereignisse: Sonnenkeim, Nachtpfahl, Schatzdieb, Sternschnuppe."""
import math

from formen import Modell
from gegner import gang, leuchtaugen
from skelett import keys, sin


def sonnenkeim():
    """Knospe aus Sonnenlicht auf einem Wurzelbett; muss beschützt werden."""
    m = Modell('sonnenkeim')
    for i in range(7):
        a = i * 2 * math.pi / 7 + 0.2; m.tube([(0.1 * math.cos(a), 0.1 * math.sin(a), 0.2), (0.45 * math.cos(a), 0.45 * math.sin(a), 0.13), (0.8 * math.cos(a + 0.25), 0.8 * math.sin(a + 0.25), 0.0)], [0.09, 0.07, 0.02], '#6b4a2c', seg=6, top='#a87a48')
    m.tube([(0, 0, 0.1), (0.05, 0, 0.45), (0, 0, 0.8)], [0.12, 0.085, 0.09], '#4f8a3a', seg=8, top='#a8d85a')
    for i in range(5):
        a = i * 2 * math.pi / 5; w = math.degrees(a)
        m.sheet([(-0.12, 0), (-0.2, 0.26), (0, 0.52), (0.2, 0.26), (0.12, 0)], (0.09 * math.cos(a), 0.09 * math.sin(a), 0.74), '#ffb52e', thick=0.03, bend=-0.35, turn=(-26, 0, w + 90), glow=0.55, top='#fff0a8')
        m.sheet([(-0.03, 0), (-0.13, 0.22), (0, 0.46), (0.13, 0.22), (0.03, 0)], (0.07 * math.cos(a + 0.6), 0.07 * math.sin(a + 0.6), 0.42), '#5a9a3e', thick=0.02, turn=(-62, 0, w + 124), top='#b8e06a')
    m.ball((0, 0, 1.0), (0.17, 0.17, 0.22), '#ffe27a', seg=12, rings=8, glow=1)
    return m


def nachtpfahl():
    """Pfahl aus dunklem Glas mit drei Fratzen; ruft Gegner, bis er zerbricht."""
    b = [('root', None, (0, 0, 0)), ('pfahl', 'root', (0, 0, 0)), ('kopf', 'pfahl', (0, 0, 1.7)), ('ring', 'pfahl', (0, 0, 2.5))]

    def move(t):
        return {'pfahl': (0, 1.5 * sin(t), 0), 'kopf': {'r': (0, 0, 7 * sin(t, 0.3))}, 'ring': {'r': (0, 0, 90 * t), 'p': (0, 0, 0.07 * sin(t))}}

    def attack(t):
        k = keys(t, (0, 0.0), (0.5, 1.0), (0.7, 1.0), (1, 0.0))
        return {'pfahl': {'r': (0, 5 * sin(5 * t) * k, 0)}, 'kopf': {'s': 1 + 0.16 * k}, 'ring': {'r': (0, 0, 90 * t), 's': 1 + 0.45 * k}}

    m = Modell('nachtpfahl', b, {'move': (2.4, True, move), 'attack': (1.0, False, attack)})
    d, h, g = '#251a48', '#6a4fb8', '#d25aff'
    for i in range(7):
        a = i * 0.9; m.crystal((0.42 * math.cos(a), 0.42 * math.sin(a), 0), 0.17, 0.5 + 0.18 * (i % 3), d, seg=5, turn=(20 * math.sin(a), -20 * math.cos(a) * -1, 0), bone='pfahl', top=h)
    m.lathe([(0.26, 1.75), (0.34, 1.62), (0.29, 1.2), (0.36, 1.08), (0.3, 0.62), (0.4, 0.5), (0.42, 0)], (0, 0, 0), d, seg=8, bone='pfahl', flat=True, top=h)
    m.lathe([(0, 2.42), (0.2, 2.3), (0.36, 2.06), (0.33, 1.78), (0.24, 1.7)], (0, 0, 0), d, seg=8, bone='kopf', flat=True, top=h)
    for z, k in ((2.02, 'kopf'), (1.38, 'pfahl'), (0.84, 'pfahl')):
        for w in (0, 120, 240):
            a = math.radians(w - 90); r = 0.315 if z < 2 else 0.335
            for s in (-0.3, 0.3):
                m.ball((r * math.cos(a + s), r * math.sin(a + s), z), (0.07, 0.07, 0.05), g, seg=7, rings=5, bone=k, glow=1)
            m.slab((r * math.cos(a), r * math.sin(a), z - 0.15), (0.2, 0.04, 0.045), g, turn=(0, 0, w), bone=k, glow=1)
    for i in range(6):
        a = i * math.pi / 3; m.crystal((0.46 * math.cos(a), 0.46 * math.sin(a), 2.44), 0.06, 0.28, g, seg=4, turn=(-20 * math.sin(a), 20 * math.cos(a), 0), bone='ring', glow=0.9)
    for s in (-1, 1):
        m.tube([(s * 0.25, 0, 2.1), (s * 0.5, 0, 2.24), (s * 0.55, 0, 2.52)], [0.08, 0.06, 0.012], h, seg=6, bone='kopf')
    return m


def dieb():
    """Schatzdieb: langohriger Wicht mit einem Sack voller Sonnenstaub."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.42)), ('kopf', 'koerper', (0, -0.08, 0.72)), ('sack', 'koerper', (0, 0.2, 0.62)), ('armR', 'koerper', (-0.18, 0, 0.62)), ('armL', 'koerper', (0.18, 0, 0.62)), ('beinR', 'root', (-0.1, 0, 0.36)), ('beinL', 'root', (0.1, 0, 0.36))]

    def move(t):
        s = sin(t)
        return {'koerper': {'r': (24, 0, 8 * s), 'p': (0, 0, 0.09 * abs(sin(t, 0.25)))}, 'kopf': (-16, 0, -8 * s), 'sack': {'r': (12 * sin(2 * t), 10 * s, 0), 's': (1 + 0.05 * sin(2 * t), 1, 1 - 0.07 * sin(2 * t))}, 'armR': (60 + 10 * s, 0, 30), 'armL': (-50 - 50 * s, 0, 0), **gang([('beinR', 0), ('beinL', 0.5)], 62, 0.12)(t)}

    m = Modell('dieb', b, {'move': (0.36, True, move), 'attack': (0.36, True, move)})
    d, h, g = '#3f7a54', '#93cf86', '#ffd23a'
    m.lathe([(0.1, 0.74), (0.17, 0.64), (0.2, 0.46), (0.15, 0.34), (0, 0.32)], (0, 0, 0), '#6a3f7a', seg=12, bone='koerper', top='#a86ab8')
    m.lathe([(0.195, 0.5), (0.21, 0.47), (0.195, 0.43)], (0, 0, 0), '#d8a24a', seg=12, bone='koerper')
    m.ball((0, -0.12, 0.86), (0.19, 0.17, 0.165), d, seg=12, rings=8, bone='kopf', top=h); m.tube([(0, -0.27, 0.86), (0, -0.38, 0.82)], [0.04, 0.03], h, seg=7, bone='kopf')
    leuchtaugen(m, 'kopf', -0.265, 0.91, 0.075, 0.042, '#fff6b0', 24); m.slab((0, -0.25, 0.98), (0.34, 0.12, 0.06), '#6a3f7a', turn=(18, 0, 0), bone='kopf')
    m.lathe([(0, 1.26), (0.07, 1.14), (0.17, 0.99), (0.21, 0.95)], (0, -0.08, 0), '#6a3f7a', seg=11, bone='kopf', top='#a86ab8'); m.ball((0, -0.08, 1.27), 0.045, g, seg=7, rings=5, bone='kopf', glow=0.9)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.crystal((s * 0.15, -0.1, 0.87), 0.075, 0.4, d, seg=4, turn=(0, s * 72, 0), tip=0.7, bone='kopf', top=h)
        m.tube([(s * 0.17, 0, 0.62), (s * 0.27, -0.02, 0.46), (s * 0.27, -0.08, 0.34)], [0.05, 0.042, 0.05], d, seg=7, bone='arm' + side, top=h)
        m.tube([(s * 0.1, 0, 0.38), (s * 0.11, 0, 0.12)], [0.065, 0.05], '#4a3048', seg=7, bone='bein' + side); m.ball((s * 0.11, -0.07, 0.05), (0.07, 0.14, 0.05), '#8a5a34', seg=8, rings=5, bone='bein' + side)
    m.ball((0, 0.36, 0.72), (0.29, 0.27, 0.3), '#a87848', seg=13, rings=9, bone='sack', top='#e0b478'); m.tube([(0, 0.24, 0.94), (0, 0.16, 1.02)], [0.1, 0.13], '#c89a5e', seg=9, bone='sack')
    for i in range(5):
        a = i * 1.25; m.crystal((0.09 * math.cos(a), 0.17 + 0.07 * math.sin(a), 1.0), 0.05, 0.17, g, seg=4, turn=(14 * math.sin(a), 14 * math.cos(a), 0), bone='sack', glow=0.95)
    m.ball((0.12, 0.6, 0.76), (0.07, 0.03, 0.07), g, seg=7, rings=5, bone='sack', glow=0.8)
    return m


def stern():
    """Sternschnuppe: fünf Zacken mit Grat, steht aufrecht. Weiß, damit das Spiel sie in der Farbe ihrer Kraft einfärbt."""
    m = Modell('stern')
    rand = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5; r = 0.52 if i % 2 == 0 else 0.24; rand.append((r * math.cos(a), 0, r * math.sin(a)))
    pts = [(0, -0.17, 0), (0, 0.17, 0)] + rand
    tris = [(0, 2 + i, 2 + (i + 1) % 10) for i in range(10)] + [(1, 2 + (i + 1) % 10, 2 + i) for i in range(10)]
    # Außenrichtung: vorn (y < 0) und hinten (y > 0) getrennt prüfen
    def aussen(t):
        p, q, s = (pts[k] for k in t); u = [q[k] - p[k] for k in range(3)]; v = [s[k] - p[k] for k in range(3)]
        return (u[2] * v[0] - u[0] * v[2]) * (-1 if t[0] == 0 else 1) > 0
    m.add(pts, [t if aussen(t) else (t[0], t[2], t[1]) for t in tris], '#d8d0c0', glow=0.45, flat=True, top='#ffffff', shade=0.3)
    return m


ALLE = [sonnenkeim, nachtpfahl, dieb, stern]
