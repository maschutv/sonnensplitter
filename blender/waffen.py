"""Waffen der Helden, je Held drei. Jede Funktion setzt eine Waffe an die Handknochen eines fertigen Körpers.

Waffen zeigen in der Ruhelage nach vorn (-y), Tikks Armwaffen nach unten in Verlängerung des Unterarms.
"""
import math

from skelett import keys

STAHL, STAHL_HELL, MESSING, HOLZ, GLUT = '#4a5264', '#76829d', '#c98f3d', '#6b4a30', '#ff7a18'


# ------------------------------------------------------------------ Bram
def gluthammer(m):
    hx, hz = -0.43, 0.54
    m.tube([(hx, 0.34, hz), (hx, -0.2, hz), (hx, -0.95, hz)], [0.035, 0.032, 0.036], HOLZ, seg=8, bone='waffeR')
    m.ball((hx, 0.38, hz), 0.055, MESSING, seg=8, rings=6, bone='waffeR')
    m.slab((hx, -0.98, hz), (0.30, 0.34, 0.62), STAHL, taper=1.0, bone='waffeR', top=STAHL_HELL)
    for dz in (-0.31, 0.31):
        m.slab((hx, -0.98, hz + dz * 1.06), (0.36, 0.40, 0.08), MESSING, bone='waffeR')
    for dy in (-0.172, 0.172):
        m.slab((hx, -0.98 + dy, hz), (0.05, 0.012, 0.46), GLUT, turn=(0, 14, 0), bone='waffeR', glow=1)
        m.slab((hx, -0.98 + dy, hz + 0.02), (0.2, 0.012, 0.04), '#ff9d35', turn=(0, -20, 0), bone='waffeR', glow=1)
    for dx in (-0.152, 0.152):
        m.slab((hx + dx, -0.98, hz), (0.012, 0.05, 0.46), GLUT, turn=(12, 0, 0), bone='waffeR', glow=1)


def kettenstern(m):
    x, z = -0.43, 0.54
    m.tube([(x, 0.26, z), (x, -0.5, z)], [0.038, 0.034], HOLZ, seg=8, bone='waffeR')
    for y in (0.27, -0.5):
        m.ball((x, y, z), 0.058, MESSING, seg=8, rings=6, bone='waffeR')
    for i in range(6):                                                                             # Kettenglieder, abwechselnd gekantet
        m.lathe([(0.03, 0.013), (0.052, 0.013), (0.052, -0.013), (0.03, -0.013), (0.03, 0.013)], (x, -0.57 - 0.075 * i, z), STAHL_HELL, seg=8, turn=(0, 90 * (i % 2), 0), bone='waffeR')
    y = -1.27
    m.ball((x, y, z), 0.235, STAHL, seg=14, rings=10, bone='waffeR', top=STAHL_HELL)
    m.lathe([(0.225, 0.045), (0.25, 0.0), (0.225, -0.045)], (x, y, z), GLUT, seg=16, turn=(90, 0, 0), bone='waffeR', glow=1)
    for rx, ry in ((0, 0), (180, 0), (90, 0), (0, 90), (0, -90), (45, 0), (135, 0), (0, 45), (0, -45), (0, 135), (0, -135)):  # Stacheln
        m.crystal((x, y, z), 0.075, 0.40, MESSING, seg=5, turn=(rx, ry, 0), tip=0.35, base=0.2, bone='waffeR')


