"""Welt und Gegenstände: Pflanzen, Felsen, Gebäude, Brücke, Beute und Geschosse. Ohne Knochen."""
import math

import numpy as np

from formen import Modell, rot


def kreis(n, r, versatz=0.0):
    return [(r * math.cos(2 * math.pi * i / n + versatz), r * math.sin(2 * math.pi * i / n + versatz)) for i in range(n)]


# ------------------------------------------------------------------ Glimmerwald
def baum_rund():
    m = Modell('baum_rund')
    m.tube([(0, 0, 0), (0.1, 0.05, 0.9), (-0.08, 0, 1.8), (0.05, 0.05, 2.7)], [0.36, 0.23, 0.2, 0.14], '#5b4358', seg=8)
    for x, y in kreis(5, 0.5, 0.4):
        m.tube([(x * 0.35, y * 0.35, 0.3), (x, y, 0.08), (x * 1.5, y * 1.5, -0.05)], [0.17, 0.11, 0.03], '#5b4358', seg=6)
    m.tube([(-0.05, 0, 1.7), (-0.6, 0.1, 2.3)], [0.12, 0.07], '#5b4358', seg=6)
    for i, (x, y, z, r) in enumerate(((0, 0, 3.3, 1.15), (-0.85, 0.15, 2.85, 0.75), (0.8, -0.25, 2.95, 0.8), (0.15, 0.75, 2.9, 0.8), (0.1, -0.7, 2.75, 0.7))):
        m.rock((x, y, z), (r, r, r * 0.78), '#1f6f6a', seed=30 + i, seg=9, rings=6, rough=0.09, top='#58c79a', shade=0.35)
    for i, (x, y, z) in enumerate(((0.75, -0.85, 2.7), (-0.9, -0.5, 2.6), (0.2, -1.15, 2.45), (1.2, 0.2, 2.6), (-0.4, -0.9, 3.3))):
        m.ball((x, y, z), 0.09, '#ffe27a', seg=7, rings=5, glow=1)
    return m


def baum_hoch():
    m = Modell('baum_hoch')
    m.tube([(0, 0, 0), (0.03, 0, 1.4), (0, 0, 3.4)], [0.26, 0.17, 0.05], '#4b3a52', seg=7)
    for i, (z, r, h) in enumerate(((0.9, 1.15, 1.2), (1.75, 0.92, 1.1), (2.55, 0.68, 1.0), (3.25, 0.42, 0.9))):
        m.lathe([(0, h), (r * 0.45, h * 0.45), (r, 0), (r * 0.6, 0.06), (0, 0.15)], (0, 0, z), '#1b5a66', seg=9, flat=True, top='#4fc0a4', wave=lambda a, k, i=i: 1 + 0.13 * math.cos(a * 4.5 + i * 2 + k))
    return m


def leuchtpilz():
    m = Modell('leuchtpilz')
    for x, y, s, f in ((0, 0, 1.0, '#e0507a'), (0.62, -0.3, 0.6, '#ff8a5c'), (-0.5, -0.38, 0.45, '#e0507a'), (0.1, 0.55, 0.52, '#ff8a5c')):
        m.tube([(x, y, 0), (x + 0.05 * s, y, 0.7 * s), (x, y, 1.45 * s)], [0.2 * s, 0.13 * s, 0.15 * s], '#e9dcc6', seg=8)
        m.lathe([(0, 0.55), (0.32, 0.48), (0.62, 0.24), (0.78, 0.0), (0.7, -0.07)], (x, y, 1.4 * s), f, seg=14, top='#ffc3a0') if s == 1 else \
            m.lathe([(r * s, z * s) for r, z in ((0, 0.55), (0.32, 0.48), (0.62, 0.24), (0.78, 0.0), (0.7, -0.07))], (x, y, 1.4 * s), f, seg=12, top='#ffc3a0')
        m.lathe([(0.7 * s, -0.07 * s), (0.14 * s, 0.05 * s)], (x, y, 1.4 * s), '#7dfff0', seg=12, glow=0.95)
        for a in (0.4, 2.0, 3.4, 5.0):
            m.ball((x + 0.5 * s * math.cos(a), y + 0.5 * s * math.sin(a), (1.4 + 0.35) * s), (0.09 * s, 0.09 * s, 0.05 * s), '#fff3c4', seg=7, rings=4, glow=0.8)
    return m


def busch():
    m = Modell('busch')
    for i, (x, y, r) in enumerate(((0, 0, 0.5), (0.45, 0.1, 0.36), (-0.42, -0.05, 0.38), (0.1, -0.4, 0.32))):
        m.rock((x, y, r * 0.55), (r, r, r * 0.8), '#23706a', seed=50 + i, seg=8, rings=5, rough=0.12, top='#69cf96', shade=0.35)
    for x, y, z in ((0.2, -0.55, 0.42), (-0.4, -0.3, 0.55), (0.55, -0.1, 0.5)):
        m.ball((x, y, z), 0.06, '#ff7ab0', seg=6, rings=4, glow=0.8)
    return m


