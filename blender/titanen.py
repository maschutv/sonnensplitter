"""Die drei Titanen der Titanenjagd samt Jagdstein und Erzader. Clips wie bei den Nachtfürsten."""
import math

from formen import Modell
from gegner import leuchtaugen
from skelett import ease, keys, sin


def cluster(m, x, y, z, n, r, h, farbe, bone, neigung=26, start=0.0, glow=0.85):
    """Kristallgruppe: ein großer in der Mitte, die anderen lehnen nach außen."""
    m.crystal((x, y, z), r, h, farbe, seg=6, bone=bone, glow=glow, top='#ffffff')
    for i in range(n):
        a = start + 2 * math.pi * i / n; k = 0.55 + 0.25 * ((i * 7) % 3) / 2
        m.crystal((x + r * 0.9 * math.cos(a), y + r * 0.9 * math.sin(a), z - 0.05), r * 0.62, h * k, farbe, seg=5, turn=(-neigung * math.sin(a), neigung * math.cos(a), 0), bone=bone, glow=glow, top='#e8ffff')


def karrak():
    """Ein Berg, der aufgestanden ist: Felsblöcke, die nur Kristalladern zusammenhalten."""
    b = [('root', None, (0, 0, 0)), ('huefte', 'root', (0, 0, 1.25)), ('brust', 'huefte', (0, 0, 1.65)), ('kopf', 'brust', (0, -0.62, 2.75)), ('kiefer', 'kopf', (0, -0.75, 2.6)),
         ('oarmR', 'brust', (-1.15, 0, 2.7)), ('uarmR', 'oarmR', (-1.55, 0, 1.75)), ('oarmL', 'brust', (1.15, 0, 2.7)), ('uarmL', 'oarmL', (1.55, 0, 1.75)),
         ('obeinR', 'huefte', (-0.55, 0, 1.2)), ('ubeinR', 'obeinR', (-0.6, 0, 0.62)), ('obeinL', 'huefte', (0.55, 0, 1.2)), ('ubeinL', 'obeinL', (0.6, 0, 0.62))]

    def idle(t):
        s = sin(t)
        return {'huefte': {'p': (0, 0, -0.04 + 0.03 * s)}, 'brust': {'r': (9 + 2 * s, 0, 0), 's': 1 + 0.012 * s}, 'kopf': (-4, 0, 7 * sin(t, 0.3)), 'oarmR': (-12 + 3 * s, 8, 0), 'uarmR': (-22, 0, 0), 'oarmL': (-12 - 3 * s, -8, 0), 'uarmL': (-22, 0, 0)}

    def move(t):
        s, c = sin(t), math.cos(2 * math.pi * t)
        return {'huefte': {'r': (0, 6 * s, 9 * c), 'p': (0, 0, -0.06 + 0.14 * abs(s))}, 'brust': (13, 5 * s, -18 * c), 'kopf': (-8, 0, 9 * c), 'oarmR': (-14 - 34 * c, 8, 0), 'uarmR': (-26, 0, 0), 'oarmL': (-14 + 34 * c, -8, 0), 'uarmL': (-26, 0, 0),
                'obeinR': (-6 + 30 * c, 0, 0), 'ubeinR': (10 + 32 * max(0, -s), 0, 0), 'obeinL': (-6 - 30 * c, 0, 0), 'ubeinL': (10 + 32 * max(0, s), 0, 0)}

    def slam(t):
        a = keys(t, (0, 0.0), (0.46, 1.0), (0.57, 1.0), (0.67, -1.0), (0.86, -1.0), (1, 0.0)); u, d = max(0, a), max(0, -a)
        p = idle(0); p.update({'huefte': {'p': (0, -0.25 * d, 0.14 * u - 0.42 * d)}, 'brust': (9 - 32 * u + 38 * d, 0, 0), 'kopf': (-4 - 22 * d, 0, 0), 'kiefer': (24 * (u + d), 0, 0), 'oarmR': (-166 * u - 58 * d, 14 * u, 0), 'uarmR': (-22, 0, 0), 'oarmL': (-166 * u - 58 * d, -14 * u, 0), 'uarmL': (-22, 0, 0),
                                   'obeinR': (-34 * d, 0, 0), 'ubeinR': (52 * d, 0, 0), 'obeinL': (-30 * d, 0, 0), 'ubeinL': (50 * d, 0, 0)})
        return p

    def cast(t):
        k = keys(t, (0, 0.0), (0.3, 1.0), (0.82, 1.0), (1, 0.0)); z = k * sin(9 * t)
        p = idle(0); p.update({'brust': {'r': (9 - 26 * k, 0, 2 * z), 's': 1 + 0.05 * k}, 'kopf': (-4 - 20 * k, 0, 0), 'kiefer': (30 * k, 0, 0), 'oarmR': (-12 - 40 * k, 8 + 74 * k, 0), 'uarmR': (-22 - 50 * k, 0, 4 * z), 'oarmL': (-12 - 40 * k, -8 - 74 * k, 0), 'uarmL': (-22 - 50 * k, 0, 4 * z)})
        return p

    def death(t):  # zerfällt in seine Blöcke
        k = ease(min(1, t * 1.25))
        return {'huefte': {'p': (0, 0, -0.75 * k)}, 'brust': {'r': (36 * k, 10 * k, 0), 'p': (0, -0.3 * k, -0.35 * k)}, 'kopf': {'r': (50 * k, 0, 30 * k), 'p': (0.3 * k, -0.7 * k, -0.9 * k)}, 'oarmR': {'r': (-50 * k, 40 * k, 0), 'p': (-0.6 * k, -0.2 * k, -0.7 * k)}, 'oarmL': {'r': (-30 * k, -50 * k, 0), 'p': (0.6 * k, 0.1 * k, -0.7 * k)}, 'obeinR': (-50 * k, 0, 0), 'ubeinR': (84 * k, 0, 0), 'obeinL': (-56 * k, 0, 0), 'ubeinL': (90 * k, 0, 0)}

    m = Modell('karrak', b, {'idle': (2.6, True, idle), 'move': (1.6, True, move), 'slam': (1.5, False, slam), 'cast': (1.8, False, cast), 'roar': (1.8, False, cast), 'death': (1.8, False, death)})
    fels, hell, dunkel, eis = '#4c4a63', '#8d8aa8', '#2c2a3e', '#5ff0ff'
    m.rock((0, 0.02, 2.25), (1.18, 0.95, 0.98), fels, seed=3, seg=9, rings=7, bone='brust', top=hell)
    m.rock((0, 0.05, 1.35), (0.72, 0.6, 0.48), dunkel, seed=8, seg=8, rings=5, bone='huefte', top=fels)
    for s in (-1, 1):
        m.rock((s * 0.52, -0.66, 2.42), (0.46, 0.3, 0.42), hell, seed=5 + s, bone='brust', top='#b4b0cc')                      # Brustplatten
        m.tube([(s * 0.08, -0.95, 2.7), (s * 0.2, -0.94, 2.35), (s * 0.06, -0.86, 2.02), (s * 0.24, -0.74, 1.76)], [0.045, 0.07, 0.055, 0.02], eis, seg=5, bone='brust', glow=1)
    m.ball((0, -0.9, 2.22), (0.17, 0.12, 0.22), eis, seg=8, rings=6, bone='brust', glow=1)
    m.rock((0, -0.66, 2.98), (0.4, 0.42, 0.34), hell, seed=12, seg=8, rings=6, bone='kopf', top='#b4b0cc')                       # Kopf sitzt tief zwischen den Schultern
    m.slab((0, -1.0, 3.12), (0.62, 0.24, 0.13), dunkel, turn=(16, 0, 0), bone='kopf'); m.rock((0, -0.86, 2.66), (0.3, 0.3, 0.16), fels, seed=9, bone='kiefer')
    leuchtaugen(m, 'kopf', -1.04, 3.0, 0.17, 0.085, eis, 18)
    cluster(m, 0.0, 0.42, 3.0, 6, 0.24, 1.25, eis, 'brust', 34)                                                                  # Gipfel auf dem Rücken
    for s, side in ((-1, 'R'), (1, 'L')):
        o, u = 'oarm' + side, 'uarm' + side
        m.rock((s * 1.18, 0.02, 2.85), (0.56, 0.54, 0.46), fels, seed=20 + s, seg=8, rings=6, bone=o, top=hell); cluster(m, s * 1.24, 0.08, 3.12, 4, 0.13, 0.62, eis, o, 30, s)
        m.tube([(s * 1.24, 0, 2.6), (s * 1.5, 0, 1.95)], [0.2, 0.17], eis, seg=7, bone=o, glow=0.8); m.rock((s * 1.38, 0, 2.25), (0.31, 0.31, 0.3), dunkel, seed=24 + s, bone=o, top=fels)
        m.rock((s * 1.62, -0.06, 1.35), (0.5, 0.52, 0.6), fels, seed=30 + s, seg=9, rings=6, bone=u, top=hell); m.rock((s * 1.64, -0.14, 0.72), (0.46, 0.5, 0.38), dunkel, seed=34 + s, seg=8, rings=5, bone=u, top=fels)   # Fäuste
        for k in range(3):
            m.crystal((s * 1.95, -0.2 + 0.24 * k, 1.35 - 0.12 * k), 0.09, 0.42, eis, seg=5, turn=(0, s * 66, 0), bone=u, glow=0.9)
        ob, ub = 'obein' + side, 'ubein' + side
        m.rock((s * 0.58, 0, 0.98), (0.4, 0.42, 0.4), fels, seed=40 + s, bone=ob, top=hell); m.tube([(s * 0.6, 0, 0.8), (s * 0.6, 0, 0.5)], 0.2, eis, seg=7, bone=ub, glow=0.7)
        m.rock((s * 0.62, -0.08, 0.3), (0.46, 0.56, 0.32), dunkel, seed=44 + s, seg=9, rings=5, bone=ub, top=fels)
    return m