def zwillingsaexte(m):
    for s, side in ((-1, 'R'), (1, 'L')):
        x, z, b = s * 0.43, 0.54, 'waffe' + side
        m.tube([(x, 0.24, z), (x, -0.2, z), (x, -0.8, z)], [0.034, 0.03, 0.034], HOLZ, seg=8, bone=b)
        m.ball((x, 0.26, z), 0.05, MESSING, seg=8, rings=6, bone=b); m.crystal((x, -0.82, z), 0.05, 0.16, MESSING, seg=5, turn=(90, 0, 0), bone=b)
        m.slab((x, -0.62, z), (0.1, 0.2, 0.17), MESSING, bone=b)
        for k in (1, -1):                                                                          # Doppelblatt; die Schneide glüht
            blatt = [(-0.07, 0.05), (-0.23, 0.2), (-0.27, 0.27), (0, 0.32), (0.27, 0.27), (0.23, 0.2), (0.07, 0.05)]
            kante = [(-0.27, 0.27), (-0.2, 0.335), (0, 0.385), (0.2, 0.335), (0.27, 0.27), (0, 0.315)]
            for form, farbe, dick, gl in ((blatt, STAHL_HELL, 0.05, 0.0), (kante, GLUT, 0.03, 1.0)):
                m.sheet([(a, k * h) for a, h in form], (x, -0.62, z), farbe, thick=dick, turn=(0, 0, 90), bone=b, glow=gl)


# ------------------------------------------------------------------ Liss
def doppelsichel(m):
    for s, side in ((-1, 'R'), (1, 'L')):
        x, z = s * 0.24, 0.68
        m.tube([(x, 0.1, z), (x, -0.16, z)], 0.025, '#3b2c46', seg=7, bone='waffe' + side)
        n = 11
        bogen = [(0.36 * math.cos(a) * 1.0, 0.36 * math.sin(a)) for a in (math.radians(-70 + 150 * i / (n - 1)) for i in range(n))]
        innen = [(0.27 * math.cos(a) - 0.045, 0.31 * math.sin(a)) for a in (math.radians(76 - 140 * i / (n - 1)) for i in range(n))]
        for i in range(n - 1):                                                                       # Klinge als Streifen, Schneide leuchtet
            o0, o1, i0, i1 = bogen[i], bogen[i + 1], innen[n - 1 - i], innen[n - 2 - i]
            mitte0 = tuple((p + q) / 2 for p, q in zip(o0, i0)); mitte1 = tuple((p + q) / 2 for p, q in zip(o1, i1))
            for q, farbe, g in (((i0, mitte0, mitte1, i1), '#dfe9f2', 0.0), ((mitte0, o0, o1, mitte1), '#6ff7e6', 0.85)):
                pts = [(x + (0.014 if up else -0.014), -0.02 - p[0], z + p[1]) for up in (0, 1) for p in q]
                m.add(pts, [(0, 1, 2), (0, 2, 3), (6, 5, 4), (7, 6, 4), (0, 4, 5), (0, 5, 1), (2, 6, 7), (2, 7, 3), (1, 5, 6), (1, 6, 2)], farbe, bone='waffe' + side, glow=g, flat=True)


def sternenspeer(m):
    x, z, b, gold, licht = -0.24, 0.68, 'waffeR', '#e3b356', '#6ff7e6'
    m.tube([(x, 0.78, z), (x, 0.0, z), (x, -1.12, z)], [0.02, 0.026, 0.024], '#f3ecdf', seg=8, bone=b)
    for y in (0.12, -0.12, -0.3):
        m.lathe([(0.026, 0.03), (0.04, 0), (0.026, -0.03)], (x, y, z), gold, seg=9, turn=(90, 0, 0), bone=b)
    m.crystal((x, 0.76, z), 0.035, 0.2, gold, seg=4, turn=(-90, 0, 0), bone=b)
    m.crystal((x, -1.1, z), 0.085, 0.62, licht, seg=4, turn=(90, 0, 0), tip=0.6, base=0.12, bone=b, glow=0.9)             # Spitze
    for w in (0, 90, 180, 270):                                                                    # Sternzacken dahinter
        a = math.radians(w); m.tube([(x, -1.08, z), (x + 0.14 * math.cos(a), -1.14, z + 0.14 * math.sin(a)), (x + 0.24 * math.cos(a), -1.3, z + 0.24 * math.sin(a))], [0.036, 0.03, 0.006], gold, seg=6, bone=b)
    for s in (-1, 1):
        m.sheet([(-0.04, 0), (0.04, 0), (0.05, -0.26), (0, -0.36), (-0.04, -0.24)], (x + 0.03 * s, -1.0, z), '#e2475b', thick=0.014, turn=(0, 14 * s, 90), bone=b)