def fels():
    m = Modell('fels')
    m.rock((0, 0, 0.45), (0.85, 0.7, 0.68), '#5c6780', seed=61, seg=8, rings=5, rough=0.13, top='#97a5bd')
    m.rock((0.75, -0.35, 0.22), (0.42, 0.38, 0.34), '#5c6780', seed=62, seg=7, rings=4, rough=0.14, top='#97a5bd')
    m.rock((-0.7, 0.3, 0.18), (0.36, 0.4, 0.28), '#505a72', seed=63, seg=7, rings=4, rough=0.14, top='#8896b0')
    return m


def steinwand(m, x0, x1, hoehen, y=0.0, d=0.5, seed=1, farbe='#6a7288', hell='#a3aec4'):
    """Gemauerte Wand aus unregelmäßigen Quadern; hoehen: Lagen je Spalte."""
    rng = np.random.default_rng(seed)
    w = (x1 - x0) / len(hoehen)
    for i, n in enumerate(hoehen):
        for k in range(n):
            off = 0.12 * (k % 2)
            m.slab((x0 + w * (i + 0.5) + off - 0.06, y + rng.uniform(-0.03, 0.03), 0.2 + 0.4 * k), (w * 0.96, d * rng.uniform(0.92, 1.08), 0.385), farbe, turn=(0, rng.uniform(-1.5, 1.5), rng.uniform(-3, 3)), top=hell if k == n - 1 else None)


def huette():
    """Rundes Pilzhaus mit leuchtenden Fenstern."""
    m = Modell('huette')
    m.lathe([(1.35, 2.0), (1.42, 1.2), (1.55, 0.3), (1.65, 0)], (0, 0, 0), '#cdb793', seg=18, top='#f0dfba')
    m.lathe([(1.68, 0.36), (1.72, 0.2), (1.76, 0)], (0, 0, 0), '#6a7288', seg=14, flat=True)
    m.lathe([(0, 2.1), (0.5, 1.95), (1.3, 1.35), (2.05, 0.45), (2.3, 0), (2.1, -0.16)], (0, 0, 1.95), '#a63a45', seg=22, top='#ef7e55')
    m.lathe([(2.1, -0.16), (1.3, 0.08)], (0, 0, 1.95), '#f0dfba', seg=22)
    for a, z, r in ((-1.9, 0.75, 0.3), (-1.1, 0.45, 0.24), (-0.4, 0.95, 0.28), (0.6, 0.6, 0.3), (1.7, 0.9, 0.27), (2.8, 0.5, 0.28), (3.6, 1.0, 0.25), (-1.5, 1.45, 0.2)):
        rr = 2.12 - 0.92 * z * 0.9
        m.ball((rr * math.cos(a), rr * math.sin(a), 1.95 + z), (r, r, r * 0.45), '#ffe9b8', seg=9, rings=5)
    m.ball((0, -1.5, 0.78), (0.44, 0.16, 0.76), '#5b3a2c', box=0.7, seg=12, rings=8)
    m.tube([(-0.52, -1.52, 0), (-0.5, -1.53, 1.05), (0, -1.5, 1.62), (0.5, -1.53, 1.05), (0.52, -1.52, 0)], 0.09, '#8a5f44', seg=6)
    m.ball((0.26, -1.67, 0.75), 0.05, '#ffd766', seg=6, rings=4, glow=0.6)
    for a in (-0.72, -2.42, 0.6, 2.5):
        x, y = 1.42 * math.cos(a), 1.42 * math.sin(a)
        m.ball((x, y, 1.25), (0.3, 0.3, 0.32), '#8a5f44', seg=10, rings=7)
        m.ball((x * 1.06, y * 1.06, 1.25), (0.26, 0.26, 0.26), '#ffd566', seg=10, rings=7, glow=1)
    m.slab((0.95, 0.4, 3.55), (0.4, 0.4, 1.1), '#6a7288', top='#a3aec4')
    return m


def turmruine():
    m = Modell('turmruine')
    rng = np.random.default_rng(7)
    for k in range(9):
        n = 11
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * (k % 2)) / n
            if k > 4 + 2.5 * math.cos(a - 1.2) + rng.uniform(0, 1.4):
                continue
            if k < 4 and abs(a - 1.5 * math.pi) < 0.34:
                continue
            m.slab((1.45 * math.cos(a), 1.45 * math.sin(a), 0.25 + 0.5 * k), (0.84, 0.5, 0.48), '#6a7288', turn=(0, 0, math.degrees(a) + 90 + rng.uniform(-3, 3)), top='#a9b4ca' if rng.random() < 0.35 else '#7f89a1')
    m.lathe([(0, 0.02), (1.3, 0.02)], (0, 0, 0), '#2a3040', seg=14)
    for x, y, z, r in ((1.9, -0.9, 0.2, 0.34), (-1.8, -1.0, 0.16, 0.28), (0.9, -1.95, 0.14, 0.24)):
        m.rock((x, y, z), r, '#6a7288', seed=int(r * 100), seg=7, rings=4, top='#a3aec4')
    for a in (0.2, 1.0, 2.2, 3.0, 4.0):
        m.tube([(1.72 * math.cos(a), 1.72 * math.sin(a), 0), (1.74 * math.cos(a + 0.15), 1.74 * math.sin(a + 0.15), 1.1), (1.7 * math.cos(a), 1.7 * math.sin(a), 1.9)], [0.07, 0.055, 0.02], '#3f9a6c', seg=5)
        m.ball((1.76 * math.cos(a + 0.12), 1.76 * math.sin(a + 0.12), 1.0), (0.17, 0.17, 0.2), '#58c79a', seg=7, rings=5)
    return m


