"""Die vier Helden. Alle teilen sich ein Skelett und dieselbe Bewegungsbibliothek; Körper und Waffen sind eigen."""
import math

from formen import Modell
from skelett import sin, keys, ease

# Knochen, die beim Angreifen im Laufen von der Angriffsbewegung gesteuert werden
OBERKOERPER = ('brust', 'kopf', 'oarmR', 'uarmR', 'oarmL', 'uarmL', 'waffeR', 'waffeL')


def knochen(hueft=0.62, schulter=1.12, kopf=1.24, arm=0.30, oberarm=0.27, beinx=0.13, schweif=(0, 0.16, 1.1), schweif2=(0, 0.3, 0.8)):
    """Gemeinsames Skelett; die Maße unterscheiden sich je Held."""
    hand = schulter - 2 * oberarm
    return [
        ('root', None, (0, 0, 0)),
        ('huefte', 'root', (0, 0, hueft)),
        ('brust', 'huefte', (0, 0, hueft + 0.12)),
        ('kopf', 'brust', (0, 0, kopf)),
        ('oarmR', 'brust', (-arm, 0, schulter)), ('uarmR', 'oarmR', (-arm - 0.02, 0, schulter - oberarm)),
        ('oarmL', 'brust', (arm, 0, schulter)), ('uarmL', 'oarmL', (arm + 0.02, 0, schulter - oberarm)),
        ('waffeR', 'uarmR', (-arm - 0.03, -0.03, hand)), ('waffeL', 'uarmL', (arm + 0.03, -0.03, hand)),
        ('obeinR', 'huefte', (-beinx, 0, hueft)), ('ubeinR', 'obeinR', (-beinx, 0, hueft * 0.52)),
        ('obeinL', 'huefte', (beinx, 0, hueft)), ('ubeinL', 'obeinL', (beinx, 0, hueft * 0.52)),
        ('schweif', 'brust', schweif), ('schweif2', 'schweif', schweif2),
    ]


# ------------------------------------------------------------------ Bewegungen
def bewegungen(stil):
    """stil: Kennwerte eines Helden (Haltung der Arme und Waffen, Schrittweite, Angriffe)."""
    ruhe_r, ruhe_l = stil['armR'], stil['armL']      # (Oberarm, Unterarm, Waffe)
    schritt = stil.get('schritt', 48)            # 'handgelenk' 0..1: wie stark die Waffe beim Laufen aufrecht bleibt

    def arme(r, l):  # noqa: E741
        return {'oarmR': r[0], 'uarmR': r[1], 'waffeR': r[2], 'oarmL': l[0], 'uarmL': l[1], 'waffeL': l[2]}

    def plus(a, b):
        return tuple(x + y for x, y in zip(a, b))

    def idle(t):
        a = sin(t)
        p = arme((plus(ruhe_r[0], (2 * a, 0, 0)), plus(ruhe_r[1], (3 * a, 0, 0)), ruhe_r[2]), (plus(ruhe_l[0], (-2 * a, 0, 0)), ruhe_l[1], ruhe_l[2]))
        p.update({
            'huefte': {'p': (0, 0, -0.015 + 0.012 * a)}, 'brust': {'r': (4, 0, 0), 's': (1 + 0.012 * a,) * 3},
            'kopf': (-3 + 2 * sin(t, 0.1), 0, 5 * sin(t, 0.3)),
            'obeinR': (-7, 0, -8), 'ubeinR': (12, 0, 0), 'obeinL': (-4, 0, 8), 'ubeinL': (10, 0, 0),
            'schweif': (6 + 5 * sin(t, 0.2), 0, 4 * sin(t, 0.4)), 'schweif2': (6 * sin(t, 0.45), 0, 6 * sin(t, 0.6)),
        })
        return p

    def run(t):
        s, c = sin(t), math.cos(2 * math.pi * t)
        k = schritt
        # Standbein gestreckt, Schwungbein angezogen: Knie beugt sich, während der Oberschenkel nach vorn kommt
        knie = lambda ph: 14 + 74 * max(0.0, math.sin(2 * math.pi * (t + ph) - 0.5)) ** 1.4  # noqa: E731
        p = arme((plus(ruhe_r[0], (-stil.get('schwungR', 30) * c, 0, 0)), plus(ruhe_r[1], (-18 - 12 * c, 0, 0)), plus(ruhe_r[2], (stil.get('handgelenk', 0) * (18 + 12 * c), 0, 0))),
                 (plus(ruhe_l[0], (stil.get('schwungL', 30) * c, 0, 0)), plus(ruhe_l[1], (-18 + 12 * c, 0, 0)), ruhe_l[2]))
        p.update({
            'huefte': {'r': (0, 4 * s, 10 * c), 'p': (0, 0, -0.04 + 0.055 * abs(sin(t, 0.12)))},
            'brust': (stil.get('neigung', 16), -3 * s, -17 * c), 'kopf': (-10, 0, 7 * c),
            'obeinL': (-14 - k * c, 0, 3), 'ubeinL': (knie(0.5), 0, 0),
            'obeinR': (-14 + k * c, 0, -3), 'ubeinR': (knie(0.0), 0, 0),
            'schweif': (stil.get('wehen', 30) + 9 * sin(2 * t), 0, 8 * s), 'schweif2': (6 + 14 * sin(2 * t, -0.15), 0, 14 * sin(t, -0.15)),
        })
        return p

    def dash(t):
        k = keys(t, (0, 0.0), (0.18, 1.0), (0.65, 1.0), (1, 0.0))
        p = arme(((40 * k, -26 * k, 0), (-30, 0, 0), ruhe_r[2]), ((40 * k, 26 * k, 0), (-30, 0, 0), ruhe_l[2]))
        p.update({
            'huefte': {'r': (22 * k, 0, 0), 'p': (0, -0.05 * k, -0.16 * k)}, 'brust': (30 * k, 0, 0), 'kopf': (-40 * k, 0, 0),
            'obeinL': (-62 * k, 0, 0), 'ubeinL': (62 * k, 0, 0), 'obeinR': (48 * k, 0, 0), 'ubeinR': (22 * k, 0, 0),
            'schweif': (55 * k, 0, 0), 'schweif2': (15 * k, 0, 0),
        })
        return p

    def cast(t):
        """Beide Arme hochreißen und nach unten schmettern."""
        a = keys(t, (0, 0.0), (0.3, 1.0), (0.45, 1.0), (0.62, -0.35), (1, 0.0))
        up = max(0, a)
        d = max(0, -a) / 0.35
        r = (-165 * up - 55 * d, 12 * up, 0); l = (-165 * up - 55 * d, -12 * up, 0)  # noqa: E741
        w = 1 - max(up, d)
        mix = lambda x, y: tuple(i + j * w for i, j in zip(x, y))  # noqa: E731
        p = arme((mix(r, ruhe_r[0]), mix((-14, 0, 0), ruhe_r[1]), ruhe_r[2]), (mix(l, ruhe_l[0]), mix((-14, 0, 0), ruhe_l[1]), ruhe_l[2]))
        p.update({
            'huefte': {'p': (0, 0, 0.05 * up - 0.14 * d)}, 'brust': (-16 * up + 34 * d, 0, 0), 'kopf': (-18 * up - 8 * d, 0, 0),
            'obeinL': (-20 - 26 * d, 0, 6), 'ubeinL': (24 + 40 * d, 0, 0), 'obeinR': (16 - 12 * d, 0, -6), 'ubeinR': (14 + 34 * d, 0, 0),
            'schweif': (-12 * up + 40 * d, 0, 0),
        })
        return p

    def death(t):
        k = ease(min(1, t * 1.5))
        b = keys(t, (0, 0.0), (0.55, 1.0), (0.7, 0.93), (0.82, 1.0), (1, 1.0))
        p = arme(((-50 * k, 40 * k, 0), (-30, 0, 0), ruhe_r[2]), ((-70 * k, -46 * k, 0), (-20, 0, 0), ruhe_l[2]))
        p.update({
            'root': {'r': (-84 * b, 0, 14 * b), 'p': (0, 0.12 * b, 0.16 * b)}, 'kopf': (-18 * k, 0, 16 * k),
            'obeinL': (-34 * k, 0, 8), 'ubeinL': (50 * k, 0, 0), 'obeinR': (-12 * k, 0, -10), 'ubeinR': (24 * k, 0, 0),
        })
        return p

    def win(t):
        h = abs(sin(t))
        p = arme(((-168, -14, 0), (-12, 0, 0), ruhe_r[2]), ((-20, 40, 0), (-95, 0, 0), ruhe_l[2]))
        p.update({
            'huefte': {'p': (0, 0, 0.10 * h - 0.02)}, 'brust': (-6, 0, 0), 'kopf': (-12, 0, 6 * sin(t)),
            'obeinL': (-12 - 14 * h, 0, 8), 'ubeinL': (14 + 26 * h, 0, 0), 'obeinR': (-6 - 8 * h, 0, -8), 'ubeinR': (12 + 20 * h, 0, 0),
            'schweif': (10 + 20 * h, 0, 0),
        })
        return p

    clips = {'idle': (1.8, True, idle), 'run': (stil.get('laufzeit', 0.56), True, run), 'dash': (0.34, False, dash),
             'cast': (0.6, False, cast), 'death': (1.1, False, death), 'win': (0.9, True, win)}
    clips.update(stil['angriffe'](arme))
    return clips


