"""Bewuchs und Felsen aller Welten. Laub und Gras sind fast weiß: Ihre Farbe bekommen sie im Spiel je Welt (daten/welten.js, farben)."""
import math

import numpy as np

from formen import Modell

STAMM = '#6a5560'


def laub(m, mitte, r, n, seed, blatt=0.3, unten=0.42, oben=1.0):
    """Flauschige Krone: ein dunkler Kern und viele einzelne Blätter, deren Licht dem der ganzen Kugel folgt."""
    rng = np.random.default_rng(seed)
    r = np.broadcast_to(np.asarray(r, float), 3)
    mitte = np.asarray(mitte, float)
    m.ball(mitte, r * 0.9, '#a2a2a2', seg=12, rings=8, shade=0.5)
    pts, nrm, col, tris = [], [], [], []
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n
        a = i * 2.399963 + rng.uniform(-0.25, 0.25)
        k = math.sqrt(max(0, 1 - z * z))
        d = np.array([k * math.cos(a), k * math.sin(a), z])
        quer = np.cross(d, rng.normal(size=3)); quer /= np.linalg.norm(quer)
        hoch = np.cross(d, quer)
        # Blatt steht schräg ab, die Spitze zeigt nach außen
        spitze = hoch * 0.93 + d * 0.36
        s = blatt * rng.uniform(0.75, 1.25)
        fuss = mitte + d * r * rng.uniform(0.88, 0.97)
        ecken = [fuss, fuss + quer * s * 0.5 + spitze * s * 0.55, fuss + spitze * s * 1.15, fuss - quer * s * 0.5 + spitze * s * 0.55]
        f = np.cross(ecken[1] - ecken[0], ecken[2] - ecken[0])
        if f @ d < 0:
            ecken = [ecken[0], ecken[3], ecken[2], ecken[1]]
        hell = unten + (oben - unten) * (0.5 + 0.5 * z) ** 0.8 + rng.uniform(-0.07, 0.07)
        b = len(pts)
        pts += ecken; nrm += [d] * 4
        col += [[hell * 0.82] * 3 + [1], [hell] * 3 + [1], [min(1, hell * 1.12)] * 3 + [1], [hell] * 3 + [1]]
        tris += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    m.v.append(np.array(pts)); m.n.append(np.array(nrm)); m.c.append(np.clip(np.array(col), 0, 1)); m.f.append(np.array(tris) + m.count)
    m.w += [(0, 0, 1.0, 0.0)] * len(pts)
    m.count += len(pts)


def laubbaum():
    """Breite Krone auf kurzem Stamm."""
    m = Modell('laubbaum')
    m.tube([(0, 0, 0), (0.12, 0.05, 0.8), (-0.05, 0, 1.7), (0.05, 0, 2.5)], [0.36, 0.24, 0.2, 0.12], STAMM, seg=7)
    for a in (0.3, 2.3, 4.4):
        m.tube([(0.15 * math.cos(a), 0.15 * math.sin(a), 0.25), (0.65 * math.cos(a), 0.65 * math.sin(a), -0.04)], [0.16, 0.05], STAMM, seg=5)
    laub(m, (0, 0, 2.75), (1.8, 1.65, 1.3), 420, 1, 0.36)
    laub(m, (-0.85, 0.45, 3.4), (1.05, 1.0, 0.85), 170, 2, 0.32, unten=0.6)
    return m


def laubbaum2():
    """Hoher Baum aus gestapelten Kronen."""
    m = Modell('laubbaum2')
    m.tube([(0, 0, 0), (0.06, 0, 1.4), (0, 0, 3.6)], [0.28, 0.18, 0.08], STAMM, seg=7)
    laub(m, (0.1, 0, 1.95), (1.3, 1.25, 0.85), 230, 5, 0.32)
    laub(m, (-0.05, 0, 3.0), (1.02, 1.0, 0.8), 170, 6, 0.3, unten=0.52)
    laub(m, (0.05, 0, 3.95), (0.66, 0.66, 0.66), 100, 7, 0.27, unten=0.62)
    return m