def federbogen(m):
    x, z, b, gold = 0.24, 0.68, 'waffeL', '#e3b356'
    m.tube([(x, -0.03, z - 0.13), (x, -0.06, z), (x, -0.03, z + 0.13)], [0.032, 0.038, 0.032], '#3b2c46', seg=8, bone=b)
    for s in (-1, 1):
        m.tube([(x, -0.03, z + 0.12 * s), (x, -0.13, z + 0.32 * s), (x, -0.06, z + 0.55 * s), (x, 0.13, z + 0.74 * s), (x, 0.08, z + 0.84 * s)], [0.034, 0.036, 0.028, 0.018, 0.006], '#f3ecdf', seg=8, bone=b)
        for i, (y, h, l) in enumerate(((-0.12, 0.3, 0.2), (-0.09, 0.44, 0.24), (-0.02, 0.58, 0.22))):                    # Schwungfedern an den Wurfarmen
            m.sheet([(0, 0), (0.05, 0.05 * s), (l * 0.75, 0.03 * s), (l, -0.02 * s), (l * 0.6, -0.05 * s)], (x, y, z + h * s), '#1f6d7c' if i % 2 else '#7fd6cf', thick=0.016, turn=(0, 0, -90), bone=b)
        m.tube([(x, 0.13, z + 0.73 * s), (x, 0.13, z)], 0.007, '#6ff7e6', seg=5, bone=b, glow=1)
    m.ball((x, -0.1, z), 0.04, '#6ff7e6', seg=9, rings=6, bone=b, glow=1); m.lathe([(0.04, 0.02), (0.05, 0), (0.04, -0.02)], (x, -0.05, z + 0.12), gold, seg=9, bone=b); m.lathe([(0.04, 0.02), (0.05, 0), (0.04, -0.02)], (x, -0.05, z - 0.12), gold, seg=9, bone=b)
    m.tube([(0.1, 0.16, 1.0), (-0.1, 0.19, 1.26)], [0.06, 0.075], '#3b2c46', seg=9, bone='brust')                       # Köcher
    for i in range(4):
        m.tube([(-0.09 - 0.012 * i, 0.17 + 0.025 * (i % 2), 1.24), (-0.14 - 0.02 * i, 0.19 + 0.03 * (i % 2), 1.42)], [0.012, 0.022], '#6ff7e6', seg=5, bone='brust', glow=0.8)


# ------------------------------------------------------------------ Oona
def sporenstab(m):  # der Stab zeigt nach vorn; die Haltung stellt ihn auf
    x, z = -0.25, 0.51
    m.tube([(x, 0.52, z), (x + 0.02, 0.1, z), (x - 0.015, -0.4, z + 0.01), (x + 0.02, -0.82, z), (x, -0.98, z + 0.05)], [0.022, 0.03, 0.028, 0.035, 0.022], '#7a5434', seg=8, bone='waffeR')
    for k in range(4):
        a = math.pi / 2 * k + 0.4
        dx, dz = math.cos(a), math.sin(a)
        m.tube([(x, -0.86, z), (x + 0.13 * dx, -0.98, z + 0.13 * dz), (x + 0.10 * dx, -1.14, z + 0.10 * dz), (x + 0.02 * dx, -1.2, z + 0.02 * dz)], [0.022, 0.024, 0.016, 0.006], '#8fbf4d', seg=6, bone='waffeR')
    m.ball((x, -1.03, z), 0.095, '#d8ff72', seg=12, rings=8, bone='waffeR', glow=1)