# ------------------------------------------------------------------ gemeinsame Körperteile
def bein(m, x, hueft, r, hose, stiefel, sohle='#1d1714', schaft=0.55):
    for side, sx in (('R', -x), ('L', x)):
        ob, ub = 'obein' + side, 'ubein' + side
        knie = hueft * 0.52
        m.tube([(sx, 0, hueft), (sx, -0.01, knie), (sx, 0, 0.12)], [r, r * 0.86, r * 0.66], hose, seg=9, bones=[ob, ub, ub])
        m.lathe([(r * 1.02, knie * schaft + 0.1), (r * 1.18, knie * schaft + 0.07), (r * 0.98, knie * schaft), (r * 0.95, 0.1), (r * 0.9, 0.02)], (sx, 0, 0), stiefel, seg=10, bone=ub)
        m.ball((sx, -0.065, 0.075), (r * 1.05, r * 1.9, 0.075), stiefel, box=0.7, seg=10, rings=6, bone=ub)
        m.ball((sx, -0.065, 0.022), (r * 1.12, r * 2.0, 0.024), sohle, box=0.6, seg=10, rings=4, bone=ub)


def arm(m, x, schulter, laenge, r, aermel, haut, handr=None):
    handr = handr or r * 1.25
    for side, sx in (('R', -1), ('L', 1)):
        o, u = 'oarm' + side, 'uarm' + side
        a = (sx * x, 0, schulter); b = (sx * (x + 0.02), 0, schulter - laenge); c = (sx * (x + 0.03), -0.02, schulter - 2 * laenge + 0.05)
        m.tube([a, b, c], [r, r * 0.86, r * 0.74], aermel, seg=9, bones=[o, u, u])
        m.ball((sx * (x + 0.03), -0.03, schulter - 2 * laenge), handr, haut, seg=10, rings=7, bone=u)


def augen(m, y, z, dx, r, farbe='#1a1220', glanz=True, hoch=1.35, glow=0.0):
    for s in (-1, 1):
        m.ball((s * dx, y, z), (r, r * 0.45, r * hoch), farbe, seg=10, rings=7, bone='kopf', glow=glow)
        if glanz:
            m.ball((s * dx - r * 0.3, y - r * 0.38, z + r * 0.5), r * 0.34, '#ffffff', seg=6, rings=4, bone='kopf', glow=0.6)


