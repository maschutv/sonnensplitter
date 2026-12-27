"""Begleiter in je drei Gestalten (glutfuchs1 bis glutfuchs3 …) und das Sternenei, aus dem sie schlüpfen."""
import math

from formen import Modell
from skelett import keys, sin


def in_drei_gestalten(fn):
    """Aus fn(stufe) werden drei Einträge fürs Verzeichnis: name1, name2, name3."""
    def gestalt(k):
        def baue():
            return fn(k)
        baue.__name__ = f'{fn.__name__}{k}'
        return baue
    return [gestalt(k) for k in (1, 2, 3)]


def augen(m, bone, y, z, x, r):
    """Große dunkle Kulleraugen mit Lichtpunkt."""
    for s in (-1, 1):
        m.ball((s * x, y, z), (r, r * 0.6, r * 1.15), '#1c1230', seg=9, rings=7, bone=bone)
        m.ball((s * x - r * 0.3, y - r * 0.5, z + r * 0.4), r * 0.34, '#ffffff', seg=6, rings=4, bone=bone, glow=1)


def glutfuchs(k):
    """Fuchs mit Flammenschweif; mit jeder Gestalt kommt ein Schweif dazu, zuletzt eine Feuermähne."""
    schweife = {1: [0], 2: [-24, 24], 3: [-40, 0, 40]}[k]
    beine = [('vR', -0.1, -0.17), ('vL', 0.1, -0.17), ('hR', -0.1, 0.19), ('hL', 0.1, 0.19)]
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.36)), ('kopf', 'koerper', (0, -0.24, 0.5))]
    b += [(n, 'koerper', (x, y, 0.32)) for n, x, y in beine] + [(f's{i}', 'koerper', (0, 0.26, 0.42)) for i in range(len(schweife))]

    def wedel(t, w):
        return {f's{i}': (6 * sin(t, 0.1 * i), 0, w * sin(t, 0.13 * i)) for i in range(len(schweife))}

    def idle(t):
        return {'koerper': {'s': (1, 1, 1 + 0.03 * sin(t))}, 'kopf': (4 * sin(t, 0.2), 0, 7 * sin(t, 0.4)), **wedel(t, 14)}

    def move(t):
        p = {'koerper': {'r': (9 * sin(t), 0, 0), 'p': (0, 0, 0.07 * abs(sin(t, 0.2)))}, 'kopf': (-7 * sin(t, -0.1), 0, 0), **wedel(t, 20)}
        for (n, _, _), ph in zip(beine, (0.0, 0.1, 0.55, 0.65)):
            p[n] = (50 * sin(t, ph), 0, 0)
        return p

    def attack(t):  # Satz nach vorn, Biss
        s = keys(t, (0, 0.0), (0.35, 1.0), (0.6, 0.9), (1, 0.0))
        return {'koerper': {'r': (-20 * s, 0, 0), 'p': (0, -0.24 * s, 0.2 * s)}, 'kopf': (24 * s, 0, 0), 'vR': (-60 * s, 0, 0), 'vL': (-60 * s, 0, 0), 'hR': (44 * s, 0, 0), 'hL': (44 * s, 0, 0), **wedel(t, 30)}

    m = Modell(f'glutfuchs{k}', b, {'idle': (1.6, True, idle), 'move': (0.42, True, move), 'attack': (0.34, False, attack)})
    d, h, weiss, g = '#d2521c', '#ff9a3c', '#fff0d2', '#ffc13a'
    m.ball((0, 0.02, 0.38), (0.155, 0.29, 0.155), d, seg=13, rings=9, bone='koerper', top=h)
    m.ball((0, -0.18, 0.36), (0.12, 0.13, 0.135), weiss, seg=11, rings=7, bone='koerper')
    m.ball((0, -0.32, 0.58), (0.19, 0.165, 0.155), d, seg=13, rings=9, bone='kopf', top=h)
    m.ball((0, -0.43, 0.52), (0.115, 0.085, 0.075), weiss, seg=10, rings=7, bone='kopf')
    m.ball((0, -0.515, 0.545), (0.035, 0.028, 0.026), '#2a1420', seg=7, rings=5, bone='kopf')
    augen(m, 'kopf', -0.455, 0.61, 0.088, 0.042)
    for s in (-1, 1):
        m.crystal((s * 0.115, -0.29, 0.66), 0.085, 0.27, d, seg=4, turn=(0, s * 16, 0), bone='kopf', top='#4a1c18')
        m.crystal((s * 0.115, -0.325, 0.67), 0.045, 0.17, '#ffd8a0', seg=4, turn=(0, s * 16, 0), bone='kopf')
    for n, x, y in beine:
        m.tube([(x, y, 0.34), (x, y + 0.01, 0.16), (x, y - 0.01, 0.05)], [0.062, 0.046, 0.042], d, seg=7, bone=n)
        m.ball((x, y - 0.03, 0.04), (0.052, 0.07, 0.042), g if k == 3 else '#4a1c18', seg=8, rings=5, bone=n, glow=0.8 if k == 3 else 0)
    for i, w in enumerate(schweife):
        a = math.radians(w); q, c = math.sin(a), math.cos(a); L = 0.34 + 0.07 * k
        m.tube([(0, 0.26, 0.42), (q * L * 0.45, 0.26 + c * L * 0.5, 0.5), (q * L * 0.85, 0.26 + c * L * 0.85, 0.66), (q * L, 0.26 + c * L, 0.84)], [0.05, 0.11, 0.115, 0.012], h, seg=9, bone=f's{i}', glow=0.35, top=g)
        m.crystal((q * L * 0.9, 0.26 + c * L * 0.9, 0.7), 0.065, 0.3, '#fff0a0', seg=5, bone=f's{i}', glow=1)
    if k >= 2:
        for i in range(k + 1):  # Flammenkamm
            m.crystal((0, -0.27 + i * 0.1, 0.71 - i * 0.07), 0.055, 0.24 - 0.02 * i, g, seg=5, turn=(-24 - 12 * i, 0, 0), bone='kopf' if i < 2 else 'koerper', glow=0.95, top='#ff7a2a')
    if k == 3:
        for i in range(9):  # Mähne
            a = math.pi * (0.05 + 0.9 * i / 8)
            m.crystal((0.15 * math.cos(a), -0.17, 0.46 + 0.14 * math.sin(a)), 0.06, 0.25, '#ff7a2a', seg=5, turn=(-34, 90 - math.degrees(a), 0), bone='koerper', glow=0.9, top='#ffe27a')
    return m