def bogen():
    m = Modell('bogen')
    for s in (-1, 1):
        steinwand(m, s * 1.7 - 0.45, s * 1.7 + 0.45, [6], seed=20 + s, d=0.8)
    n = 9
    for i in range(n):
        a = math.pi * i / (n - 1)
        m.slab((1.7 * math.cos(a), 0, 2.4 + 1.45 * math.sin(a)), (0.6, 0.72, 0.62), '#6a7288', turn=(0, 90 - math.degrees(a), 0), top='#9aa6bd')
    m.crystal((0, -0.4, 3.7), 0.16, 0.5, '#ffd766', seg=5, glow=0.95)
    m.rock((2.5, -0.5, 0.2), 0.36, '#6a7288', seed=4, top='#a3aec4')
    return m


def mauer():
    m = Modell('mauer')
    steinwand(m, -2.0, 2.0, [3, 4, 3, 2, 1], seed=31)
    m.rock((1.9, -0.6, 0.18), 0.3, '#6a7288', seed=5, top='#a3aec4')
    m.ball((-1.2, -0.28, 1.45), (0.5, 0.2, 0.16), '#58c79a', seg=8, rings=5)
    return m


def laterne():
    """Splitterlaterne: Wegmarke mit einem Sonnensplitter."""
    m = Modell('laterne')
    m.slab((0, 0, 0.14), (0.55, 0.55, 0.28), '#5a617a', taper=0.8, top='#98a3bc')
    m.tube([(0, 0, 0.2), (0.03, 0, 1.2), (0, 0, 2.0), (0.22, 0, 2.35), (0.52, 0, 2.3)], [0.085, 0.07, 0.065, 0.055, 0.03], '#4a3b4e', seg=7)
    m.tube([(0.5, 0, 2.3), (0.5, 0, 2.12)], 0.016, '#2c2430', seg=4)
    m.crystal((0.5, 0, 1.6), 0.15, 0.52, '#ffca55', seg=5, glow=1)
    m.lathe([(0.05, 0.07), (0.17, 0.0), (0.15, -0.03)], (0.5, 0, 2.08), '#4a3b4e', seg=8)
    return m


def grasbueschel():
    m = Modell('grasbueschel')
    rng = np.random.default_rng(3)
    for i in range(7):
        a = 2 * math.pi * i / 7 + rng.uniform(-0.3, 0.3)
        x, y = 0.1 * math.cos(a), 0.1 * math.sin(a)
        h = rng.uniform(0.26, 0.46); lx, ly = 0.17 * math.cos(a), 0.17 * math.sin(a)
        q = (-0.032 * math.sin(a), 0.032 * math.cos(a))
        pts = [(x - q[0], y - q[1], 0), (x + q[0], y + q[1], 0), (x + lx * 0.5 + q[0] * 0.7, y + ly * 0.5 + q[1] * 0.7, h * 0.6), (x + lx * 0.5 - q[0] * 0.7, y + ly * 0.5 - q[1] * 0.7, h * 0.6), (x + lx, y + ly, h)]
        m.add(pts, [(0, 1, 2), (0, 2, 3), (3, 2, 4)], '#2a7f6e', top='#8fe0a0', shade=0)
    return m


def blume():
    m = Modell('blume')
    for x, y, h in ((0, 0, 0.5), (0.2, 0.08, 0.36), (-0.15, 0.12, 0.4)):
        m.tube([(x, y, 0), (x * 1.2, y * 1.2, h)], [0.018, 0.012], '#3f9a6c', seg=4)
        for px, py in kreis(5, 0.075):
            m.ball((x * 1.2 + px, y * 1.2 + py, h), (0.055, 0.055, 0.02), '#9fd8ff', seg=6, rings=3, glow=0.5)
        m.ball((x * 1.2, y * 1.2, h + 0.015), 0.04, '#fff2a8', seg=6, rings=4, glow=1)
    return m


# ------------------------------------------------------------------ Aschegrund
def baum_tot():
    m = Modell('baum_tot')
    c = '#2f2730'
    m.tube([(0, 0, 0), (0.12, 0, 0.9), (-0.1, 0.05, 1.8), (0.15, 0, 2.7), (0.5, 0.05, 3.3)], [0.34, 0.22, 0.18, 0.12, 0.02], c, seg=7, top='#5c4b56')
    for pts in ([(0, 0, 1.5), (-0.6, 0.1, 2.1), (-0.8, 0, 2.8)], [(0.05, 0, 2.2), (0.7, -0.2, 2.5), (1.15, -0.15, 3.0)], [(-0.6, 0.1, 2.1), (-1.1, 0.2, 2.25)], [(0.0, 0, 1.2), (0.45, 0.35, 1.8), (0.5, 0.6, 2.4)]):
        m.tube(pts, [0.12, 0.075, 0.015][:len(pts)], c, seg=6, top='#5c4b56')
    for x, y in kreis(4, 0.45, 0.8):
        m.tube([(x * 0.4, y * 0.4, 0.25), (x, y, 0.06), (x * 1.6, y * 1.6, -0.05)], [0.15, 0.09, 0.02], c, seg=5)
    for a, z in ((-1.5, 0.7), (-1.2, 1.3), (-1.8, 1.8)):
        m.slab((0.2 * math.cos(a), 0.2 * math.sin(a) + 0.0, z), (0.045, 0.06, 0.4), '#ff7a2a', turn=(0, 14, math.degrees(a) + 90), glow=1)
    return m