# ------------------------------------------------------------------ Bram Kohlenfaust: Schmied mit Glut in der Brust
def bram():
    b = knochen(hueft=0.50, schulter=1.06, kopf=1.20, arm=0.40, oberarm=0.26, beinx=0.18, schweif=(0, 0.2, 0.62), schweif2=(0, 0.26, 0.4))

    def angriffe(arme):
        def schwung(t):  # weiter Rundschlag von rechts nach links
            w = keys(t, (0, 0.0), (0.26, -1.0), (0.52, 1.0), (0.72, 1.0), (1, 0.0))
            k = keys(t, (0, 0.0), (0.2, 1.0), (0.75, 1.0), (1, 0.0))
            p = arme(((-78 * k - 14, 0, 26 * w * k), (-14, 0, 0), (0, 0, 24 * w * k)), ((-74 * k - 10, 0, 30 * w * k - 22 * k), (-26, 0, 0), (0, 0, 0)))
            p.update({'brust': (12 * k, 0, 62 * w), 'huefte': {'r': (0, 0, 22 * w), 'p': (0, -0.06 * k, -0.06 * k)}, 'kopf': (0, 0, -46 * w),
                      'obeinL': (-26 * k, 0, 8), 'ubeinL': (30 * k, 0, 0), 'obeinR': (22 * k, 0, -8), 'ubeinR': (16 * k, 0, 0), 'schweif': (14 * k, 0, -30 * w)})
            return p

        def rueck(t):  # Rückhand, gespiegelt
            w = keys(t, (0, 0.0), (0.24, 1.0), (0.5, -1.0), (0.72, -1.0), (1, 0.0))
            k = keys(t, (0, 0.0), (0.2, 1.0), (0.75, 1.0), (1, 0.0))
            p = arme(((-76 * k - 14, 0, 30 * w * k + 16 * k), (-14, 0, 0), (0, 0, 24 * w * k)), ((-60 * k - 10, 0, -20 * k), (-40, 0, 0), (0, 0, 0)))
            p.update({'brust': (12 * k, 0, 58 * w), 'huefte': {'r': (0, 0, 20 * w), 'p': (0, -0.06 * k, -0.06 * k)}, 'kopf': (0, 0, -42 * w),
                      'obeinR': (-26 * k, 0, -8), 'ubeinR': (30 * k, 0, 0), 'obeinL': (22 * k, 0, 8), 'ubeinL': (16 * k, 0, 0), 'schweif': (14 * k, 0, -30 * w)})
            return p

        def schlag(t):  # Überkopfschlag
            a = keys(t, (0, 0.0), (0.34, 1.0), (0.42, 1.0), (0.56, -1.0), (0.8, -1.0), (1, 0.0))
            u, d = max(0, a), max(0, -a)
            p = arme(((-170 * u - 58 * d - 14, 0, 10), (-20 - 8 * u, 0, 0), (22 * u + 26 * d, 0, 0)), ((-165 * u - 60 * d - 10, 0, -16), (-24, 0, 0), (0, 0, 0)))
            p.update({'brust': (-22 * u + 44 * d, 0, 0), 'huefte': {'r': (8 * d, 0, 0), 'p': (0, -0.12 * d, 0.10 * u - 0.12 * d)}, 'kopf': (-10 * u - 26 * d, 0, 0),
                      'obeinL': (-14 - 40 * d, 0, 8), 'ubeinL': (20 + 40 * d, 0, 0), 'obeinR': (6 + 20 * d, 0, -8), 'ubeinR': (14 + 20 * d, 0, 0), 'schweif': (-10 * u + 30 * d, 0, 0)})
            return p
        return {'attack1': (0.46, False, schwung), 'attack2': (0.46, False, rueck), 'attack3': (0.6, False, schlag)}

    stil = {'armR': ((14, 14, 0), (-85, 0, 0), (-5, 0, -32)), 'handgelenk': 1,  # Hammer aufrecht neben dem Körper, siehe durchdringung.py
            'armL': ((6, -14, 0), (-30, 0, 0), (0, 0, 0)),
            'schritt': 40, 'schwungR': 16, 'schwungL': 30, 'neigung': 13, 'laufzeit': 0.6, 'angriffe': angriffe}
    m = Modell('bram', b, bewegungen(stil))
    haut, leder, stahl, messing, bart = '#c98a62', '#5b3a29', '#4a5264', '#c98f3d', '#d2571f'
    bein(m, 0.18, 0.50, 0.125, '#3b3444', leder)
    m.ball((0, 0, 0.55), (0.32, 0.25, 0.20), '#3b3444', box=0.75, bone='huefte')
    m.ball((0, 0, 0.90), (0.42, 0.33, 0.36), '#7a4330', box=0.72, seg=18, rings=12, bone='brust')
    m.ball((0, -0.06, 0.70), (0.33, 0.27, 0.25), leder, box=0.6, bone='huefte')             # Schürze
    m.sheet([(-0.24, 0.66), (0.24, 0.66), (0.28, 0.28), (0.1, 0.22), (0, 0.25), (-0.12, 0.21), (-0.28, 0.29)], (0, -0.30, 0), '#6d4631', thick=0.04, bone='huefte')
    m.lathe([(0.345, 0.68), (0.36, 0.64), (0.36, 0.58), (0.34, 0.55)], (0, 0, 0), '#2d211d', seg=18, squash=(1, 0.84), bone='huefte')
    m.ball((0, -0.29, 0.62), (0.075, 0.03, 0.065), messing, box=0.5, bone='huefte')
    # Ofen in der Brust
    m.lathe([(0.0, 0.03), (0.17, 0.03), (0.185, 0.0), (0.17, -0.05)], (0, -0.31, 0.96), messing, seg=16, turn=(90, 0, 0), bone='brust')
    m.lathe([(0.0, 0.045), (0.125, 0.045), (0.13, 0.0)], (0, -0.315, 0.96), '#ff8a1f', seg=14, turn=(90, 0, 0), bone='brust', glow=1)
    for dx in (-0.06, 0.0, 0.06):
        m.slab((dx, -0.366, 0.96), (0.018, 0.02, 0.23), '#33261f', bone='brust')
    # Schulterplatten
    for s, side in ((-1, 'R'), (1, 'L')):
        m.ball((s * 0.42, 0, 1.12), (0.19, 0.2, 0.15), stahl, box=0.8, bone='oarm' + side, top='#7f8aa3')
        m.lathe([(0.2, 0.02), (0.215, 0), (0.2, -0.03)], (s * 0.42, 0, 1.06), messing, seg=14, bone='oarm' + side)
    arm(m, 0.41, 1.06, 0.26, 0.115, haut, '#3c4356', handr=0.145)
    for s, side in ((-1, 'R'), (1, 'L')):                                                      # Panzerhandschuhe
        m.lathe([(0.1, 0.13), (0.145, 0.12), (0.13, 0.02), (0.12, -0.02)], (s * 0.435, -0.02, 0.60), stahl, seg=12, bone='uarm' + side, top='#7f8aa3')
        m.lathe([(0.15, 0.015), (0.156, 0), (0.15, -0.02)], (s * 0.435, -0.02, 0.71), messing, seg=12, bone='uarm' + side)
    # Kopf
    m.ball((0, -0.02, 1.40), (0.23, 0.225, 0.24), haut, seg=16, rings=12, bone='kopf')
    m.ball((0, -0.25, 1.39), (0.055, 0.05, 0.05), '#b8734e', seg=8, rings=6, bone='kopf')
    augen(m, -0.225, 1.445, 0.088, 0.032)
    for s in (-1, 1):
        m.tube([(s * 0.03, -0.235, 1.505), (s * 0.1, -0.235, 1.53), (s * 0.165, -0.19, 1.50)], [0.022, 0.03, 0.014], bart, seg=6, bone='kopf')
    m.ball((0, -0.12, 1.24), (0.235, 0.18, 0.21), bart, seg=16, rings=10, bone='kopf', top='#e8782c')
    for dx, dz, r in ((-0.12, 1.12, 0.075), (0, 1.03, 0.095), (0.12, 1.12, 0.075)):                 # Bartzöpfe
        m.tube([(dx, -0.2, dz + 0.1), (dx * 1.1, -0.25, dz - 0.02), (dx * 1.0, -0.24, dz - 0.12)], [r, r * 0.8, r * 0.3], bart, seg=8, bone='kopf')
        m.lathe([(r * 0.7, 0.018), (r * 0.78, 0), (r * 0.7, -0.02)], (dx * 1.08, -0.25, dz - 0.05), messing, seg=10, bone='kopf')
    for s in (-1, 1):
        m.tube([(0.0, -0.25, 1.345), (s * 0.1, -0.265, 1.33), (s * 0.2, -0.2, 1.36)], [0.035, 0.045, 0.012], '#e8782c', seg=7, bone='kopf')
        m.ball((s * 0.235, 0, 1.40), (0.035, 0.05, 0.065), haut, seg=8, rings=6, bone='kopf')
    # Haarkranz und Schutzbrille
    m.tube([(0.21, 0.02, 1.46), (0.14, 0.17, 1.5), (0, 0.22, 1.5), (-0.14, 0.17, 1.5), (-0.21, 0.02, 1.46)], [0.05, 0.08, 0.09, 0.08, 0.05], bart, seg=8, bone='kopf')
    m.lathe([(0.243, 0.02), (0.25, 0), (0.243, -0.03)], (0, -0.01, 1.565), leder, seg=18, turn=(-8, 0, 0), bone='kopf')
    for s in (-1, 1):
        m.lathe([(0, 0.02), (0.05, 0.02), (0.07, 0.03), (0.075, 0), (0.07, -0.04)], (s * 0.085, -0.2, 1.60), messing, seg=12, turn=(70, 0, 0), bone='kopf')
        m.ball((s * 0.085, -0.222, 1.606), (0.05, 0.02, 0.05), '#ffc45a', seg=10, rings=5, turn=(-20, 0, 0), bone='kopf', glow=0.75)
    # Gürteltuch hinten
    m.sheet([(-0.24, 0.66), (-0.27, 0.3), (-0.05, 0.24), (0.1, 0.3), (0.26, 0.25), (0.24, 0.66)], (0, 0.27, 0), '#7a2f22', thick=0.03, bone='schweif')
    # Hammer: Stiel zeigt nach vorn, Kopf quer
    hx, hz = -0.43, 0.54
    m.tube([(hx, 0.34, hz), (hx, -0.2, hz), (hx, -0.95, hz)], [0.035, 0.032, 0.036], '#6b4a30', seg=8, bone='waffeR')
    m.ball((hx, 0.38, hz), 0.055, messing, seg=8, rings=6, bone='waffeR')
    m.slab((hx, -0.98, hz), (0.30, 0.34, 0.62), stahl, taper=1.0, bone='waffeR', top='#76829d')
    for dz in (-0.31, 0.31):
        m.slab((hx, -0.98, hz + dz * 1.06), (0.36, 0.40, 0.08), messing, bone='waffeR')
    for dy in (-0.172, 0.172):
        m.slab((hx, -0.98 + dy, hz), (0.05, 0.012, 0.46), '#ff7a18', turn=(0, 14, 0), bone='waffeR', glow=1)
        m.slab((hx, -0.98 + dy, hz + 0.02), (0.2, 0.012, 0.04), '#ff9d35', turn=(0, -20, 0), bone='waffeR', glow=1)
    for dx in (-0.152, 0.152):
        m.slab((hx + dx, -0.98, hz), (0.012, 0.05, 0.46), '#ff7a18', turn=(12, 0, 0), bone='waffeR', glow=1)
    return m