def strauch():
    m = Modell('strauch')
    laub(m, (0, 0, 0.42), (0.78, 0.72, 0.6), 170, 11, 0.22)
    laub(m, (0.72, -0.22, 0.28), (0.48, 0.46, 0.4), 80, 12, 0.18)
    laub(m, (-0.55, 0.4, 0.3), (0.5, 0.5, 0.42), 80, 13, 0.18)
    return m


def findling():
    """Großer Fels mit wenigen, weiten Flächen."""
    m = Modell('findling')
    m.rock((0, 0, 0.62), (1.35, 1.1, 1.25), '#8d8d95', seed=74, seg=7, rings=4, rough=0.13, top='#d6d6da', shade=0.3)
    m.rock((1.15, -0.5, 0.25), (0.62, 0.55, 0.5), '#84848c', seed=75, seg=6, rings=4, rough=0.14, top='#c4c4ca', shade=0.3)
    return m


def findling2():
    m = Modell('findling2')
    m.rock((0, 0, 0.9), (1.0, 0.95, 1.55), '#8d8d95', seed=81, seg=7, rings=5, rough=0.12, top='#d6d6da', shade=0.3)
    m.rock((-0.95, 0.25, 0.4), (0.75, 0.7, 0.8), '#84848c', seed=82, seg=6, rings=4, rough=0.14, top='#c8c8ce', shade=0.3)
    return m


def halme(m, n, breit, hoch, seed, dicke):
    rng = np.random.default_rng(seed)
    pts, col, tris = [], [], []
    for i in range(n):
        a, d = rng.uniform(0, math.tau), breit * math.sqrt((i + 0.5) / n)
        x, y = d * math.cos(a), d * math.sin(a)
        h, w, dreh = hoch * rng.uniform(0.7, 1.15), dicke * rng.uniform(0.8, 1.2), rng.uniform(-0.5, 0.5)
        neig = rng.uniform(-0.16, 0.16, 2)
        q = np.array([math.cos(dreh), math.sin(dreh), 0]) * w
        fuss = np.array([x, y, 0.0])
        b = len(pts)
        # Halm als schmales Dreieck, zur Kamera (von -y) gewandt
        pts += [fuss - q, fuss + q, fuss + [neig[0], neig[1], h]]
        hell = rng.uniform(0.86, 1.0)
        col += [[0.5 * hell] * 3 + [1]] * 2 + [[hell] * 3 + [1]]
        tris += [(b, b + 1, b + 2)]
    m.v.append(np.array(pts)); m.n.append(np.tile([0, 0, 1.0], (len(pts), 1))); m.c.append(np.array(col)); m.f.append(np.array(tris) + m.count)
    m.w += [(0, 0, 1.0, 0.0)] * len(pts)
    m.count += len(pts)


def halmbund():
    """Büschel für die dichten Grasfelder."""
    m = Modell('halmbund')
    halme(m, 10, 0.34, 0.8, 21, 0.105)
    return m


def stachelkraut():
    """Einzelne Pflanze mit spitzen Blättern."""
    m = Modell('stachelkraut')
    rng = np.random.default_rng(31)
    for i in range(11):
        a, l = i * 2.4, 0.62 + 0.4 * rng.random()
        flach = 0.25 + 0.75 * (i / 11)
        sp = np.array([math.cos(a) * l * (1.1 - flach * 0.8), math.sin(a) * l * (1.1 - flach * 0.8), l * (0.35 + flach)])
        q = np.array([-math.sin(a), math.cos(a), 0]) * 0.1
        mitte = sp * 0.45
        pts = [(0, 0, 0), tuple(mitte + q), tuple(sp), tuple(mitte - q)]
        m.add(pts, [(0, 1, 2), (0, 2, 3), (0, 2, 1), (0, 3, 2)], '#8f8f8f', top='#ffffff', flat=True, shade=0.1)
    return m


ALLE = [laubbaum, laubbaum2, strauch, findling, findling2, halmbund, stachelkraut]