def basalt():
    m = Modell('basalt')
    rng = np.random.default_rng(9)
    for x, y, h in ((0, 0, 2.6), (0.62, 0.1, 1.9), (-0.6, 0.15, 2.1), (0.3, -0.52, 1.3), (-0.32, -0.5, 1.55), (0.95, -0.42, 0.7), (-0.95, -0.35, 0.8), (0.1, 0.6, 1.8)):
        m.lathe([(0, h), (0.31, h), (0.345, h - 0.05), (0.345, 0)], (x, y, 0), '#38333f', seg=6, flat=True, turn=(0, 0, 12), top='#6d6674', wave=lambda a, i: 1)
        if rng.random() < 0.6:
            m.lathe([(0.36, 0.05), (0.36, 0.0)], (x, y, h * rng.uniform(0.3, 0.7)), '#ff7a2a', seg=6, turn=(0, 0, 12), glow=1)
    return m


def schmiede():
    m = Modell('schmiede')
    steinwand(m, -1.9, 1.9, [5, 5, 5, 5, 5], y=0.95, seed=41, farbe='#4d4550', hell='#7f7380')
    for s in (-1, 1):
        for y in (0.5, 0.0, -0.5):
            for k in range(5):
                m.slab((s * 1.75, y + 0.08 * (k % 2), 0.2 + 0.4 * k), (0.46, 0.5, 0.385), '#4d4550', top='#7f7380' if k == 4 else None)
    m.slab((0, 0.95, 0.03), (3.8, 0.4, 0.06), '#2a242c')
    for s in (-1, 1):                                                                           # Dach
        m.slab((s * 1.15, 0.1, 2.75), (2.75, 2.7, 0.2), '#6e3336', turn=(0, s * 32, 0), top='#a8534a')
        for y in (-1.0, -0.35, 0.3, 0.95):
            m.slab((s * 1.17, y, 2.88), (2.75, 0.14, 0.1), '#8a4240', turn=(0, s * 32, 0))
    m.slab((0, 0.1, 3.42), (0.36, 2.8, 0.22), '#3a2c30')
    for s in (-1, 1):
        m.tube([(s * 1.75, -1.05, 0), (s * 1.75, -1.05, 2.15)], 0.12, '#5a4038', seg=6)
    m.slab((1.1, 0.9, 3.4), (0.75, 0.75, 2.2), '#4d4550', top='#7f7380'); m.slab((1.1, 0.9, 4.5), (0.95, 0.95, 0.25), '#38323a')
    m.slab((1.1, 0.9, 4.63), (0.55, 0.55, 0.05), '#ff8a2a', glow=1)
    m.ball((-0.6, 0.6, 0.62), (0.72, 0.45, 0.65), '#38323a', box=0.6, seg=12, rings=8)
    m.ball((-0.6, 0.2, 0.58), (0.44, 0.14, 0.38), '#ff8a2a', box=0.8, seg=12, rings=7, glow=1)
    m.slab((0.75, -0.35, 0.2), (0.4, 0.4, 0.4), '#5a4038'); m.slab((0.75, -0.35, 0.52), (0.72, 0.32, 0.24), '#59607a', top='#99a2bd'); m.crystal((0.4, -0.35, 0.54), 0.1, 0.4, '#59607a', seg=4, turn=(0, -90, 0))
    return m


def lavaschlot():
    m = Modell('lavaschlot')
    m.lathe([(0.42, 1.15), (0.58, 1.1), (0.8, 0.6), (1.2, 0.0)], (0, 0, 0), '#332c36', seg=10, flat=True, top='#5d5260', wave=lambda a, i: 1 + 0.08 * math.sin(a * 3 + i))
    m.lathe([(0, 1.02), (0.45, 1.05)], (0, 0, 0), '#ffa03a', seg=10, glow=1)
    for a in (-1.6, -0.6, 0.8, 2.4, 3.6):
        m.tube([(0.52 * math.cos(a), 0.52 * math.sin(a), 1.12), (0.75 * math.cos(a), 0.75 * math.sin(a), 0.68), (1.02 * math.cos(a + 0.12), 1.02 * math.sin(a + 0.12), 0.26), (1.3 * math.cos(a), 1.3 * math.sin(a), 0.02)], [0.07, 0.075, 0.07, 0.1], '#ff7a2a', seg=5, glow=1)
    return m


def rippen():
    m = Modell('rippen')
    for i in range(5):
        y = -1.3 + 0.65 * i
        h = 1.7 - 0.16 * abs(i - 2) ** 1.5
        for s in (-1, 1):
            m.tube([(s * 0.12, y, 0.1), (s * 0.95, y, 0.55 * h), (s * 0.85, y - 0.05, h), (s * 0.28, y - 0.12, h * 1.18)], [0.12, 0.11, 0.085, 0.02], '#cfc3ad', seg=6, top='#efe7d4')
    for i in range(9):
        m.ball((0, -1.5 + 0.38 * i, 0.12), (0.17, 0.15, 0.14), '#cfc3ad', box=0.7, seg=8, rings=5)
    return m