# ------------------------------------------------------------------ Liss Windspiel: Klingentänzerin mit Schwalbenmaske
def liss():
    b = knochen(hueft=0.72, schulter=1.20, kopf=1.32, arm=0.21, oberarm=0.26, beinx=0.10, schweif=(0, 0.13, 1.28), schweif2=(0, 0.42, 1.18))

    def angriffe(arme):
        def hieb(sign):
            def fn(t):
                w = keys(t, (0, 0.0), (0.22, -1.0), (0.5, 1.0), (0.7, 1.0), (1, 0.0)) * sign
                k = keys(t, (0, 0.0), (0.18, 1.0), (0.72, 1.0), (1, 0.0))
                vorn = ((-86 * k, 0, 44 * w), (-10, 0, 0), (0, 0, 30 * w * k))
                hinten = ((44 * k, -34 * k * sign, 0), (-34, 0, 0), (0, 0, 0))
                p = arme(vorn, hinten) if sign > 0 else arme(((44 * k, 34 * k, 0), (-34, 0, 0), (0, 0, 0)), vorn)
                p.update({'brust': (14 * k, 0, 56 * w), 'huefte': {'r': (0, 0, 24 * w), 'p': (0, -0.05 * k, -0.07 * k)}, 'kopf': (-6, 0, -50 * w),
                          'obeinL': (-34 * k * sign, 0, 5), 'ubeinL': (32 * k, 0, 0), 'obeinR': (34 * k * sign, 0, -5), 'ubeinR': (28 * k, 0, 0),
                          'schweif': (30 * k, 0, -40 * w), 'schweif2': (0, 0, -30 * w)})
                return p
            return fn

        def wirbel(t):  # volle Drehung mit ausgestreckten Klingen
            k = keys(t, (0, 0.0), (0.2, 1.0), (0.8, 1.0), (1, 0.0))
            p = arme(((-20 * k, 82 * k, 0), (-6, 0, 0), (0, 0, 60 * k)), ((-20 * k, -82 * k, 0), (-6, 0, 0), (0, 0, 60 * k)))
            p.update({'root': (0, 0, 360 * ease(t)), 'huefte': {'p': (0, 0, 0.14 * k)}, 'brust': (10 * k, 0, 0), 'kopf': (-8 * k, 0, 0),
                      'obeinL': (-40 * k, 0, 0), 'ubeinL': (70 * k, 0, 0), 'obeinR': (14 * k, 0, 0), 'ubeinR': (18 * k, 0, 0), 'schweif': (40 * k, 0, -50 * k), 'schweif2': (0, 0, -40 * k)})
            return p
        return {'attack1': (0.32, False, hieb(1)), 'attack2': (0.32, False, hieb(-1)), 'attack3': (0.42, False, wirbel)}

    stil = {'armR': ((-8, 22, 0), (-42, 0, 0), (10, 0, -10)), 'armL': ((-8, -22, 0), (-42, 0, 0), (10, 0, 10)),
            'schritt': 58, 'schwungR': 34, 'schwungL': 34, 'neigung': 24, 'laufzeit': 0.44, 'wehen': -4, 'angriffe': angriffe}
    m = Modell('liss', b, bewegungen(stil))
    stoff, hell, haut, rot_, gold = '#1f6d7c', '#7fd6cf', '#a8705a', '#e2475b', '#e3b356'
    bein(m, 0.10, 0.72, 0.085, '#24314a', '#3b2c46', schaft=0.75)
    m.ball((0, 0, 0.76), (0.165, 0.135, 0.13), '#24314a', box=0.9, bone='huefte')
    m.tube([(0, 0, 0.78), (0, 0, 0.92), (0, -0.01, 1.12), (0, 0, 1.24)], [0.135, 0.125, 0.175, 0.09], stoff, seg=14, bones=['huefte', 'brust', 'brust', 'brust'], flatten=0.78, top=hell)
    m.lathe([(0.15, 0.05), (0.165, 0.0), (0.15, -0.05)], (0, 0, 0.86), rot_, seg=14, squash=(1, 0.85), bone='huefte')
    for s in (-1, 1):                                                                             # Rockbahnen
        m.sheet([(-0.09, 0.0), (0.09, 0.0), (0.12, -0.3), (0.0, -0.42), (-0.12, -0.3)], (s * 0.12, 0, 0.84), stoff, thick=0.02, turn=(0, -s * 14, s * 72), bone='obein' + ('L' if s > 0 else 'R'), top=hell)
    m.sheet([(-0.08, 0), (0.08, 0), (0.06, -0.34), (0, -0.4), (-0.06, -0.34)], (0, -0.14, 0.84), rot_, thick=0.02, turn=(6, 0, 0), bone='huefte')
    arm(m, 0.215, 1.20, 0.26, 0.062, haut, '#3b2c46', handr=0.07)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.ball((s * 0.225, 0, 1.21), (0.09, 0.09, 0.075), stoff, bone='oarm' + side, top=hell)
        m.lathe([(0.062, 0.11), (0.076, 0.1), (0.066, 0.0)], (s * 0.243, -0.018, 0.75), gold, seg=10, bone='uarm' + side)
    # Kopf mit Schwalbenmaske
    m.ball((0, 0, 1.52), (0.195, 0.2, 0.215), haut, seg=16, rings=12, bone='kopf')
    m.ball((0, 0.035, 1.56), (0.22, 0.215, 0.215), '#2b2140', seg=16, rings=10, bone='kopf', top='#4b3a72')      # Haar
    m.ball((0, -0.075, 1.535), (0.185, 0.155, 0.15), '#f3ecdf', seg=16, rings=10, bone='kopf')                 # Maske
    m.crystal((0, -0.2, 1.50), 0.045, 0.17, gold, seg=4, turn=(108, 0, 0), bone='kopf')                       # Schnabel
    for s in (-1, 1):
        m.ball((s * 0.082, -0.212, 1.55), (0.048, 0.02, 0.032), '#4ff2e0', seg=10, rings=6, turn=(0, s * 22, s * 16), bone='kopf', glow=1)
        m.sheet([(0, 0), (0.05, 0.02), (0.28, 0.24), (0.2, 0.06), (0.24, -0.02), (0.08, -0.06)] if s > 0 else [(0, 0), (-0.05, 0.02), (-0.28, 0.24), (-0.2, 0.06), (-0.24, -0.02), (-0.08, -0.06)],
                (s * 0.13, -0.09, 1.60), '#f3ecdf', thick=0.025, turn=(-14, 0, -s * 18), bone='kopf')              # Federn der Maske
        m.sheet([(0, 0), (0.17, 0.16), (0.1, 0.02)] if s > 0 else [(0, 0), (-0.17, 0.16), (-0.1, 0.02)], (s * 0.17, -0.105, 1.62), rot_, thick=0.03, turn=(-14, 0, -s * 18), bone='kopf')
    m.tube([(0, 0.18, 1.66), (0, 0.32, 1.66), (0, 0.46, 1.48), (0, 0.5, 1.24)], [0.07, 0.085, 0.07, 0.02], '#4b3a72', seg=9, bones=['kopf', 'kopf', 'schweif2', 'schweif2'])
    m.lathe([(0.075, 0.025), (0.085, 0), (0.075, -0.025)], (0, 0.24, 1.67), gold, seg=10, turn=(80, 0, 0), bone='kopf')
    # Langer Schal, weht hinterher
    m.tube([(0.1, -0.09, 1.31), (0.13, 0.03, 1.32), (0, 0.13, 1.31), (-0.13, 0.03, 1.32), (-0.08, -0.1, 1.29), (0.1, -0.09, 1.3)], 0.055, rot_, seg=8, bone='brust')
    for s in (-1, 1):
        m.tube([(s * 0.04, 0.13, 1.30), (s * 0.09, 0.42, 1.2), (s * 0.13, 0.78, 1.06), (s * 0.15, 1.08, 1.0)], [0.05, 0.075, 0.08, 0.02], rot_, seg=7, flatten=0.3, bones=['schweif', 'schweif2', 'schweif2', 'schweif2'], top='#ff8a7a')
    # Sichelklingen in beiden Händen
    for s, side in ((-1, 'R'), (1, 'L')):
        x, z = s * 0.24, 0.68
        m.tube([(x, 0.1, z), (x, -0.16, z)], 0.025, '#3b2c46', seg=7, bone='waffe' + side)
        n = 11
        bogen = [(0.36 * math.cos(a) * 1.0, 0.36 * math.sin(a)) for a in (math.radians(-70 + 150 * i / (n - 1)) for i in range(n))]
        innen = [(0.27 * math.cos(a) - 0.045, 0.31 * math.sin(a)) for a in (math.radians(76 - 140 * i / (n - 1)) for i in range(n))]
        prev = None
        for i in range(n - 1):                                                                       # Klinge als Streifen, Schneide leuchtet
            o0, o1, i0, i1 = bogen[i], bogen[i + 1], innen[n - 1 - i], innen[n - 2 - i]
            mitte0 = tuple((p + q) / 2 for p, q in zip(o0, i0)); mitte1 = tuple((p + q) / 2 for p, q in zip(o1, i1))
            for q, farbe, g in (((i0, mitte0, mitte1, i1), '#dfe9f2', 0.0), ((mitte0, o0, o1, mitte1), '#6ff7e6', 0.85)):
                pts = [(x + (0.014 if up else -0.014), -0.02 - p[0], z + p[1]) for up in (0, 1) for p in q]
                m.add(pts, [(0, 1, 2), (0, 2, 3), (6, 5, 4), (7, 6, 4), (0, 4, 5), (0, 5, 1), (2, 6, 7), (2, 7, 3), (1, 5, 6), (1, 6, 2)], farbe, bone='waffe' + side, glow=g, flat=True)
            prev = o1
        del prev
    return m


