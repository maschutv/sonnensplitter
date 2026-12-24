"""Nachtgeschöpfe des Glimmerwalds aus der zweiten und dritten Nacht."""
import math

from formen import Modell
from gegner import RIESE, gang, leuchtaugen, riese_geht, riese_schlaegt
from skelett import keys, sin


def pilzling():
    """Wandernder Giftpilz: der Schwarm der zweiten Nacht, hinterlässt beim Platzen eine Sporenwolke."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.2)), ('hut', 'koerper', (0, 0, 0.55)), ('fussR', 'root', (-0.1, 0, 0.16)), ('fussL', 'root', (0.1, 0, 0.16))]

    def move(t):
        s, h = sin(t), abs(sin(t))
        return {'koerper': {'r': (8, 11 * s, 0), 'p': (0, 0, 0.07 * h)}, 'hut': {'r': (4 * sin(2 * t), -13 * s, 0), 's': (1 + 0.06 * h, 1 + 0.06 * h, 1 - 0.1 * h)}, **gang([('fussR', 0.5), ('fussL', 0)], 48, 0.1)(t)}

    def attack(t):
        k = keys(t, (0, 0.0), (0.4, -1.0), (0.6, 1.0), (1, 0.0))
        return {'koerper': (32 * k, 0, 0), 'hut': {'r': (16 * k, 0, 0), 's': 1 + 0.14 * max(0, k)}}

    m = Modell('pilzling', b, {'move': (0.56, True, move), 'attack': (0.5, False, attack)})
    g = '#c6ff4d'
    m.lathe([(0.12, 0.6), (0.17, 0.42), (0.21, 0.26), (0.17, 0.12), (0, 0.09)], (0, 0, 0), '#a89878', seg=12, bone='koerper', top='#efe4c8')
    m.lathe([(0, 0.98), (0.14, 0.95), (0.29, 0.84), (0.39, 0.68), (0.4, 0.58), (0.33, 0.54)], (0, 0, 0), '#6b2148', seg=16, bone='hut', top='#d64a7c')
    m.lathe([(0.33, 0.54), (0.2, 0.57), (0.08, 0.6)], (0, 0, 0), g, seg=16, bone='hut', glow=0.55)
    for a, h, r in ((-90, 0.8, 0.075), (-25, 0.76, 0.06), (40, 0.82, 0.07), (110, 0.74, 0.065), (190, 0.78, 0.07), (-60, 0.92, 0.045), (150, 0.92, 0.05)):
        w = math.radians(a); d = 0.335 if h < 0.85 else 0.2
        m.ball((d * math.cos(w), d * math.sin(w), h), (r, r, r * 0.8), g, seg=7, rings=5, bone='hut', glow=0.85)
    leuchtaugen(m, 'koerper', -0.185, 0.4, 0.075, 0.042, '#2a1428', 0)
    m.ball((0, -0.205, 0.3), (0.05, 0.02, 0.025), '#2a1428', seg=7, rings=4, bone='koerper')
    for s, side in ((-1, 'R'), (1, 'L')):
        m.ball((s * 0.1, -0.03, 0.065), (0.085, 0.12, 0.065), '#8a7a5c', seg=8, rings=5, bone='fuss' + side)
        m.ball((s * 0.2, -0.05, 0.36), (0.05, 0.05, 0.09), '#d8ccac', seg=7, rings=5, turn=(0, s * 30, 0), bone='koerper')
    return m


def springspinne():
    """Rindenspinne: duckt sich und springt ihr Opfer an. Die Sprunghöhe steckt in der Bewegung."""
    ys = (-0.2, -0.06, 0.08, 0.22)
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.42)), ('hinten', 'koerper', (0, 0.18, 0.45))]
    b += [(f'b{s}{i}', 'koerper', (x * 0.16, y, 0.42)) for s, x in (('R', -1), ('L', 1)) for i, y in enumerate(ys)]

    def beine(fn):
        return {f'b{s}{i}': fn(i, x) for s, x in (('R', -1), ('L', 1)) for i in range(4)}

    def move(t):
        p = beine(lambda i, x: (0, -x * 16 * max(0, sin(t, 0.5 * ((i + (x > 0)) % 2) + 0.25)), 20 * sin(t, 0.5 * ((i + (x > 0)) % 2))))
        return {'koerper': {'p': (0, 0, 0.03 * sin(2 * t))}, 'hinten': (6 * sin(2 * t), 0, 0), **p}

    def attack(t):  # ducken, fliegen, landen
        duck = keys(t, (0, 0.0), (0.38, 1.0), (0.44, 0.0), (0.93, 0.0), (0.96, 0.7), (1, 0.0)); k = min(1, max(0, (t - 0.42) / 0.52)); h = 4 * k * (1 - k)
        return {'koerper': {'p': (0, 0, -0.2 * duck + 1.9 * h), 'r': (-26 * h * (1 - 2 * k) + 8 * duck, 0, 0)}, 'hinten': (-24 * duck + 20 * h, 0, 0), **beine(lambda i, x: (0, x * (34 * h - 24 * duck), (1.5 - i) * -x * 16 * h))}

    m = Modell('springspinne', b, {'move': (0.42, True, move), 'attack': (1.1, False, attack)})
    d, h, g = '#4b3a28', '#a08250', '#5dffb0'
    m.ball((0, -0.1, 0.44), (0.21, 0.24, 0.16), d, seg=12, rings=8, bone='koerper', top=h)
    m.ball((0, 0.42, 0.56), (0.3, 0.36, 0.28), d, seg=14, rings=9, bone='hinten', top='#6f8f46')
    for x, y, z, r in ((0, 0.34, 0.835, 0.07), (0, 0.52, 0.81, 0.055), (0.14, 0.42, 0.785, 0.05), (-0.14, 0.42, 0.785, 0.05), (0, 0.68, 0.73, 0.045)):
        m.ball((x, y, z), (r, r, r * 0.6), g, seg=7, rings=5, bone='hinten', glow=0.95)
    leuchtaugen(m, 'koerper', -0.315, 0.5, 0.055, 0.045, g, 0)
    leuchtaugen(m, 'koerper', -0.27, 0.565, 0.12, 0.028, g, 0)
    for s in (-1, 1):
        m.tube([(s * 0.06, -0.31, 0.38), (s * 0.08, -0.41, 0.32), (s * 0.04, -0.43, 0.2)], [0.045, 0.035, 0.008], '#e9dcc0', seg=6, bone='koerper')
        for i, y in enumerate(ys):
            weg = (-0.42, -0.12, 0.16, 0.5)[i]
            m.tube([(s * 0.14, y, 0.42), (s * 0.42, y + weg * 0.55, 0.74), (s * 0.6, y + weg * 0.9, 0.36), (s * 0.7, y + weg, 0.01)], [0.05, 0.045, 0.035, 0.012], d, seg=6, bone='b' + ('R' if s < 0 else 'L') + str(i), top=h)
    return m


def kraehe():
    """Nachtkrähe: kreist über dem Helden und stößt herab."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 1.25)), ('kopf', 'koerper', (0, -0.22, 1.32)), ('schwanz', 'koerper', (0, 0.28, 1.22))]
    b += [k for s, x in (('R', -1), ('L', 1)) for k in (('fl' + s, 'koerper', (x * 0.1, 0, 1.3)), ('sp' + s, 'fl' + s, (x * 0.52, 0, 1.3)))]

    def move(t):
        a, q = 34 * sin(t), 30 * sin(t, -0.18)
        return {'koerper': {'p': (0, 0, -0.08 * sin(t, -0.1)), 'r': (6, 0, 0)}, 'kopf': (-6, 0, 0), 'schwanz': (8 * sin(t, 0.2), 0, 0), 'flR': (0, a, 0), 'spR': (0, q, 0), 'flL': (0, -a, 0), 'spL': (0, -q, 0)}

    def attack(t):  # angelegte Flügel, Schnabel voraus
        z = 3 * sin(6 * t)
        return {'koerper': {'p': (0, 0, -0.62), 'r': (24, 0, 0)}, 'kopf': (-14, 0, 0), 'flR': (0, 20 + z, 46), 'spR': (0, 14, 34), 'flL': (0, -20 - z, -46), 'spL': (0, -14, -34)}

    m = Modell('kraehe', b, {'move': (0.48, True, move), 'attack': (0.4, True, attack)})
    d, h, g = '#242c4a', '#5c74a8', '#ff5548'
    m.ball((0, 0.02, 1.26), (0.16, 0.32, 0.16), d, seg=12, rings=8, bone='koerper', top=h)
    m.ball((0, -0.32, 1.36), (0.13, 0.15, 0.13), d, seg=11, rings=7, bone='kopf', top=h)
    m.tube([(0, -0.42, 1.37), (0, -0.58, 1.34), (0, -0.7, 1.26)], [0.075, 0.045, 0.008], '#e8a83c', seg=7, bone='kopf')
    leuchtaugen(m, 'kopf', -0.42, 1.42, 0.08, 0.035, g, 24)
    for i in (-1, 0, 1):
        m.crystal((i * 0.05, -0.24 + 0.05 * abs(i), 1.44), 0.035, 0.18, h, seg=4, turn=(-52, i * 18, 0), bone='kopf')
        m.sheet([(-0.055, 0), (0.055, 0), (0.07, 0.3), (0, 0.4), (-0.07, 0.3)], (i * 0.06, 0.24, 1.24), d if i else h, thick=0.02, turn=(-86, 0, -i * 17), bone='schwanz')
        m.ball((i * 0.05, -0.02, 1.105), 0.03, g, seg=6, rings=4, bone='koerper', glow=0.8)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.sheet([(0, -0.16), (0.44, -0.2), (0.46, 0.2), (0.24, 0.24), (0, 0.14)], (s * 0.1, 0, 1.3), h, thick=0.035, turn=(-90, 0, 0) if s > 0 else (-90, 0, 180), bone='fl' + side)
        for j, (x0, y0, lang, w) in enumerate(((0.5, -0.12, 0.46, -14), (0.48, 0.0, 0.42, 6), (0.42, 0.11, 0.34, 26))):
            m.sheet([(0, -0.07), (lang * 0.8, -0.05), (lang, 0.0), (lang * 0.8, 0.06), (0, 0.07)], (s * x0, y0, 1.3 - 0.008 * j), d, thick=0.02, turn=(-90, 0, w if s > 0 else 180 - w), bone='sp' + side)
    return m