# ------------------------------------------------------------------ Sternenbruch
def kristallgruppe():
    m = Modell('kristallgruppe')
    for x, y, r, h, tx, ty, f in ((0, 0, 0.36, 2.5, 0, 0, '#7f6cf0'), (0.45, -0.1, 0.25, 1.7, 0, 22, '#6fb4ff'), (-0.42, 0.05, 0.27, 1.9, 0, -20, '#a878f5'), (0.1, -0.4, 0.2, 1.2, 24, 6, '#6fb4ff'), (0, 0.42, 0.22, 1.5, -20, 0, '#7f6cf0'), (-0.4, -0.4, 0.15, 0.8, 26, -26, '#c9a8ff')):
        m.crystal((x, y, -0.1), r, h, f, seg=6, turn=(tx, ty, 0), top='#e4dcff', glow=0.35)
    m.rock((0.6, -0.55, 0.12), 0.25, '#6b6488', seed=71, top='#a9a2c8'); m.rock((-0.75, -0.2, 0.1), 0.22, '#6b6488', seed=72, top='#a9a2c8')
    return m


def kristallbaum():
    m = Modell('kristallbaum')
    m.tube([(0, 0, 0), (0.08, 0, 1.0), (-0.05, 0, 2.1)], [0.26, 0.17, 0.12], '#5a5278', seg=7, top='#8f86b8')
    for pts in ([(0, 0, 1.3), (0.55, 0.1, 1.9), (0.9, 0.1, 2.5)], [(0, 0, 1.6), (-0.55, -0.1, 2.1), (-0.85, 0, 2.7)], [(0, 0, 1.9), (0.05, -0.4, 2.5)], [(0, 0, 1.8), (0.0, 0.45, 2.45)]):
        m.tube(pts, [0.1, 0.07, 0.04][:len(pts)], '#5a5278', seg=6, top='#8f86b8')
    for i, (x, y, z, r) in enumerate(((0, 0, 2.7, 0.62), (0.95, 0.1, 2.75, 0.46), (-0.9, 0, 2.9, 0.48), (0.05, -0.5, 2.6, 0.42), (0, 0.55, 2.65, 0.42))):
        m.rock((x, y, z), (r, r, r * 1.05), '#d45fae', seed=80 + i, seg=6, rings=4, rough=0.1, top='#ffc4e6', glow=0.2)
    return m


def monolith():
    m = Modell('monolith')
    m.slab((0, 0, 1.6), (0.95, 0.5, 3.2), '#4c4a6b', turn=(0, 4, 8), taper=0.72, top='#8a87b4')
    for i, z in enumerate((0.8, 1.35, 1.9, 2.45)):
        w = 0.34 - 0.03 * i
        m.slab((0.05 + 0.03 * i, -0.27 + 0.02 * i, z), (w, 0.03, 0.06), '#8ff0ff', turn=(0, 4, 8), glow=1)
        m.slab((0.05 + 0.03 * i + (0.1 if i % 2 else -0.1), -0.27 + 0.02 * i, z + 0.15), (0.06, 0.03, 0.26), '#8ff0ff', turn=(0, 4, 8), glow=1)
    m.rock((0.7, -0.3, 0.14), 0.27, '#5f5c82', seed=91, top='#a9a2c8'); m.rock((-0.65, 0.1, 0.12), 0.24, '#5f5c82', seed=92, top='#a9a2c8')
    return m


def saeule(m, x, y, h, bruch=False):
    m.slab((x, y, 0.42), (0.72, 0.72, 0.26), '#8f8ab0', top='#c9c4e4')
    m.lathe([(0.25 if bruch else 0.27, h), (0.3, 0.52)], (x, y, 0), '#a8a3c8', seg=10, flat=True, top='#dcd8f0')
    if bruch:
        m.crystal((x, y, h - 0.12), 0.24, 0.3, '#a8a3c8', seg=5)
    else:
        m.slab((x, y, h + 0.1), (0.7, 0.7, 0.24), '#8f8ab0', top='#dcd8f0')


def tempel():
    m = Modell('tempel')
    m.slab((0, 0, 0.1), (5.0, 3.6, 0.2), '#77729a', top='#aaa5cc'); m.slab((0, 0, 0.24), (4.6, 3.2, 0.14), '#8f8ab0', top='#c0bbde')
    for x in (-1.85, -0.62, 0.62, 1.85):
        saeule(m, x, 1.15, 3.0)
        saeule(m, x, -1.15, 3.0 if x < 1 and x != -0.62 else (1.5 if x > 1 else 2.0), bruch=x > 1 or x == -0.62)
    m.slab((0, 1.15, 3.4), (4.7, 0.85, 0.38), '#8f8ab0', top='#c9c4e4')
    m.slab((-1.75, 0, 3.4), (0.8, 3.1, 0.38), '#8f8ab0', top='#c9c4e4')
    for s in (-1, 1):
        m.slab((s * 1.12, 1.15, 3.98), (2.55, 0.85, 0.26), '#8f8ab0', turn=(0, s * 21, 0), top='#dcd8f0')
    m.crystal((0, 0.2, 0.7), 0.32, 1.35, '#ffd766', seg=6, glow=0.95); m.slab((0, 0.2, 0.45), (0.9, 0.9, 0.36), '#8f8ab0', taper=0.8, top='#c9c4e4')
    m.slab((1.6, -2.2, 0.25), (1.3, 0.5, 0.45), '#8f8ab0', turn=(8, 12, 30), top='#c9c4e4')
    return m