# ------------------------------------------------------------------ Oona Moosmantel: Kräuterhexe mit Pilzhut
def oona():
    b = knochen(hueft=0.46, schulter=0.94, kopf=1.02, arm=0.22, oberarm=0.21, beinx=0.10, schweif=(0, 0.16, 0.94), schweif2=(0, 0.26, 0.55))

    def angriffe(arme):
        def wurf(sign):
            def fn(t):
                a = keys(t, (0, 0.0), (0.3, -1.0), (0.52, 1.0), (0.72, 1.0), (1, 0.0))
                u, d = max(0, -a), max(0, a)
                p = arme(((-60 - 70 * u + 10 * d, 10, 16 * sign * a), (-34 + 20 * d, 0, 0), (56 - 40 * u - 20 * d, 0, 0)), ((-20 - 60 * d, -26, 0), (-40, 0, 0), (0, 0, 0)))
                p.update({'brust': (-14 * u + 24 * d, 0, 18 * sign * a), 'huefte': {'p': (0, -0.05 * d, 0.03 * u - 0.05 * d)}, 'kopf': (8 * u - 14 * d, 0, -12 * sign * a),
                          'obeinL': (-16 * d, 0, 4), 'ubeinL': (18 * d, 0, 0), 'obeinR': (14 * d, 0, -4), 'schweif': (16 * d, 0, 0)})
                return p
            return fn
        return {'attack1': (0.5, False, wurf(1)), 'attack2': (0.5, False, wurf(-1)), 'attack3': (0.5, False, wurf(1))}

    stil = {'armR': ((-50, 14, 0), (-40, 0, 0), (62, 0, 0)), 'armL': ((-8, -24, 0), (-42, 0, 0), (0, 0, 0)),
            'schritt': 50, 'schwungR': 8, 'schwungL': 34, 'neigung': 14, 'laufzeit': 0.5, 'angriffe': angriffe}
    m = Modell('oona', b, bewegungen(stil))
    moos, hell, haut, hut, creme = '#3f7038', '#93c45a', '#e7b48f', '#c8502f', '#f6e3b8'
    bein(m, 0.10, 0.46, 0.08, '#5b4632', '#6d4a2c', schaft=0.6)
    lappen = lambda a, i: 1 + (0.09 * math.sin(a * 7) if i >= 3 else 0.02 * math.sin(a * 7))  # noqa: E731
    m.lathe([(0.12, 0.98), (0.2, 0.9), (0.25, 0.7), (0.32, 0.5), (0.4, 0.28), (0.37, 0.25), (0.2, 0.4)], (0, 0, 0), moos, seg=28, squash=(1, 0.92), wave=lappen, top=hell,
            bone=lambda p: [('huefte', max(0.0, 1 - (p[2] - 0.45) * 3)), ('brust', min(1.0, max(1e-6, (p[2] - 0.45) * 3)))])
    m.lathe([(0.255, 0.06), (0.275, 0.0), (0.26, -0.06)], (0, 0, 0.64), '#6d4a2c', seg=18, squash=(1, 0.93), bone='huefte')
    m.ball((0.2, -0.2, 0.58), (0.075, 0.05, 0.085), '#8a5f38', box=0.7, bone='huefte')
    m.ball((0.2, -0.235, 0.6), (0.03, 0.02, 0.03), '#c5f36b', bone='huefte', glow=1, seg=8, rings=6)
    for i in range(9):                                                                             # Moospolster am Kragen
        a = 2 * math.pi * i / 9
        m.ball((0.185 * math.cos(a), 0.165 * math.sin(a), 0.93), (0.085, 0.085, 0.06), hell if i % 2 else '#6fa348', seg=8, rings=6, bone='brust')
    arm(m, 0.215, 0.92, 0.21, 0.072, moos, haut, handr=0.068)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.lathe([(0.07, 0.08), (0.1, 0.0), (0.09, -0.01), (0.05, 0.03)], (s * 0.243, -0.015, 0.565), hell, seg=12, bone='uarm' + side)
    # Kopf
    m.ball((0, -0.01, 1.20), (0.215, 0.205, 0.2), haut, seg=16, rings=12, bone='kopf')
    augen(m, -0.202, 1.195, 0.082, 0.036, '#2c3b1a')
    for s in (-1, 1):
        m.ball((s * 0.13, -0.178, 1.135), (0.038, 0.014, 0.022), '#ee8a72', seg=8, rings=5, turn=(0, 0, s * 34), bone='kopf')
        m.tube([(s * 0.18, -0.02, 1.3), (s * 0.235, -0.07, 1.16), (s * 0.23, -0.12, 0.98), (s * 0.2, -0.17, 0.84)], [0.07, 0.075, 0.062, 0.02], '#a8562a', seg=8, bones=['kopf', 'kopf', 'brust', 'brust'])
        m.lathe([(0.05, 0.016), (0.062, 0), (0.05, -0.016)], (s * 0.212, -0.15, 0.9), '#c5f36b', seg=9, bone='brust', glow=0.7)
    m.ball((0, -0.213, 1.155), (0.022, 0.02, 0.018), '#d99676', seg=7, rings=5, bone='kopf')
    m.tube([(-0.035, -0.2, 1.105), (0, -0.207, 1.095), (0.035, -0.2, 1.105)], 0.008, '#8a3f34', seg=5, bone='kopf')
    # Pilzhut
    m.lathe([(0.0, 0.40), (0.13, 0.385), (0.27, 0.31), (0.39, 0.19), (0.475, 0.06), (0.49, 0.0), (0.465, -0.045), (0.42, -0.035)], (0, 0.05, 1.37), hut, seg=26, turn=(20, 0, 0), bone='kopf', top='#ef8a3c')
    m.lathe([(0.45, -0.035), (0.3, 0.03), (0.17, 0.04), (0.15, -0.06)], (0, 0.05, 1.37), creme, seg=26, turn=(20, 0, 0), bone='kopf', wave=lambda a, i: 1 + 0.03 * math.cos(a * 13))
    for a, e, r in ((250, 38, 0.075), (310, 24, 0.06), (195, 26, 0.066), (20, 42, 0.07), (90, 30, 0.08), (140, 48, 0.05), (275, 12, 0.045), (345, 14, 0.045)):
        a, e = math.radians(a), math.radians(e)
        rr, hh = 0.455 * math.cos(e) ** 0.8, 0.385 * math.sin(e) ** 0.9
        y, z = rr * math.sin(a), hh
        c8, s8 = math.cos(math.radians(20)), math.sin(math.radians(20))
        m.ball((rr * math.cos(a), 0.05 + y * c8 - z * s8, 1.37 + y * s8 + z * c8), (r, r, r * 0.5), '#fff2a8', seg=9, rings=6, bone='kopf', glow=0.75)
    m.tube([(0.03, -0.08, 1.72), (0.07, -0.09, 1.84), (0.15, -0.1, 1.87)], [0.02, 0.015, 0.01], '#5c8f3c', seg=6, bone='kopf')
    m.ball((0.18, -0.1, 1.88), (0.06, 0.035, 0.03), hell, turn=(0, -20, 0), seg=8, rings=5, bone='kopf')
    # Umhang aus Blättern
    for r, (z, bone) in enumerate(((0.86, 'schweif'), (0.68, 'schweif'), (0.5, 'schweif2'))):
        for i in range(5):
            a = math.radians(30 + 30 * i)
            m.ball((0.29 * math.cos(a), 0.05 + (0.2 + 0.05 * r) * math.sin(a), z - 0.06), (0.105, 0.03, 0.15), hell if (i + r) % 2 else moos, seg=8, rings=6, turn=(18, 0, math.degrees(a) - 90), bone=bone)
    # Stab mit Leuchtknospe (Stab zeigt nach vorn; die Haltung stellt ihn auf)
    x, z = -0.25, 0.51
    m.tube([(x, 0.52, z), (x + 0.02, 0.1, z), (x - 0.015, -0.4, z + 0.01), (x + 0.02, -0.82, z), (x, -0.98, z + 0.05)], [0.022, 0.03, 0.028, 0.035, 0.022], '#7a5434', seg=8, bone='waffeR')
    for k in range(4):
        a = math.pi / 2 * k + 0.4
        dx, dz = math.cos(a), math.sin(a)
        m.tube([(x, -0.86, z), (x + 0.13 * dx, -0.98, z + 0.13 * dz), (x + 0.10 * dx, -1.14, z + 0.10 * dz), (x + 0.02 * dx, -1.2, z + 0.02 * dz)], [0.022, 0.024, 0.016, 0.006], '#8fbf4d', seg=6, bone='waffeR')
    m.ball((x, -1.03, z), 0.095, '#d8ff72', seg=12, rings=8, bone='waffeR', glow=1)
    return m


