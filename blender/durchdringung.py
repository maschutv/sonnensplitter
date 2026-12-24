"""Prüft, ob Brams Hammerkopf in einer Bewegung im eigenen Körper steckt.

Aufruf: python blender/durchdringung.py   (braucht nur numpy; endet mit Fehler, wenn etwas zu tief steckt)
Gemessen wird je Bild, wie tief der tiefste Körperpunkt im Quader des Hammerkopfs liegt.
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from helden import bram  # noqa: E402
from skelett import sample  # noqa: E402

ERLAUBT = 0.02  # Meter; so viel verdeckt schon der Umriss


def tiefen(m):
    """{bewegung: [(tiefe, knochen) je Bild]}"""
    v, _, _, w, _ = m.arrays()
    waffe = m.index['waffeR']
    h = np.hstack([v, np.ones((len(v), 1))])
    k = w[:, :2].astype(int)
    kopf = v[(k[:, 0] == waffe) & (v[:, 1] < -0.7)]
    kopf = kopf[np.abs(kopf[:, 0] - np.median(kopf[:, 0])) > 0.1]  # ohne Stielende
    lo, hi = kopf.min(0), kopf.max(0)
    koerper = k[:, 0] != waffe
    namen = [b[0] for b in m.bones]
    aus = {}
    for clip, c in m.clips.items():
        reihe = []
        for mats in sample(m.bones, c):
            p = sum(np.einsum('nij,nj->ni', mats[k[:, j]], h) * w[:, 2 + j:3 + j] for j in (0, 1))[koerper]
            q = (np.linalg.inv(mats[waffe]) @ p.T).T[:, :3]          # Körper aus Sicht des Hammers
            t = np.minimum(q - lo, hi - q).min(1)
            i = int(t.argmax())
            reihe.append((round(float(t[i]), 3), namen[k[koerper][i, 0]]))
        aus[clip] = reihe
    return aus


if __name__ == '__main__':
    schlecht = False
    for clip, reihe in tiefen(bram()).items():
        t, wo = max(reihe)
        n = sum(x > ERLAUBT for x, _ in reihe)
        schlecht |= n > 0
        print(f'{clip:8} tiefste Stelle {max(0, t) * 100:4.0f} cm ({wo}), {n} von {len(reihe)} Bildern zu tief')
    sys.exit(1 if schlecht else 0)