def sternwarte():
    m = Modell('sternwarte')
    m.lathe([(1.5, 2.1), (1.55, 1.9), (1.45, 1.8), (1.55, 0.3), (1.8, 0.25), (1.85, 0)], (0, 0, 0), '#8f8ab0', seg=14, flat=True, top='#c9c4e4')
    m.lathe([(0, 1.35), (0.7, 1.2), (1.2, 0.8), (1.48, 0.2), (1.5, 0)], (0, 0, 2.08), '#3e3a78', seg=16, top='#7a74d0')
    m.lathe([(1.56, 0.06), (1.62, 0.0), (1.56, -0.06)], (0, 0, 2.12), '#e8c66a', seg=18)
    d = rot(38, 0, 20) @ np.array([0, 0, 1])
    a, z = np.array([0, -0.4, 2.7]), 2.0
    m.tube([a, a + d * z * 0.55, a + d * z], [0.26, 0.24, 0.32], '#e8c66a', seg=12)
    m.ball(a + d * (z + 0.1), 0.25, '#8ff0ff', seg=10, rings=6, glow=1)
    m.ball((0, -1.5, 0.7), (0.4, 0.14, 0.72), '#2c2850', box=0.7, seg=12, rings=8)
    for w in (-0.75, -2.4, 0.5, 2.6):
        m.ball((1.48 * math.cos(w), 1.48 * math.sin(w), 1.2), (0.2, 0.2, 0.3), '#ffd766', seg=9, rings=6, glow=1)
    return m


def schwebestein():
    m = Modell('schwebestein')
    m.lathe([(0, 0.24), (0.7, 0.22), (0.86, 0.05), (0.62, -0.45), (0.25, -1.05), (0, -1.35)], (0, 0, 2.0), '#5f5c82', seg=8, flat=True, top='#a9a2c8', wave=lambda a, i: 1 + 0.1 * math.sin(a * 3 + i * 2))
    m.ball((0, 0, 2.22), (0.72, 0.72, 0.08), '#6fcfae', seg=10, rings=5)
    m.crystal((0.15, 0, 2.2), 0.13, 0.7, '#ff9be0', seg=5, glow=0.8); m.crystal((-0.2, 0.15, 2.2), 0.09, 0.42, '#8ff0ff', seg=5, glow=0.8)
    return m


# ------------------------------------------------------------------ überall
def bruecke():
    """Holzbrücke entlang y, 8 m lang, 3,4 m breit. Lauffläche liegt auf z = 0,06."""
    m = Modell('bruecke')
    rng = np.random.default_rng(5)
    for i in range(20):
        y = -3.8 + 0.4 * i
        m.slab((rng.uniform(-0.05, 0.05), y, 0.0), (3.4, 0.36, 0.12), '#7d5a43', turn=(0, rng.uniform(-0.6, 0.6), rng.uniform(-1.5, 1.5)), top='#a87e5c' if i % 3 else '#936b4d')
    for s in (-1, 1):
        m.slab((s * 1.45, 0, -0.16), (0.26, 8.1, 0.24), '#4d372c')
        for y in (-3.9, -1.3, 1.3, 3.9):
            m.slab((s * 1.72, y, 0.1), (0.24, 0.24, 1.9), '#5a4134', top='#8a644a')
            m.ball((s * 1.72, y, 1.1), 0.13, '#ffca55', seg=8, rings=6, glow=0.9)
        for a, b in ((-3.9, -1.3), (-1.3, 1.3), (1.3, 3.9)):
            m.tube([(s * 1.72, a, 0.88), (s * 1.72, (a + b) / 2, 0.68), (s * 1.72, b, 0.88)], 0.055, '#b39468', seg=5)
    return m


def altar():
    """Sonnenaltar: hier wird im Kampf ein Splitter erweckt."""
    m = Modell('altar')
    m.lathe([(0, 0.16), (1.7, 0.16), (1.8, 0.1), (1.9, 0)], (0, 0, 0), '#6a7288', seg=12, flat=True, top='#a9b4ca')
    m.lathe([(0, 0.36), (1.05, 0.36), (1.15, 0.3), (1.2, 0.14)], (0, 0, 0), '#7c86a0', seg=12, flat=True, top='#bcc6da')
    m.lathe([(1.45, 0.175), (1.32, 0.175)], (0, 0, 0), '#ffca55', seg=24, glow=0.9)
    m.slab((0, 0, 0.7), (0.7, 0.7, 0.75), '#6a7288', taper=0.72, top='#bcc6da')
    for x, y in kreis(4, 1.5, math.pi / 4):
        m.tube([(x, y, 0.1), (x * 1.08, y * 1.08, 0.9), (x * 0.82, y * 0.82, 1.55)], [0.17, 0.13, 0.03], '#6a7288', seg=6, top='#bcc6da')
    return m