def dornenpeitsche(m):
    x, z, b = -0.25, 0.51, 'waffeR'
    m.tube([(x, 0.2, z), (x, -0.24, z)], [0.036, 0.03], '#7a5434', seg=8, bone=b); m.ball((x, 0.21, z), 0.05, '#c5f36b', seg=8, rings=6, bone=b, glow=0.9)
    n, weg = 15, []
    for i in range(n):                                                                             # Ranke schwingt in weiten Bögen aus
        f = i / (n - 1); weg.append((x + 0.17 * math.sin(f * 8.5) * (0.3 + f), -0.22 - 1.35 * f, z + 0.14 * math.sin(f * 5 + 0.6) * f))
    m.tube(weg, [0.036 - 0.026 * i / (n - 1) for i in range(n)], '#4f8a34', seg=8, bone=b, top='#a8e05a')
    for i in range(1, n - 1):
        p, w = weg[i], i * 140
        m.crystal(p, 0.022, 0.13 - 0.004 * i, '#e8ffb0', seg=4, turn=(0, w, 0), bone=b)
        if i % 3 == 1:
            m.ball((p[0] + 0.05 * math.cos(w), p[1], p[2] + 0.05 * math.sin(w)), (0.06, 0.035, 0.022), '#93c45a', seg=7, rings=5, turn=(0, w, 20), bone=b)
    m.ball(weg[-1], 0.055, '#ff8ab8', seg=9, rings=6, bone=b, glow=0.9)


def bienenkorb(m):
    x, z, b, honig = -0.25, 0.51, 'waffeR', '#e8a62e'
    m.tube([(x, 0.5, z), (x + 0.015, 0.05, z), (x, -0.5, z), (x, -0.72, z)], [0.022, 0.03, 0.03, 0.04], '#7a5434', seg=8, bone=b)
    for i, (r, y) in enumerate(((0.12, 0.0), (0.185, -0.09), (0.205, -0.18), (0.18, -0.27), (0.13, -0.355), (0.07, -0.42))):   # geflochtene Ringe
        m.lathe([(0, 0.05), (r * 0.8, 0.05), (r, 0), (r * 0.8, -0.05), (0, -0.05)], (x, -0.76 + y, z), honig if i % 2 else '#c8842a', seg=16, turn=(90, 0, 0), bone=b, top='#ffd878')
    m.lathe([(0, 0.014), (0.055, 0.014), (0.07, 0)], (x, -0.92, z + 0.19), '#fff0a0', seg=12, bone=b, glow=1)
    for i, (dx, dy, dz) in enumerate(((0.26, -0.86, 0.12), (-0.24, -1.02, 0.16), (0.1, -1.2, 0.24), (-0.16, -0.72, -0.2))):   # Bienen
        c = (x + dx, dy, z + dz); m.ball(c, (0.03, 0.045, 0.03), '#ffd84d', seg=7, rings=5, bone=b, glow=0.9)
        for s in (-1, 1):
            m.ball((c[0] + 0.03 * s, c[1], c[2] + 0.035), (0.032, 0.018, 0.006), '#ffffff', seg=6, rings=4, turn=(0, -24 * s, 0), bone=b, glow=0.4)


# ------------------------------------------------------------------ Tikk
KUPFER, DUNKEL, GOLD, BLAU = '#c4683a', '#35323f', '#d9a441', '#58d8ff'
AX, AY = -0.4, -0.02


def spulenkanone(m):  # der Schuss hebt den Arm
    m.lathe([(0.09, 0.12), (0.135, 0.09), (0.14, -0.1), (0.115, -0.14)], (AX, AY, 0.62), KUPFER, seg=14, bone='waffeR', top='#e78f57')
    m.lathe([(0.07, 0.0), (0.075, -0.16), (0.11, -0.2), (0.115, -0.25), (0.08, -0.26)], (AX, AY, 0.50), DUNKEL, seg=14, bone='waffeR')
    m.lathe([(0.145, 0.02), (0.158, 0), (0.145, -0.02)], (AX, AY, 0.62), GOLD, seg=14, bone='waffeR')
    m.lathe([(0.085, 0.0), (0.0, -0.002)], (AX, AY, 0.243), BLAU, seg=14, bone='waffeR', glow=1)
    for k in range(3):
        m.lathe([(0.075, 0.014), (0.092, 0), (0.075, -0.014)], (AX, AY, 0.46 - 0.045 * k), BLAU, seg=12, bone='waffeR', glow=0.9)