# ------------------------------------------------------------------ Tikk: Uhrwerk-Automat mit Blitzspulen
def tikk():
    b = knochen(hueft=0.50, schulter=1.0, kopf=1.10, arm=0.37, oberarm=0.23, beinx=0.15, schweif=(0, 0.34, 0.95), schweif2=(0, 0.5, 0.95))

    def angriffe(arme):
        def schuss(sign):
            def fn(t):
                k = keys(t, (0, 0.6), (0.12, 1.0), (0.75, 1.0), (1, 0.6))
                r = keys(t, (0, 0.0), (0.12, 0.0), (0.24, 1.0), (0.6, 0.0), (1, 0.0))
                p = arme(((-88 * k + 14 * r, 0, 4), (-6 + 6 * r, 0, 0), (0, 0, 0)), ((-30, -20, 0), (-66, 0, 14), (0, 0, 0)))
                p.update({'brust': (4 - 10 * r, 0, 14 + 8 * r * sign), 'huefte': {'p': (0, 0.05 * r, -0.03 * r)}, 'kopf': (-3 + 6 * r, 0, -14), 'waffeR': {'p': (0, 0.10 * r, 0)}})
                return p
            return fn
        return {'attack1': (0.3, False, schuss(1)), 'attack2': (0.3, False, schuss(-1)), 'attack3': (0.3, False, schuss(1))}

    stil = {'armR': ((-40, 10, 0), (-46, 0, 0), (0, 0, 0)), 'armL': ((-6, -16, 0), (-36, 0, 0), (0, 0, 0)),
            'schritt': 44, 'schwungR': 12, 'schwungL': 34, 'neigung': 12, 'laufzeit': 0.48, 'angriffe': angriffe}
    clips = bewegungen(stil)

    def mit_schluessel(fn, runden):  # der Aufziehschlüssel im Rücken dreht sich immer
        def neu(t):
            p = fn(t); p['schweif'] = (0, 360 * runden * t, 0); p['schweif2'] = (0, 0, 0)
            return p
        return neu
    clips = {k: (s, loop, mit_schluessel(fn, 1)) for k, (s, loop, fn) in clips.items()}
    m = Modell('tikk', b, clips)
    kupfer, dunkel, messing, blau, elfen = '#c4683a', '#35323f', '#d9a441', '#58d8ff', '#efe3cc'
    for s, side in ((-1, 'R'), (1, 'L')):                                                          # Beine
        x = s * 0.15
        m.tube([(x, 0, 0.5), (x, -0.01, 0.27), (x, 0, 0.12)], [0.05, 0.045, 0.05], dunkel, seg=8, bones=['obein' + side, 'ubein' + side, 'ubein' + side])
        m.ball((x, -0.01, 0.265), 0.07, messing, seg=10, rings=7, bone='ubein' + side)
        m.lathe([(0.055, 0.2), (0.1, 0.17), (0.115, 0.08), (0.11, 0.02)], (x, 0, 0), kupfer, seg=12, bone='ubein' + side)
        m.ball((x, -0.07, 0.06), (0.105, 0.17, 0.06), kupfer, box=0.6, seg=12, rings=6, bone='ubein' + side, top='#e78f57')
        m.ball((x, -0.2, 0.05), (0.09, 0.05, 0.045), messing, box=0.7, seg=10, rings=6, bone='ubein' + side)
    m.ball((0, 0, 0.53), (0.2, 0.18, 0.1), dunkel, box=0.8, bone='huefte')
    m.ball((0, 0, 0.86), (0.36, 0.33, 0.32), kupfer, seg=20, rings=14, bone='brust', top='#ec9860')                  # Kugelrumpf
    m.lathe([(0.335, 0.03), (0.365, 0.02), (0.372, 0.0), (0.365, -0.02), (0.335, -0.03)], (0, 0, 0.80), messing, seg=22, squash=(1, 0.93), bone='brust')
    for i in range(12):
        a = 2 * math.pi * i / 12
        m.ball((0.372 * math.cos(a), 0.345 * math.sin(a), 0.80), 0.02, dunkel, seg=6, rings=4, bone='brust')
    # Zifferblatt auf der Brust
    m.lathe([(0, 0.03), (0.15, 0.03), (0.175, 0.03), (0.185, 0), (0.175, -0.05)], (0, -0.305, 0.93), messing, seg=20, turn=(82, 0, 0), bone='brust')
    m.lathe([(0, 0.036), (0.145, 0.036), (0.15, 0.02)], (0, -0.305, 0.93), blau, seg=20, turn=(82, 0, 0), bone='brust', glow=0.85)
    m.slab((0.0, -0.348, 0.965), (0.022, 0.012, 0.1), dunkel, turn=(-8, 0, 0), bone='brust')
    m.slab((0.035, -0.346, 0.93), (0.08, 0.012, 0.022), dunkel, turn=(-8, 0, 0), bone='brust')
    # Kopf: breiter Helm mit einem großen Auge
    m.lathe([(0.1, 0.07), (0.12, 0.0), (0.1, -0.06)], (0, 0, 1.17), dunkel, seg=12, bone='kopf')
    m.ball((0, 0, 1.38), (0.27, 0.235, 0.2), elfen, box=0.85, seg=18, rings=12, bone='kopf', top='#fffaf0')
    m.lathe([(0.262, 0.02), (0.283, 0), (0.262, -0.02)], (0, 0, 1.28), messing, seg=20, squash=(1, 0.88), bone='kopf')
    m.lathe([(0, 0.02), (0.1, 0.02), (0.135, 0.05), (0.15, 0), (0.14, -0.07)], (0, -0.225, 1.39), dunkel, seg=18, turn=(90, 0, 0), bone='kopf')
    m.ball((0, -0.235, 1.39), (0.108, 0.05, 0.108), blau, seg=14, rings=8, bone='kopf', glow=1)
    m.ball((0.0, -0.275, 1.395), (0.045, 0.02, 0.055), '#ffffff', seg=10, rings=6, bone='kopf', glow=1)
    for s in (-1, 1):
        m.lathe([(0, 0.05), (0.06, 0.05), (0.075, 0.02), (0.07, -0.03)], (s * 0.27, 0, 1.38), messing, seg=12, turn=(0, s * 90, 0), bone='kopf')
        m.ball((s * 0.15, -0.1, 1.565), (0.075, 0.03, 0.022), kupfer, turn=(0, s * 14, 0), seg=8, rings=5, bone='kopf')
    m.tube([(0.1, 0.03, 1.56), (0.12, 0.05, 1.68), (0.09, 0.06, 1.78)], [0.016, 0.012, 0.01], dunkel, seg=6, bone='kopf')
    m.ball((0.09, 0.06, 1.81), 0.04, '#ffd84a', seg=9, rings=7, bone='kopf', glow=1)
    # Blitzspulen auf den Schultern
    for s, side in ((-1, 'R'), (1, 'L')):
        m.ball((s * 0.37, 0, 1.0), 0.115, messing, seg=12, rings=8, bone='oarm' + side)
        for k in range(3):
            m.lathe([(0.055, 0.02), (0.085 - 0.012 * k, 0), (0.055, -0.02)], (s * 0.33, 0.06, 1.14 + 0.055 * k), kupfer, seg=12, bone='brust')
        m.ball((s * 0.33, 0.06, 1.34), 0.058, blau, seg=10, rings=7, bone='brust', glow=1)
        m.tube([(s * 0.33, 0.06, 1.05), (s * 0.33, 0.06, 1.32)], 0.028, dunkel, seg=7, bone='brust')
    # linker Arm mit Greifhand, rechter Arm mit Kanone
    m.tube([(0.37, 0, 1.0), (0.39, 0, 0.77), (0.4, -0.02, 0.6)], [0.05, 0.05, 0.06], dunkel, seg=8, bones=['oarmL', 'uarmL', 'uarmL'])
    m.lathe([(0.06, 0.1), (0.1, 0.07), (0.105, -0.05), (0.08, -0.09)], (0.395, -0.01, 0.65), kupfer, seg=12, bone='uarmL', top='#e78f57')
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.5
        dx, dy = math.cos(a), math.sin(a)
        m.tube([(0.4 + 0.05 * dx, -0.02 + 0.05 * dy, 0.56), (0.4 + 0.09 * dx, -0.02 + 0.09 * dy, 0.5), (0.4 + 0.045 * dx, -0.02 + 0.045 * dy, 0.43)], [0.024, 0.022, 0.012], messing, seg=6, bone='uarmL')
    m.tube([(-0.37, 0, 1.0), (-0.39, 0, 0.77), (-0.4, -0.02, 0.62)], [0.05, 0.055, 0.06], dunkel, seg=8, bones=['oarmR', 'uarmR', 'uarmR'])
    # Kanone in Verlängerung des Unterarms (zeigt nach unten; der Schuss hebt den Arm)
    m.lathe([(0.09, 0.12), (0.135, 0.09), (0.14, -0.1), (0.115, -0.14)], (-0.4, -0.02, 0.62), kupfer, seg=14, bone='waffeR', top='#e78f57')
    m.lathe([(0.07, 0.0), (0.075, -0.16), (0.11, -0.2), (0.115, -0.25), (0.08, -0.26)], (-0.4, -0.02, 0.50), dunkel, seg=14, bone='waffeR')
    m.lathe([(0.145, 0.02), (0.158, 0), (0.145, -0.02)], (-0.4, -0.02, 0.62), messing, seg=14, bone='waffeR')
    m.lathe([(0.085, 0.0), (0.0, -0.002)], (-0.4, -0.02, 0.243), blau, seg=14, bone='waffeR', glow=1)
    for k in range(3):
        m.lathe([(0.075, 0.014), (0.092, 0), (0.075, -0.014)], (-0.4, -0.02, 0.46 - 0.045 * k), blau, seg=12, bone='waffeR', glow=0.9)
    # Aufziehschlüssel
    m.tube([(0, 0.3, 0.95), (0, 0.5, 0.95)], 0.035, dunkel, seg=8, bone='schweif')
    for s in (-1, 1):
        m.lathe([(0.075, 0.025), (0.12, 0.02), (0.12, -0.02), (0.075, -0.025), (0.075, 0.025)], (s * 0.12, 0.52, 0.95), messing, seg=14, turn=(90, 0, 0), bone='schweif')
    return m


ALLE = [bram, liss, oona, tikk]