def truhe():
    m = Modell('truhe')
    m.slab((0, 0, 0.28), (0.95, 0.62, 0.52), '#7a4a32', taper=1.04, top='#a06a45')
    m.lathe([(0.32, 0.47), (0.32, -0.47)], (0, 0, 0.55), '#8f5a3c', seg=14, turn=(0, 90, 0), top='#c98a55')
    for x in (-0.36, 0.0, 0.36):
        m.lathe([(0.345, 0.05), (0.345, -0.05)], (x, 0, 0.55), '#e8b84a', seg=14, turn=(0, 90, 0)); m.slab((x, 0, 0.28), (0.1, 0.67, 0.55), '#e8b84a')
    m.ball((0, -0.36, 0.5), (0.13, 0.05, 0.14), '#fff0a0', seg=9, rings=6, glow=1)
    return m


# ------------------------------------------------------------------ Beute und Geschosse
def edelstein():
    return Modell('edelstein').crystal((0, 0, 0), 0.15, 0.46, '#ffffff', seg=5, glow=0.7)


def herz():
    m = Modell('herz')
    m.ball((-0.11, 0, 0.36), (0.15, 0.1, 0.15), '#ff4668', seg=9, rings=7, glow=0.6); m.ball((0.11, 0, 0.36), (0.15, 0.1, 0.15), '#ff4668', seg=9, rings=7, glow=0.6)
    return m.crystal((0, 0, 0.0), 0.225, 0.62, '#ff4668', seg=8, tip=0.62, base=0.1, glow=0.6)


def magnet():
    m = Modell('magnet')
    m.tube([(-0.2, 0, 0.62), (-0.2, 0, 0.35), (-0.12, 0, 0.17), (0.0, 0, 0.12), (0.12, 0, 0.17), (0.2, 0, 0.35), (0.2, 0, 0.62)], 0.075, '#ff5470', seg=8, glow=0.5)
    for s in (-1, 1):
        m.tube([(s * 0.2, 0, 0.55), (s * 0.2, 0, 0.68)], 0.08, '#eef6ff', seg=8, glow=0.7)
    return m


def muenze():
    m = Modell('muenze')
    m.lathe([(0, 0.035), (0.17, 0.035), (0.2, 0.0), (0.17, -0.035), (0, -0.035)], (0, 0, 0.25), '#ffc23d', seg=14, turn=(90, 0, 0), glow=0.45)
    return m.crystal((0, -0.05, 0.14), 0.07, 0.22, '#fff3b0', seg=4, glow=0.9)


def splitter():
    """Schlanker Lichtsplitter, zeigt nach vorn (-y)."""
    return Modell('splitter').crystal((0, 0.2, 0), 0.09, 0.62, '#ffffff', seg=5, turn=(90, 0, 0), glow=0.85)


def kugel():
    return Modell('kugel').ball((0, 0, 0), 0.2, '#ffffff', seg=12, rings=8, glow=0.9)


def sichel():
    m = Modell('sichel')
    n = 13
    pts, tris = [], []
    for i in range(n):
        a = math.radians(-105 + 210 * i / (n - 1)); q = math.sin(math.pi * i / (n - 1))
        for r, z in ((0.55, 0), (0.55 - 0.24 * q, 0.035 * q), (0.55 - 0.24 * q, -0.035 * q)):
            pts.append((r * math.cos(a), r * math.sin(a), z))
        if i:
            o, p = 3 * i, 3 * (i - 1)
            tris += [(p, o, o + 1), (p, o + 1, p + 1), (p, p + 2, o + 2), (p, o + 2, o), (p + 1, o + 1, o + 2), (p + 1, o + 2, p + 2)]
    m.add(pts, tris, '#ffffff', glow=0.75, flat=True)
    return m


def meteor():
    m = Modell('meteor')
    m.rock((0, 0, 0), 0.62, '#40303a', seed=101, seg=8, rings=6, rough=0.16, top='#6d4c50')
    m.rock((0, 0, 0), 0.585, '#ff8a2a', seed=102, seg=8, rings=6, rough=0.13, glow=1)
    return m


def mine():
    m = Modell('mine')
    m.lathe([(0, 0.12), (0.2, 0.11), (0.3, 0.04), (0.32, 0)], (0, 0, 0), '#4a4460', seg=9, flat=True, top='#8f86b8')
    for x, y in kreis(5, 0.17):
        m.crystal((x, y, 0.06), 0.06, 0.24, '#ff74d8', seg=4, turn=(-y * 160, x * 160, 0), glow=0.9)
    return m.crystal((0, 0, 0.06), 0.1, 0.46, '#ff9be6', seg=5, glow=1)


def dorn():
    m = Modell('dorn')
    for x, y, h, tx, ty in ((0, 0, 1.5, 0, 6), (0.24, 0.06, 1.0, 0, 22), (-0.22, 0.04, 1.05, 4, -20), (0.04, -0.2, 0.85, 22, 0)):
        d = rot(tx, ty, 0)
        m.tube([np.array((x, y, -0.2)), np.array((x, y, 0)) + d @ np.array((0.06, 0, h * 0.5)), np.array((x, y, 0)) + d @ np.array((-0.02, 0, h))], [0.14, 0.1, 0.01], '#2f7a45', seg=6, top='#c8ff7a')
    return m