def dampfwerfer(m):
    b, glut = 'waffeR', '#ff8a24'
    m.lathe([(0.1, 0.14), (0.165, 0.1), (0.175, -0.08), (0.12, -0.15)], (AX, AY, 0.62), KUPFER, seg=16, bone=b, top='#e78f57')                  # Kessel
    for dz in (0.07, -0.06):
        m.lathe([(0.168, 0.018), (0.186, 0), (0.168, -0.018)], (AX, AY, 0.62 + dz), GOLD, seg=16, bone=b)
    m.lathe([(0.03, 0.02), (0.075, 0.02), (0.08, 0), (0.07, -0.03)], (AX, AY - 0.17, 0.62), GOLD, seg=12, turn=(90, 0, 0), bone=b); m.ball((AX, AY - 0.185, 0.62), (0.055, 0.02, 0.055), glut, seg=10, rings=5, bone=b, glow=1)
    m.lathe([(0.085, 0.0), (0.08, -0.1), (0.1, -0.16), (0.19, -0.3), (0.2, -0.33), (0.17, -0.33), (0.09, -0.18)], (AX, AY, 0.49), DUNKEL, seg=16, bone=b, top='#5a5468')   # Trichter
    m.lathe([(0.15, 0.0), (0.0, 0.05)], (AX, AY, 0.18), glut, seg=14, bone=b, glow=1)
    for k in range(4):
        a = math.pi / 2 * k + 0.78; dx, dy = math.cos(a), math.sin(a)
        m.tube([(AX + 0.15 * dx, AY + 0.15 * dy, 0.56), (AX + 0.17 * dx, AY + 0.17 * dy, 0.42), (AX + 0.12 * dx, AY + 0.12 * dy, 0.32)], 0.02, GOLD, seg=6, bone=b)
    m.tube([(AX - 0.1, AY + 0.1, 0.7), (AX - 0.15, AY + 0.15, 0.84)], [0.03, 0.04], DUNKEL, seg=8, bone=b)                                   # Schlot


def schienengewehr(m):
    b = 'waffeR'
    m.lathe([(0.09, 0.12), (0.13, 0.09), (0.135, -0.1), (0.1, -0.14)], (AX, AY, 0.62), KUPFER, seg=14, bone=b, top='#e78f57')
    m.slab((AX, AY, 0.42), (0.2, 0.17, 0.2), DUNKEL, bone=b, top='#5a5468')
    for s in (-1, 1):                                                                              # zwei Schienen, dazwischen das Licht
        m.slab((AX + 0.075 * s, AY, 0.02), (0.05, 0.12, 0.78), GOLD, bone=b); m.slab((AX + 0.075 * s, AY, -0.38), (0.07, 0.15, 0.09), DUNKEL, bone=b)
    m.tube([(AX, AY, 0.4), (AX, AY, -0.36)], 0.028, BLAU, seg=8, bone=b, glow=1)
    for k in range(4):
        m.lathe([(0.125, 0.018), (0.145, 0), (0.125, -0.018)], (AX, AY, 0.26 - 0.17 * k), KUPFER if k % 2 else BLAU, seg=14, bone=b, glow=0.0 if k % 2 else 0.9)
    m.tube([(AX, AY + 0.13, 0.5), (AX, AY + 0.13, 0.2)], 0.035, DUNKEL, seg=8, bone=b); m.ball((AX, AY + 0.13, 0.19), 0.034, BLAU, seg=8, rings=5, bone=b, glow=1)   # Zielrohr