def ysmir():
    """Nachtschlange mit Sternbildern auf den Schuppen; kommt und geht durch den Boden."""
    weg = [(0, -0.95, 2.62), (0, -0.55, 2.5), (0, -0.1, 2.15), (0, 0.2, 1.55), (0, 0.35, 0.95), (0, 0.85, 0.52), (0, 1.55, 0.46), (0, 2.3, 0.44), (0, 3.05, 0.4), (0, 3.8, 0.33), (0, 4.5, 0.22), (0, 5.15, 0.1)]
    namen = ['kopf', 'h1', 'h2', 'h3', 'h4', 's1', 's2', 's3', 's4', 's5', 's6', 's7']
    # Der Hals hängt am Boden, der Schwanz an ihm: h4 ist die Wurzel von beidem
    b = [('root', None, (0, 0, 0)), ('h4', 'root', weg[4]), ('h3', 'h4', weg[3]), ('h2', 'h3', weg[2]), ('h1', 'h2', weg[1]), ('kopf', 'h1', (0, -0.6, 2.55)), ('kiefer', 'kopf', (0, -0.75, 2.45))]
    b += [(namen[i], 'h4' if i == 5 else namen[i - 1], weg[i]) for i in range(5, 12)]

    def kriechen(t, stark=1.0, hals=1.0):
        p = {namen[i]: (0, 0, 17 * stark * sin(t, -0.13 * i)) for i in range(5, 12)}
        p.update({'h4': (0, 0, -5 * stark * sin(t)), 'h3': (3 * sin(t, 0.2) * hals, 0, 5 * hals * sin(t, 0.3)), 'h2': (3 * sin(t, 0.1) * hals, 0, 6 * hals * sin(t, 0.2)), 'h1': (0, 0, 5 * hals * sin(t, 0.1)), 'kopf': (4 * sin(t, 0.4), 0, -8 * hals * sin(t, 0.25)), 'kiefer': (5 + 4 * sin(t), 0, 0)})
        return p

    def idle(t):
        return kriechen(t, 0.5)

    def slam(t):  # taucht ab und bricht wieder hervor
        tief = keys(t, (0, 0.0), (0.1, 0.25), (0.34, -3.4), (0.66, -3.4), (0.75, 0.9), (0.9, 0.0), (1, 0.0)); nick = keys(t, (0, 0.0), (0.12, -14.0), (0.34, 62.0), (0.6, -46.0), (0.76, -34.0), (1, 0.0)); m_ = keys(t, (0, 0.0), (0.6, 40.0), (0.8, 44.0), (1, 5.0))
        p = kriechen(t * 2, 0.8, 0.3); p.update({'root': {'p': (0, 0, tief)}, 'h4': (0.5 * nick, 0, 0), 'h2': (0.4 * nick, 0, 0), 'kiefer': (m_, 0, 0)})
        return p

    def cast(t):
        k = keys(t, (0, 0.0), (0.32, 1.0), (0.46, -1.0), (0.8, -0.8), (1, 0.0)); u, d = max(0, k), max(0, -k)
        p = kriechen(t * 2, 0.7, 0.4); p.update({'h3': (-16 * u + 20 * d, 0, 0), 'h2': (-20 * u + 20 * d, 0, 0), 'kopf': (18 * u - 34 * d, 0, 4 * d * sin(9 * t)), 'kiefer': (12 + 46 * d, 0, 0)})
        return p

    def death(t):
        k = ease(min(1, t * 1.3)); p = {n: (0, 0, 16 * k * (1 if i % 2 else -1)) for i, n in enumerate(namen[5:])}
        p.update({'h4': (30 * k, 14 * k, 0), 'h3': (46 * k, 0, 10 * k), 'h2': (6 * k, 0, 0), 'kopf': (-34 * k, 24 * k, 0), 'kiefer': (30 * k, 0, 0)})
        return p

    m = Modell('ysmir', b, {'idle': (2.2, True, idle), 'move': (1.3, True, kriechen), 'slam': (1.5, False, slam), 'cast': (1.8, False, cast), 'roar': (1.8, False, cast), 'death': (1.7, False, death)})
    nacht, violett, bauch, stern, licht = '#1f2350', '#4a4a9c', '#7f8fd8', '#8dff9a', '#d8ffe0'
    dick = [0.3, 0.36, 0.44, 0.5, 0.56, 0.58, 0.56, 0.5, 0.42, 0.32, 0.2, 0.05]
    m.tube(weg, dick, nacht, seg=16, bones=namen, top=violett)
    for i in range(1, 11):                                                                         # Bauchschilde, Rückenkamm und Sterne
        (x0, y0, z0), (x1, y1, z1), r = weg[i], weg[i + 1], dick[i]
        for f in (0.0, 0.5):
            y, z = y0 + (y1 - y0) * f, z0 + (z1 - z0) * f; dy, dz = y1 - y0, z1 - z0; l = math.hypot(dy, dz); ny, nz = dz / l, -dy / l                     # Normale nach vorn und unten
            if ny * -1 + nz * -1 < 0:
                ny, nz = -ny, -nz
            if i < 5:
                m.ball((0, y + ny * r * 0.62, z + nz * r * 0.62), (r * 0.74, r * 0.46, 0.17), bauch, seg=10, rings=6, bone=namen[i], turn=(math.degrees(math.atan2(dy, -dz)), 0, 0))
            w = math.degrees(math.atan2(-ny, -nz)); m.crystal((0, y - ny * r * 0.8, z - nz * r * 0.8), 0.13 * (r / 0.5), 0.75 * (r / 0.5), stern, seg=4, turn=(-w - 18, 0, 0), bone=namen[i], glow=0.75, top=licht)
            for s in (-1, 1):
                a = 0.5 + 0.9 * ((i * 5 + int(f * 2) * 3) % 4) / 3; q = (s * r * math.sin(a) * 0.98, y - ny * r * math.cos(a) * 0.98, z - nz * r * math.cos(a) * 0.98); m.ball(q, 0.05 + 0.025 * (i % 2), licht, seg=6, rings=4, bone=namen[i], glow=1)
    # Kopf: flacher Keil mit Halsschild
    m.ball((0, -1.05, 2.68), (0.42, 0.62, 0.27), nacht, box=0.85, seg=16, rings=10, bone='kopf', top=violett); m.ball((0, -1.52, 2.6), (0.27, 0.34, 0.17), violett, box=0.8, seg=12, rings=8, bone='kopf', top=bauch)
    m.ball((0, -1.2, 2.42), (0.32, 0.56, 0.1), bauch, box=0.8, seg=12, rings=6, bone='kiefer'); m.ball((0, -1.15, 2.5), (0.25, 0.44, 0.05), stern, seg=10, rings=5, bone='kiefer', glow=1)
    for s in (-1, 1):
        for y, h in ((-1.68, 0.36), (-1.45, 0.24)):
            m.crystal((s * 0.17, y, 2.52), 0.05, h, '#f4f0ff', seg=5, turn=(180, 0, 0), bone='kopf')
        m.ball((s * 0.31, -1.2, 2.82), (0.1, 0.17, 0.085), stern, seg=10, rings=6, turn=(0, s * 24, s * -16), bone='kopf', glow=1)
        m.tube([(s * 0.26, -0.85, 2.86), (s * 0.45, -0.45, 3.12), (s * 0.56, 0.02, 3.5), (s * 0.5, 0.3, 3.9)], [0.1, 0.09, 0.06, 0.012], bauch, seg=7, bone='kopf', top='#ffffff')
        for k in range(4):                                                                         # Schild wie eine Haube
            w = math.radians(12 + 27 * k); m.sheet([(-0.12, 0), (0.12, 0), (0.17, 0.62), (0, 0.98), (-0.17, 0.62)], (s * 0.22, -0.42, 2.55), violett if k % 2 else nacht, thick=0.05, turn=(-10, s * math.degrees(w), 0), bone='h1', top=stern)
    return m