def sternkauz(k):
    """Kleiner Kauz aus Nachtblau; trägt Sterne auf der Brust, später eine Krone und lange Schwingen."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.42)), ('kopf', 'koerper', (0, -0.02, 0.6)), ('schwanz', 'koerper', (0, 0.14, 0.32))]
    b += [e for s, x in (('R', -1), ('L', 1)) for e in (('fl' + s, 'koerper', (x * 0.15, 0, 0.5)), ('sp' + s, 'fl' + s, (x * 0.4, 0, 0.5)))]

    def flug(weit, extra=None):
        def fn(t):
            a, q = weit * sin(t), weit * 0.85 * sin(t, -0.18)
            return {'koerper': {'p': (0, 0, -0.06 * sin(t, -0.1)), 'r': (8, 0, 0)}, 'kopf': (-8, 0, 5 * sin(t, 0.3)), 'schwanz': (8 * sin(t, 0.2), 0, 0), 'flR': (0, a, 0), 'spR': (0, q, 0), 'flL': (0, -a, 0), 'spL': (0, -q, 0), **(extra(t) if extra else {})}
        return fn

    def wirf(t):
        s = keys(t, (0, 0.0), (0.3, 1.0), (1, 0.0))
        return {'koerper': {'r': (-22 * s, 0, 0), 'p': (0, 0.08 * s, 0.05 * s)}, 'flR': (0, 40 * s, 34 * s), 'flL': (0, -40 * s, -34 * s)}

    m = Modell(f'sternkauz{k}', b, {'idle': (0.7, True, flug(30)), 'move': (0.44, True, flug(40)), 'attack': (0.34, False, flug(20, wirf))})
    d, h, hell, g = '#34407e', '#7f95e0', '#dfe6ff', '#ffe27a'
    m.ball((0, 0, 0.42), (0.19, 0.17, 0.22), d, seg=13, rings=9, bone='koerper', top=h)
    m.ball((0, -0.08, 0.38), (0.135, 0.11, 0.16), hell, seg=11, rings=8, bone='koerper')
    m.ball((0, -0.02, 0.7), (0.2, 0.175, 0.165), d, seg=14, rings=9, bone='kopf', top=h)
    for s in (-1, 1):
        m.ball((s * 0.082, -0.135, 0.7), (0.092, 0.05, 0.095), hell, seg=11, rings=7, bone='kopf')
        m.crystal((s * 0.12, -0.02, 0.8), 0.055, 0.2, d, seg=4, turn=(-8, s * 26, 0), bone='kopf', top=h)
        m.ball((s * 0.06, -0.04, 0.18), (0.035, 0.055, 0.03), '#f0a84a', seg=7, rings=4, bone='koerper')
    augen(m, 'kopf', -0.175, 0.7, 0.078, 0.05)
    m.crystal((0, -0.18, 0.66), 0.032, 0.09, '#f0a84a', seg=4, turn=(160, 0, 0), bone='kopf')
    for i in range(k):  # Sterne auf der Brust
        m.crystal((0, -0.185 + 0.004 * i, 0.4 - 0.075 * i), 0.03 + 0.004 * k, 0.05, g, seg=4, turn=(90, 0, 0), bone='koerper', glow=1)
    for i in (-1, 0, 1):
        m.sheet([(-0.045, 0), (0.045, 0), (0.06, 0.2 + 0.06 * k), (0, 0.26 + 0.07 * k), (-0.06, 0.2 + 0.06 * k)], (i * 0.05, 0.12, 0.32), d if i else h, thick=0.02, turn=(-70, 0, -i * 18), bone='schwanz')
    laenge = 0.16 + 0.09 * k
    for s, side in ((-1, 'R'), (1, 'L')):
        m.sheet([(0, -0.1), (0.26, -0.13), (0.28, 0.12), (0, 0.1)], (s * 0.13, 0, 0.5), h, thick=0.03, turn=(-90, 0, 0) if s > 0 else (-90, 0, 180), bone='fl' + side)
        for j, (y0, w) in enumerate(((-0.08, -12), (0.0, 6), (0.08, 24))):
            L = laenge * (1 - 0.12 * j)
            m.sheet([(0, -0.05), (L * 0.8, -0.04), (L, 0), (L * 0.8, 0.045), (0, 0.05)], (s * 0.39, y0, 0.5 - 0.006 * j), g if k == 3 and j == 0 else d, thick=0.018, turn=(-90, 0, w if s > 0 else 180 - w), bone='sp' + side, glow=0.7 if k == 3 and j == 0 else 0)
    if k >= 2:
        for i in range(2 * k - 1):  # Sternenkrone
            a = math.radians(-90 + (i - k + 1) * (42 if k == 3 else 50))
            m.crystal((0.13 * math.cos(a), -0.02 + 0.12 * math.sin(a), 0.82), 0.03, 0.13 if i != k - 1 else 0.2, g, seg=4, turn=(-14 * math.sin(a), 14 * math.cos(a), 0), bone='kopf', glow=1)
    return m


def moosling(k):
    """Runder Mooskerl mit Pilzhut; er bekommt erst Blüten, dann ein Geweih aus Ästen."""
    beine = [('vR', -0.15, -0.13), ('vL', 0.15, -0.13), ('hR', -0.15, 0.15), ('hL', 0.15, 0.15)]
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.18)), ('hut', 'koerper', (0, 0.02, 0.62))] + [(n, 'root', (x, y, 0.2)) for n, x, y in beine]

    def idle(t):
        return {'koerper': {'s': (1 + 0.02 * sin(t), 1 + 0.02 * sin(t), 1 - 0.03 * sin(t))}, 'hut': (3 * sin(t, 0.2), 5 * sin(t, 0.1), 0)}

    def move(t):
        p = {'koerper': {'r': (0, 8 * sin(t), 0), 'p': (0, 0, 0.05 * abs(sin(t, 0.25)))}, 'hut': (0, -10 * sin(t, -0.1), 0)}
        for (n, _, _), ph in zip(beine, (0.0, 0.5, 0.5, 0.0)):
            p[n] = (38 * sin(t, ph), 0, 0)
        return p

    def attack(t):  # aufbäumen und aufstampfen
        s = keys(t, (0, 0.0), (0.4, 1.0), (0.62, -0.25), (1, 0.0))
        return {'koerper': {'r': (-26 * max(0, s), 0, 0), 'p': (0, 0, 0.16 * max(0, s)), 's': (1 - 0.1 * min(0, s), 1, 1 + 0.4 * min(0, s))}, 'hut': (18 * s, 0, 0), 'vR': (-50 * max(0, s), 0, 0), 'vL': (-50 * max(0, s), 0, 0)}

    m = Modell(f'moosling{k}', b, {'idle': (1.8, True, idle), 'move': (0.6, True, move), 'attack': (0.34, False, attack)})
    d, h, rinde, g = '#4a7a2e', '#a8d85a', '#7a5636', '#ffb0d0'
    m.ball((0, 0.02, 0.38), (0.29, 0.3, 0.27), d, seg=15, rings=11, bone='koerper', top=h)
    m.ball((0, -0.19, 0.35), (0.19, 0.12, 0.16), '#ecd8a8', seg=12, rings=8, bone='koerper')
    augen(m, 'koerper', -0.3, 0.4, 0.092, 0.048)
    m.ball((0, -0.315, 0.335), (0.03, 0.02, 0.02), '#7a3a34', seg=7, rings=5, bone='koerper')
    for s in (-1, 1):
        m.ball((s * 0.155, -0.275, 0.33), (0.036, 0.018, 0.024), '#ff9a8a', seg=7, rings=5, bone='koerper')
        m.sheet([(-0.05, 0), (-0.075, 0.1), (0, 0.23), (0.075, 0.1), (0.05, 0)], (s * 0.25, 0, 0.5), h, thick=0.02, turn=(-20, s * 58, 0), bone='koerper')
    for i in range(12):  # Moosbüschel
        a = i * 2.4; z = 0.3 + 0.022 * i; r = 0.28 * math.sqrt(max(0.05, 1 - ((z - 0.38) / 0.27) ** 2))
        if math.sin(a) < -0.45:
            continue  # das Gesicht bleibt frei
        m.ball((r * math.cos(a), 0.02 + r * math.sin(a), z), 0.062, h, seg=6, rings=4, bone='koerper')
    for n, x, y in beine:
        m.tube([(x, y, 0.22), (x, y, 0.05)], [0.082, 0.072], rinde, seg=8, bone=n)
        m.ball((x, y - 0.02, 0.04), (0.08, 0.095, 0.045), rinde, seg=8, rings=5, bone=n, top='#a87a4c')
    m.tube([(0, 0.02, 0.6), (0, 0.02, 0.72)], [0.055, 0.05], '#f2e2c0', seg=8, bone='hut')
    r = 0.15 + 0.035 * k
    m.lathe([(0, 0.71 + r * 0.95), (r * 0.55, 0.71 + r * 0.82), (r * 0.92, 0.71 + r * 0.42), (r, 0.71), (r * 0.6, 0.7), (0, 0.72)], (0, 0.02, 0), '#c8443a', seg=14, bone='hut', top='#f07a5a')
    for i in range(5):
        a = i * 1.257; m.ball((r * 0.68 * math.cos(a), 0.02 + r * 0.68 * math.sin(a), 0.71 + r * 0.7), 0.028, '#fff2d8', seg=6, rings=4, bone='hut')
    if k >= 2:  # Blüten auf dem Rücken
        for i in range(2 + k):
            a = math.radians(30 + i * 120 / (1 + k)); x, y, z = 0.25 * math.cos(a), 0.05 + 0.24 * math.sin(a), 0.5
            for j in range(5):
                q = j * 1.257; m.ball((x + 0.042 * math.cos(q), y + 0.042 * math.sin(q), z), (0.034, 0.034, 0.018), g, seg=6, rings=4, bone='koerper', glow=0.35)
            m.ball((x, y, z + 0.012), 0.024, '#ffe27a', seg=6, rings=4, bone='koerper', glow=1)
    if k == 3:  # Geweih aus Ästen
        for s in (-1, 1):
            m.tube([(s * 0.14, -0.06, 0.58), (s * 0.27, -0.08, 0.74), (s * 0.33, -0.04, 0.96)], [0.036, 0.028, 0.01], rinde, seg=6, bone='koerper')
            m.tube([(s * 0.25, -0.08, 0.72), (s * 0.4, -0.13, 0.82)], [0.024, 0.009], rinde, seg=6, bone='koerper')
            for x, y, z in ((0.33, -0.04, 0.97), (0.4, -0.13, 0.83), (0.27, -0.08, 0.76)):
                m.ball((s * x, y, z), 0.04, '#d8ff8a', seg=7, rings=5, bone='koerper', glow=0.85)
    return m


def sternenei():
    """Ei aus Nachthimmel in einem Nest aus Splittern; die Sterne darauf leuchten."""
    m = Modell('sternenei')
    for i in range(9):
        a = i * 2 * math.pi / 9; m.crystal((0.42 * math.cos(a), 0.42 * math.sin(a), 0), 0.12, 0.34 + 0.1 * (i % 3), '#4a3f88', seg=5, turn=(-24 * math.sin(a), 24 * math.cos(a), 0), top='#a090f0')
    profil = [(0.36 * math.sin(w) * (1 - 0.16 * math.cos(w)), 0.55 + 0.47 * math.cos(w)) for w in (math.pi * i / 12 for i in range(13))]
    m.lathe(profil, (0, 0, 0), '#3a3f98', seg=18, top='#b8a0ff')
    for i in range(16):
        w = math.pi * (0.16 + 0.62 * ((i * 0.618) % 1)); a = i * 1.87; r = 0.36 * math.sin(w) * (1 - 0.16 * math.cos(w))
        m.ball((r * math.cos(a), r * math.sin(a), 0.55 + 0.47 * math.cos(w)), 0.03 + 0.018 * (i % 3), '#ffe89a', seg=6, rings=4, glow=1)
    return m


ALLE = [*in_drei_gestalten(glutfuchs), *in_drei_gestalten(sternkauz), *in_drei_gestalten(moosling), sternenei]