def wurzler():
    """Wurzelwühler: taucht unter, gräbt sich heran und bricht unter dem Helden hervor."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.4)), ('kopf', 'koerper', (0, -0.3, 0.6)), ('armR', 'koerper', (-0.32, -0.1, 0.55)), ('armL', 'koerper', (0.32, -0.1, 0.55)), ('fussR', 'root', (-0.18, 0.1, 0.2)), ('fussL', 'root', (0.18, 0.1, 0.2)), ('huegel', 'root', (0, 0, 0))]
    kein = {'huegel': {'s': 0.01, 'p': (0, 0, -0.4)}}

    def move(t):
        s = sin(t)
        return {'koerper': {'r': (6, 7 * s, 0), 'p': (0, 0, 0.04 * abs(s))}, 'kopf': (5 * sin(2 * t), 0, 7 * s), 'armR': (-20 + 34 * s, 0, 0), 'armL': (-20 - 34 * s, 0, 0), **gang([('fussR', 0), ('fussL', 0.5)], 40, 0.08)(t), **kein}

    def attack(t):  # schießt mit erhobenen Krallen aus dem Boden
        z = keys(t, (0, -1.3), (0.3, 0.55), (0.55, 0.0), (1, 0.0)); k = keys(t, (0, 1.0), (0.32, 1.0), (0.52, -0.4), (1, 0.0)); h = keys(t, (0, 1.0), (0.4, 0.7), (1, 0.01))
        return {'koerper': {'p': (0, 0, z), 'r': (-16 * max(0, k), 0, 0)}, 'kopf': (-18 * max(0, k), 0, 0), 'armR': (-130 * max(0, k) + 30 * min(0, k), 14, 0), 'armL': (-130 * max(0, k) + 30 * min(0, k), -14, 0), 'fussR': {'p': (0, 0, z)}, 'fussL': {'p': (0, 0, z)}, 'huegel': {'s': (h * 1.2, h * 1.2, h)}}

    def unten(t):
        tief = {'s': 0.01, 'p': (0, 0, -1.6)}
        return {'koerper': tief, 'fussR': tief, 'fussL': tief, 'huegel': {'s': (1 + 0.08 * sin(t), 1 + 0.08 * sin(t, 0.3), 1 + 0.16 * sin(2 * t)), 'r': (0, 0, 10 * sin(t))}}

    m = Modell('wurzler', b, {'move': (0.7, True, move), 'attack': (0.8, False, attack), 'cast': (0.4, True, unten)})
    d, h, g = '#54402c', '#a5804e', '#ffd84d'
    m.ball((0, 0.06, 0.52), (0.36, 0.4, 0.36), d, seg=14, rings=9, bone='koerper', top=h)
    m.ball((0, -0.12, 0.42), (0.27, 0.27, 0.25), '#c9a878', seg=12, rings=7, bone='koerper')
    m.ball((0, -0.36, 0.64), (0.23, 0.24, 0.2), d, seg=12, rings=8, bone='kopf', top=h)
    m.lathe([(0, 0.0), (0.1, -0.03), (0.12, -0.12)], (0, -0.66, 0.62), '#e88a9a', seg=10, turn=(90, 0, 0), bone='kopf', wave=lambda a, i: 1 + 0.4 * math.cos(5 * a))
    m.ball((0, -0.57, 0.62), (0.1, 0.1, 0.09), '#c9a878', seg=9, rings=6, bone='kopf')
    leuchtaugen(m, 'kopf', -0.55, 0.75, 0.11, 0.032, g, 14)
    for i, (x, y, w) in enumerate(((0, 0.2, 0), (-0.17, 0.12, -24), (0.17, 0.12, 24), (0, 0.38, 8))):
        m.tube([(x, y, 0.8), (x * 1.5 + 0.03, y + 0.1, 1.0), (x * 1.9 - 0.04, y + 0.12, 1.16)], [0.05, 0.035, 0.012], '#6f8f46', seg=6, bone='koerper')
        m.ball((x * 1.9 - 0.04, y + 0.12, 1.17), (0.075, 0.03, 0.05), '#9cc25a', seg=7, rings=4, turn=(0, w, 0), bone='koerper')
    for s, side in ((-1, 'R'), (1, 'L')):
        m.tube([(s * 0.3, -0.08, 0.56), (s * 0.46, -0.24, 0.46), (s * 0.44, -0.42, 0.36)], [0.11, 0.1, 0.12], d, seg=8, bone='arm' + side, top=h)
        for j in (-1, 0, 1):
            m.crystal((s * 0.44 + j * 0.085, -0.46, 0.36), 0.045, 0.32, g, seg=4, turn=(112, 0, j * 12), bone='arm' + side, glow=0.55)
        m.ball((s * 0.18, 0.02, 0.09), (0.12, 0.18, 0.09), '#3c2c1e', seg=9, rings=5, bone='fuss' + side)
    m.rock((0, 0, 0.0), (0.62, 0.62, 0.3), '#5a4430', seed=4, seg=11, rings=6, rough=0.12, bone='huegel', top='#8a6c48')
    for i in range(7):
        w = i * 0.9; m.rock((0.55 * math.cos(w), 0.55 * math.sin(w), 0.06), 0.12 + 0.03 * (i % 3), '#6b523a', seed=20 + i, seg=6, rings=4, bone='huegel')
        m.crystal((0.24 * math.cos(w), 0.24 * math.sin(w), 0.2), 0.03, 0.2, g if i % 3 == 0 else '#7c9a4e', seg=4, turn=(20 * math.sin(w), 20 * math.cos(w), 0), bone='huegel', glow=0.7 if i % 3 == 0 else 0)
    return m


def moosriese():
    """Alter Moosriese: heilt die Geschöpfe um sich und schlägt mit Baumarmen zu."""
    m = Modell('moosriese', RIESE, {'move': (1.15, True, riese_geht), 'attack': (1.1, False, riese_schlaegt)})
    rinde, hell, moos, gras, g = '#4a3826', '#8a6c46', '#3f6b34', '#8fc05a', '#7dffa0'
    m.ball((0, 0.02, 1.12), (0.56, 0.44, 0.56), rinde, seg=14, rings=10, bone='brust', top=hell)
    m.ball((0, 0.2, 1.3), (0.6, 0.42, 0.46), moos, seg=14, rings=9, bone='brust', top=gras)
    m.ball((0, 0.02, 0.68), (0.36, 0.3, 0.26), rinde, seg=11, rings=7, bone='huefte')
    m.ball((0, -0.42, 1.36), (0.23, 0.22, 0.25), rinde, seg=11, rings=8, bone='kopf', top=hell)
    leuchtaugen(m, 'kopf', -0.625, 1.43, 0.095, 0.05, g, 14)
    for i in range(5):  # Moosbart
        m.crystal((-0.14 + 0.07 * i, -0.56 - 0.03 * (2 - abs(i - 2)), 1.31), 0.05, 0.34 + 0.07 * (2 - abs(i - 2)), gras if i % 2 else moos, seg=5, turn=(174, (i - 2) * 6, 0), bone='kopf')
    for s, side in ((-1, 'R'), (1, 'L')):
        m.tube([(s * 0.12, -0.36, 1.56), (s * 0.3, -0.3, 1.82), (s * 0.34, -0.26, 2.12)], [0.055, 0.045, 0.015], hell, seg=6, bone='kopf')
        m.tube([(s * 0.28, -0.3, 1.78), (s * 0.48, -0.34, 1.92), (s * 0.54, -0.34, 2.08)], [0.04, 0.03, 0.01], hell, seg=6, bone='kopf')
        m.ball((s * 0.35, -0.26, 2.12), 0.05, g, seg=6, rings=4, bone='kopf', glow=0.9)
        m.ball((s * 0.6, 0.02, 1.44), (0.27, 0.26, 0.24), moos, seg=11, rings=7, bone='oarm' + side, top=gras)
        m.tube([(s * 0.64, 0, 1.38), (s * 0.7, 0, 1.12), (s * 0.74, 0, 0.92)], [0.17, 0.14, 0.15], rinde, seg=8, bone='oarm' + side, top=hell)
        m.tube([(s * 0.74, 0, 0.94), (s * 0.78, -0.03, 0.66), (s * 0.79, -0.06, 0.42)], [0.15, 0.2, 0.22], rinde, seg=9, bone='uarm' + side, top=hell)
        for j in (-1, 0, 1):
            m.tube([(s * 0.79 + j * 0.12, -0.12, 0.36), (s * 0.79 + j * 0.15, -0.2, 0.16)], [0.07, 0.035], rinde, seg=6, bone='uarm' + side)
        m.tube([(s * 0.27, 0, 0.6), (s * 0.28, 0, 0.3), (s * 0.28, -0.02, 0.1)], [0.18, 0.17, 0.21], rinde, seg=9, bone='bein' + side, top=hell)
        for j in (-1, 0, 1):
            m.tube([(s * 0.28 + j * 0.12, -0.12, 0.07), (s * 0.28 + j * 0.2, -0.3, 0.03)], [0.07, 0.02], rinde, seg=6, bone='bein' + side)
    for x, y, z, r in ((0.2, 0.36, 1.66, 0.15), (-0.24, 0.3, 1.68, 0.12), (0.02, 0.5, 1.56, 0.1)):  # Pilze auf dem Rücken
        m.tube([(x, y, z - 0.08), (x, y + 0.02, z + 0.1)], [0.05, 0.04], '#e6dcc0', seg=6, bone='brust')
        m.lathe([(0, 0.12), (r * 0.6, 0.09), (r, 0.0), (r * 0.4, 0.02)], (x, y + 0.02, z + 0.1), g, seg=10, bone='brust', glow=0.7)
    return m


ALLE = [pilzling, springspinne, kraehe, wurzler, moosriese]