def korvath():
    """Sturmrabe: Gefieder wie Gewitterwolken, Blitze zwischen den Schwingen."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 1.75)), ('hals', 'koerper', (0, -0.55, 2.0)), ('kopf', 'hals', (0, -0.95, 2.4)), ('kiefer', 'kopf', (0, -1.15, 2.36)), ('schwanz', 'koerper', (0, 0.75, 1.72)),
         ('flR', 'koerper', (-0.42, -0.1, 2.02)), ('fl2R', 'flR', (-1.75, -0.2, 2.12)), ('flL', 'koerper', (0.42, -0.1, 2.02)), ('fl2L', 'flL', (1.75, -0.2, 2.12)), ('beinR', 'koerper', (-0.26, 0.15, 1.4)), ('beinL', 'koerper', (0.26, 0.15, 1.4))]

    def flug(f, f2, neig=0.0, hoch=0.0, **mehr):
        p = {'koerper': {'r': (neig, 0, 0), 'p': (0, 0, hoch)}, 'flR': (0, f, 0), 'fl2R': (0, f2, 0), 'flL': (0, -f, 0), 'fl2L': (0, -f2, 0), 'kopf': (-neig * 0.7, 0, 0), 'schwanz': (-neig * 0.4, 0, 0), 'beinR': (34, 0, 0), 'beinL': (34, 0, 0)}
        p.update(mehr); return p

    def idle(t):
        return flug(-4 + 27 * sin(t), 8 + 24 * sin(t, -0.18), 4, -0.13 * sin(t, -0.08), kopf=(-3, 0, 8 * sin(t * 1, 0.4)))

    def move(t):
        return flug(-2 + 32 * sin(t), 8 + 28 * sin(t, -0.18), 16, -0.15 * sin(t, -0.08))

    def slam(t):  # steigt auf, legt die Schwingen an und stößt herab
        a = keys(t, (0, 0.0), (0.3, 1.0), (0.44, 1.0), (0.56, -1.0), (0.78, -1.0), (1, 0.0)); u, d = max(0, a), max(0, -a)
        return flug(34 * u + 10 * d, 30 * u - 14 * d, -26 * u + 30 * d, 0.75 * u - 0.55 * d, flR=(0, 34 * u + 8 * d, 46 * d), flL=(0, -34 * u - 8 * d, -46 * d), beinR=(34 - 90 * u, 0, 0), beinL=(34 - 90 * u, 0, 0), kiefer=(26 * d, 0, 0))

    def cast(t):
        k = keys(t, (0, 0.0), (0.28, 1.0), (0.82, 1.0), (1, 0.0)); z = 9 * sin(8 * t) * k
        return flug(26 * k + z, 22 * k + z, -30 * k, 0.4 * k, kopf=(-22 * k, 0, 0), kiefer=(38 * k, 0, 0), beinR=(34 - 60 * k, 0, 0), beinL=(34 - 60 * k, 0, 0))

    def death(t):
        k = ease(min(1, t * 1.3))
        return flug(-34 * k, -40 * k, 30 * k, -1.15 * k, root=(0, 34 * k, 60 * k), kopf=(40 * k, 0, 20 * k))

    m = Modell('korvath', b, {'idle': (1.1, True, idle), 'move': (0.9, True, move), 'slam': (1.4, False, slam), 'cast': (1.8, False, cast), 'roar': (1.8, False, cast), 'death': (1.6, False, death)})
    wolke, grau, hell, blitz, horn = '#262b45', '#4d587e', '#97a8d0', '#ffe14d', '#e0b04a'
    m.ball((0, 0.05, 1.78), (0.5, 0.82, 0.48), wolke, seg=18, rings=12, bone='koerper', top=grau); m.ball((0, -0.36, 1.68), (0.42, 0.5, 0.44), grau, seg=14, rings=9, bone='koerper', top=hell)
    m.tube([(0, -0.45, 1.95), (0, -0.75, 2.2), (0, -0.98, 2.42)], [0.36, 0.29, 0.25], wolke, seg=13, bones=['koerper', 'hals', 'kopf'], top=grau)
    for i in range(12):                                                                           # Halskrause
        a = math.pi * 2 * i / 12; m.crystal((0.27 * math.cos(a), -0.62, 2.05 + 0.26 * math.sin(a)), 0.1, 0.46, hell if i % 2 else grau, seg=4, turn=(-118 + 18 * math.sin(a), 0, 24 * math.cos(a)), bone='hals')
    m.ball((0, -1.08, 2.5), (0.27, 0.33, 0.26), wolke, seg=15, rings=10, bone='kopf', top=grau)
    m.tube([(0, -1.3, 2.53), (0, -1.62, 2.52), (0, -1.9, 2.42), (0, -2.02, 2.24)], [0.17, 0.13, 0.08, 0.012], horn, seg=9, bone='kopf', top='#ffe9a8'); m.tube([(0, -1.28, 2.38), (0, -1.55, 2.33), (0, -1.78, 2.31)], [0.12, 0.08, 0.015], horn, seg=8, bone='kiefer')
    leuchtaugen(m, 'kopf', -1.32, 2.6, 0.17, 0.075, blitz, 30)
    for i, (y, h) in enumerate(((-1.22, 0.5), (-1.02, 0.72), (-0.8, 0.62))):                          # Blitzkamm
        m.crystal((0, y, 2.68 - 0.03 * i), 0.07, h, blitz, seg=4, turn=(-34 - 10 * i, 0, 0), bone='kopf', glow=1)
    for s, side in ((-1, 'R'), (1, 'L')):
        f1, f2 = 'fl' + side, 'fl2' + side
        m.tube([(s * 0.35, -0.1, 2.02), (s * 1.05, -0.32, 2.14), (s * 1.75, -0.2, 2.12)], [0.2, 0.15, 0.12], grau, seg=9, bone=f1, top=hell); m.tube([(s * 1.72, -0.2, 2.12), (s * 2.5, -0.32, 2.12), (s * 3.15, -0.1, 2.08)], [0.125, 0.09, 0.03], grau, seg=8, bone=f2, top=hell)
        for lage, (laenge, farbe, dz) in enumerate(((1.35, wolke, -0.03), (0.85, grau, 0.03), (0.48, hell, 0.08))):                                      # Federn in drei Lagen
            for i in range(11):
                x = 0.4 + 0.255 * i; aussen = x > 1.75; l = laenge * (0.82 + 0.36 * math.sin(min(1, i / 8) * 1.9)); w = -s * max(0, i - 4) * 8.5
                m.sheet([(-0.12, 0), (0.12, 0), (0.15, l * 0.6), (0.02, l), (-0.13, l * 0.66)], (s * x, -0.16, 2.1 + dz), farbe, thick=0.028, turn=(-90 - 5 + 3 * lage, 0, w), bone=f2 if aussen else f1, top=farbe)
        zick = [(0.55, 0.12), (0.95, 0.3), (1.05, 0.1), (1.5, 0.34), (1.62, 0.12)]
        m.tube([(s * x, y, 2.24) for x, y in zick], [0.03, 0.045, 0.04, 0.04, 0.012], blitz, seg=5, bone=f1, glow=1); m.tube([(s * (x + 1.25), y + 0.05, 2.23) for x, y in zick], [0.03, 0.045, 0.04, 0.035, 0.01], blitz, seg=5, bone=f2, glow=1)
        m.tube([(s * 0.26, 0.15, 1.45), (s * 0.28, 0.1, 1.1), (s * 0.28, 0.02, 0.84)], [0.16, 0.08, 0.065], grau, seg=8, bone='bein' + side)
        for a in (-0.6, 0, 0.6, math.pi):
            m.tube([(s * 0.28, 0.02, 0.84), (s * 0.28 + 0.22 * math.sin(a), 0.02 - 0.22 * math.cos(a), 0.76), (s * 0.28 + 0.32 * math.sin(a), 0.02 - 0.33 * math.cos(a), 0.6)], [0.05, 0.045, 0.01], horn, seg=6, bone='bein' + side)
    for i in range(-3, 4):
        m.sheet([(-0.11, 0), (0.11, 0), (0.17, 0.95), (0, 1.25 - 0.05 * abs(i)), (-0.17, 0.95)], (0.05 * i, 0.68, 1.76 - 0.01 * abs(i)), wolke if i % 2 else grau, thick=0.03, turn=(-94, 0, -11 * i), bone='schwanz', top=hell)
    return m


def titanenstein():
    """Stehender Stein mit leuchtender Rune; wird je nach Titan oder Prüfung eingefärbt."""
    m = Modell('titanenstein'); fels, hell = '#6b6880', '#aaa6c0'
    m.lathe([(0, 2.35), (0.2, 2.28), (0.4, 1.9), (0.5, 1.0), (0.54, 0.0)], (0, 0, 0), fels, seg=6, squash=(1, 0.62), flat=True, top=hell)
    for i in range(6):
        a = i * math.pi / 3 + 0.3; m.rock((0.62 * math.cos(a), 0.5 * math.sin(a), 0.08), (0.24, 0.22, 0.2), fels, seed=i + 2, top=hell)
    for s in (1, -1):                                                                              # Rune vorn und hinten
        y = -0.33 * s; m.lathe([(0.13, 0.02), (0.18, 0.02), (0.18, -0.02), (0.13, -0.02), (0.13, 0.02)], (0, y, 1.5), '#ffffff', seg=18, turn=(90, 0, 0), glow=1)
        m.slab((0, y, 1.02), (0.055, 0.04, 0.62), '#ffffff', glow=1)
        for k in (-1, 1):
            m.slab((0.11 * k, y, 0.98), (0.045, 0.04, 0.34), '#ffffff', turn=(0, 38 * k, 0), glow=1)
    return m


def erzader():
    """Sternerz im Fels: ein Brocken mit blau leuchtenden Kristallen."""
    b = [('root', None, (0, 0, 0)), ('stein', 'root', (0, 0, 0))]
    m = Modell('erzader', b, {'move': (2.4, True, lambda t: {'stein': {'s': 1 + 0.012 * sin(t)}}), 'attack': (0.5, False, lambda t: {'stein': (0, 4 * sin(3 * t) * (1 - t), 0)})})
    m.rock((0, 0, 0.34), (0.72, 0.62, 0.46), '#4a4660', seed=4, seg=9, rings=6, bone='stein', top='#8f8aac'); m.rock((0.55, 0.2, 0.18), (0.32, 0.3, 0.26), '#3a3750', seed=7, bone='stein', top='#77729a'); m.rock((-0.5, -0.24, 0.16), (0.34, 0.28, 0.24), '#3a3750', seed=11, bone='stein', top='#77729a')
    cluster(m, 0.05, 0.05, 0.6, 6, 0.16, 0.95, '#4fc8ff', 'stein', 32); cluster(m, -0.46, -0.2, 0.3, 4, 0.09, 0.5, '#7fe4ff', 'stein', 34, 1.0); cluster(m, 0.52, 0.12, 0.34, 3, 0.09, 0.46, '#7fe4ff', 'stein', 30, 2.0)
    return m


def erz():
    """Splitter Sternerz, wie er aus Adern springt."""
    m = Modell('erz')
    for w, x, h in ((0, 0, 0.36), (28, 0.1, 0.24), (-30, -0.1, 0.26)):
        m.crystal((x, 0, 0), 0.09, h, '#6fd8ff', seg=5, turn=(0, w, 0), glow=0.8, top='#ffffff')
    return m


ALLE = [karrak, ysmir, korvath, titanenstein, erzader, erz]
