"""Skelett ohne Umwege: Jeder Knochen ist ein Drehpunkt mit Achsen wie die Welt.

Eine Pose ist {knochen: (rx, ry, rz)} in Grad oder {knochen: {'r': .., 'p': verschiebung, 's': skalierung}}.
Merkhilfe (Figur blickt nach -y): Drehung um x negativ = Arm/Bein nach vorn, positiv = nach hinten bzw. Kopf nicken.
"""
import math

import numpy as np

from formen import rot

FPS = 30


def pose_matrices(bones, pose):
    """3x4-Matrizen je Knochen im Modellraum (Ruhelage = Einheitsmatrix)."""
    index = {b[0]: i for i, b in enumerate(bones)}
    out = np.zeros((len(bones), 4, 4))
    for i, (name, parent, head) in enumerate(bones):
        p = pose.get(name, (0, 0, 0))
        if not isinstance(p, dict):
            p = {'r': p}
        h = np.array(head, float)
        m = np.eye(4)
        m[:3, :3] = rot(*p.get('r', (0, 0, 0))) @ np.diag(np.broadcast_to(p.get('s', 1.0), 3))
        m[:3, 3] = h - m[:3, :3] @ h + np.array(p.get('p', (0, 0, 0)), float)
        out[i] = out[index[parent]] @ m if parent else m
    return out


def sample(bones, clip):
    """Tastet eine Bewegung ab. clip = (sekunden, schleife, funktion(t in 0..1) -> pose)."""
    seconds, loop, fn = clip
    n = max(2, round(seconds * FPS))
    ts = [i / n if loop else i / (n - 1) for i in range(n)]
    return np.array([pose_matrices(bones, fn(t)) for t in ts])


# ------------------------------------------------------------------ Zeitkurven
def sin(t, phase=0.0):
    return math.sin(2 * math.pi * (t + phase))


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def keys(t, *stops):
    """Wert zwischen Stützstellen (zeit, wert), weich ein- und ausgeblendet. Werte: Zahl oder Tripel."""
    if t <= stops[0][0]:
        return stops[0][1]
    for (t0, a), (t1, b) in zip(stops, stops[1:]):
        if t <= t1:
            k = ease((t - t0) / (t1 - t0))
            if isinstance(a, tuple):
                return tuple(x + (y - x) * k for x, y in zip(a, b))
            return a + (b - a) * k
    return stops[-1][1]