def irrlicht():
    m = Modell('irrlicht')
    m.lathe([(0, 0.55), (0.05, 0.42), (0.14, 0.22), (0.19, 0.04), (0.16, -0.1), (0.07, -0.18), (0, -0.19)], (0, 0, 0), '#bfe4ff', seg=11, glow=0.85)
    for s in (-1, 1):
        m.ball((s * 0.065, -0.165, 0.05), (0.03, 0.02, 0.045), '#1c2a52', seg=7, rings=5)
    return m


def waldherz():
    """Riesenblüte aus Oonas großer Fähigkeit."""
    m = Modell('waldherz')
    m.tube([(0, 0, -0.1), (0.1, 0, 0.8), (0, 0, 1.7)], [0.32, 0.2, 0.22], '#3f7038', seg=9, top='#93c45a')
    for i, (x, y) in enumerate(kreis(6, 1.0)):
        m.tube([(x * 0.2, y * 0.2, 0.2), (x * 0.8, y * 0.8, 0.42), (x * 1.5, y * 1.5, 0.05)], [0.16, 0.12, 0.03], '#3f7038', seg=6, top='#93c45a')
    for ring, (n, r, z, neig, f) in enumerate(((7, 0.72, 1.85, 58, '#ff7aa8'), (6, 0.45, 2.05, 32, '#ffb0c8'))):
        for i in range(n):
            a = 360 * i / n + ring * 25
            c = rot(0, 0, a) @ np.array((r, 0, 0))
            m.ball((c[0], c[1], z), (0.13, 0.32, 0.52), f, seg=9, rings=6, turn=(0, neig, a), top='#ffe6ee')
    m.ball((0, 0, 2.05), (0.34, 0.34, 0.3), '#ffe27a', seg=12, rings=8, glow=1)
    return m


def wurfhammer():
    """Brams Wurfhammer, dreht sich flach um seine Mitte."""
    m = Modell('wurfhammer')
    m.tube([(0, 0.55, 0), (0, -0.3, 0)], 0.055, '#7a4a2c', seg=7)
    m.slab((0, -0.42, 0), (0.78, 0.36, 0.36), '#59607a', top='#a9b4cf')
    for s in (-1, 1):
        m.slab((s * 0.36, -0.42, 0), (0.14, 0.42, 0.42), '#ff8a2e', glow=0.85)
    return m


def feder():
    """Klingenfeder, zeigt nach vorn (-y)."""
    m = Modell('feder')
    m.sheet([(0, -0.62), (0.13, -0.2), (0.12, 0.25), (0, 0.5), (-0.12, 0.25), (-0.13, -0.2)], (0, 0, 0), '#ffffff', thick=0.05, turn=(90, 0, 0), glow=0.7)
    m.tube([(0, 0.62, 0), (0, -0.5, 0)], [0.03, 0.012], '#ffffff', seg=5, glow=1)
    return m


def turm():
    """Tikks Geschützturm: drei Beine, Messingkopf, Lauf nach vorn (-y)."""
    m = Modell('turm')
    for x, y in kreis(3, 0.42, 0.5):
        m.tube([(x * 0.2, y * 0.2, 0.62), (x, y, 0.3), (x * 1.15, y * 1.15, 0)], [0.07, 0.06, 0.08], '#6b5a48', seg=6)
    m.lathe([(0, 1.12), (0.2, 1.08), (0.32, 0.9), (0.34, 0.7), (0.22, 0.56), (0, 0.54)], (0, 0, 0), '#c98f3e', seg=12, top='#ffd98a')
    m.tube([(0, -0.2, 0.84), (0, -0.72, 0.86)], [0.13, 0.1], '#59607a', seg=9)
    m.ball((0, -0.78, 0.86), 0.1, '#7fe4ff', seg=9, rings=6, glow=1)
    m.ball((0, 0.05, 1.15), 0.09, '#7fe4ff', seg=8, rings=5, glow=0.9)
    return m


def zahnrad():
    """Rollendes Sägezahnrad, liegt flach und dreht sich um die Hochachse."""
    m = Modell('zahnrad')
    m.lathe([(0.12, 0.06), (0.42, 0.06), (0.42, -0.06), (0.12, -0.06), (0.12, 0.06)], (0, 0, 0), '#c98f3e', seg=20, flat=True, top='#ffd98a')
    for i in range(10):
        a = 36 * i; d = rot(0, 0, a) @ np.array((0.49, 0, 0))
        m.slab(tuple(d), (0.2, 0.13, 0.1), '#e8b35a', turn=(0, 0, a + 14))
    m.lathe([(0.0, 0.09), (0.13, 0.08), (0.13, -0.08), (0, -0.09)], (0, 0, 0), '#7fe4ff', seg=10, glow=1)
    return m


ALLE = [baum_rund, baum_hoch, leuchtpilz, busch, fels, huette, turmruine, bogen, mauer, laterne, grasbueschel, blume,
        baum_tot, basalt, schmiede, lavaschlot, rippen, kristallgruppe, kristallbaum, monolith, tempel, sternwarte, schwebestein,
        bruecke, altar, truhe, edelstein, herz, magnet, muenze, splitter, kugel, sichel, meteor, mine, dorn, irrlicht, waldherz,
        wurfhammer, feder, turm, zahnrad]