# ------------------------------------------------------------------ eigene Schläge, wo die des Körpers nicht passen
def kreisen(arme):
    """Kettenstern: der Oberkörper dreht sich einmal ganz herum."""
    def fn(t):
        k, w = keys(t, (0, 0.0), (0.18, 1.0), (0.82, 1.0), (1, 0.0)), keys(t, (0, 0.0), (0.12, -30.0), (0.88, 360.0), (1, 360.0))
        p = arme(((-84 * k - 10, 30 * k, 0), (-8, 0, 0), (92 * k, 0, 0)), ((-20, -70 * k - 14, 0), (-24, 0, 0), (0, 0, 0)))
        p.update({'brust': (6 * k, 0, w), 'kopf': (-6 * k, 0, 0), 'huefte': {'p': (0, 0, -0.07 * k)}, 'obeinL': (-14 * k, 0, 12 * k), 'ubeinL': (20 * k, 0, 0), 'obeinR': (10 * k, 0, -12 * k), 'ubeinR': (16 * k, 0, 0)})
        return p
    return {f'attack{i}': (0.5, False, fn) for i in (1, 2, 3)}


def stoss(arme):
    """Sternenspeer: ausholen, dann mit gestrecktem Arm nach vorn."""
    def fn(t):
        a = keys(t, (0, 0.0), (0.24, -1.0), (0.44, 1.0), (0.66, 1.0), (1, 0.0)); u, d = max(0, -a), max(0, a)
        p = arme(((46 * u - 82 * d - 8, 14 * (1 - d), 0), (-96 * u - 6 * d - 30 * (1 - u - d), 0, 0), (50 * u + 88 * d + 10, 0, 0)), ((-40 * u + 34 * d, -22, 0), (-40, 0, 0), (0, 0, 0)))
        p.update({'brust': (12 * d, 0, -34 * u + 30 * d), 'kopf': (-6, 0, 30 * u - 26 * d), 'huefte': {'p': (0, 0.06 * u - 0.14 * d, -0.09 * d)}, 'obeinL': (-46 * d, 0, 4), 'ubeinL': (44 * d, 0, 0), 'obeinR': (38 * d, 0, -4), 'ubeinR': (12, 0, 0), 'schweif': (30 * d, 0, 0)})
        return p
    return {f'attack{i}': (0.36, False, fn) for i in (1, 2, 3)}


def bogenschuss(arme):
    """Federbogen: links zielen, rechts die Sehne ziehen und loslassen."""
    def fn(t):
        z, k = keys(t, (0, 0.2), (0.3, 1.0), (0.36, 0.0), (1, 0.0)), keys(t, (0, 0.5), (0.15, 1.0), (0.8, 1.0), (1, 0.4))
        p = arme(((-84 * k + 14 * z, 26 * z, 0), (-20 - 100 * z, 0, 30 * z), (0, 0, 0)), ((-88 * k, -10, 0), (-2, 0, 0), (88 * k, 0, 0)))
        p.update({'brust': (2, 0, -26 * k), 'kopf': (-2, 0, 24 * k), 'obeinL': (-16 * k, 0, 6), 'ubeinL': (14 * k, 0, 0), 'obeinR': (18 * k, 0, -8), 'ubeinR': (10 * k, 0, 0)})
        return p
    return {f'attack{i}': (0.34, False, fn) for i in (1, 2, 3)}


# Reihenfolge wie in game/js/daten/waffen.js: (Waffe, eigene Schläge oder None)
WAFFEN = {
    'bram': [(gluthammer, None), (kettenstern, kreisen), (zwillingsaexte, None)],
    'liss': [(doppelsichel, None), (sternenspeer, stoss), (federbogen, bogenschuss)],
    'oona': [(sporenstab, None), (dornenpeitsche, None), (bienenkorb, None)],
    'tikk': [(spulenkanone, None), (dampfwerfer, None), (schienengewehr, None)],
}
