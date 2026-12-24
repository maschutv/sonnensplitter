"""Grundformen für alle Modelle: Kugeln, Schläuche, Drehkörper, Kristalle.

Koordinaten wie in Blender: z oben, Figuren blicken nach -y, ihre rechte Hand liegt bei -x. Einheit: Meter.
Farben sind Hexwerte; `glow` (0..1) legt fest, wie stark eine Fläche selbst leuchtet.
"""
import math

import numpy as np


def hex_lin(h):
    """#rrggbb -> lineare Farbwerte."""
    h = h.lstrip('#')
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def rot(rx=0, ry=0, rz=0):
    """Drehmatrix aus Winkeln in Grad (Reihenfolge x, y, z)."""
    a, b, c = (math.radians(v) for v in (rx, ry, rz))
    mx = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    my = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    mz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return mz @ my @ mx


class Modell:
    """Sammelt Teile (Punkte, Dreiecke, Farbe, Leuchten, Knochengewichte) zu einem Netz."""

    def __init__(self, name, bones=None, clips=None):
        self.name = name
        self.bones = bones or [('root', None, (0, 0, 0))]
        self.clips = clips or {}
        self.index = {b[0]: i for i, b in enumerate(self.bones)}
        self.v, self.n, self.c, self.w, self.f = [], [], [], [], []
        self.count = 0

    # -------------------------------------------------------------- Kern
    def add(self, pts, tris, color, bone='root', glow=0.0, top=None, flat=False, shade=0.22):
        """Fügt ein Teil hinzu. `top`: zweite Farbe für den oberen Rand (Verlauf nach Höhe).
        `bone`: Name oder Funktion(punkt) -> [(name, gewicht), ...]."""
        pts = np.asarray(pts, float)
        tris = np.asarray(tris, int)
        if flat:  # eigene Punkte je Dreieck ergeben harte Kanten
            pts = pts[tris.reshape(-1)]
            tris = np.arange(len(pts)).reshape(-1, 3)
        fn = np.cross(pts[tris[:, 1]] - pts[tris[:, 0]], pts[tris[:, 2]] - pts[tris[:, 0]])
        keep = np.linalg.norm(fn, axis=1) > 1e-10
        tris, fn = tris[keep], fn[keep]
        nrm = np.zeros_like(pts)
        for k in range(3):
            np.add.at(nrm, tris[:, k], fn)
        # Punkte am selben Ort teilen sich die Normale (Naht von Schläuchen und Kugeln)
        if not flat:
            _, inv = np.unique(np.round(pts, 5), axis=0, return_inverse=True)
            inv = inv.reshape(-1)
            summe = np.zeros((inv.max() + 1, 3))
            np.add.at(summe, inv, nrm)
            nrm = summe[inv]
        nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)

        base = hex_lin(color)
        col = np.tile(base, (len(pts), 1))
        if top:
            z = pts[:, 2]
            t = ((z - z.min()) / max(z.max() - z.min(), 1e-6))[:, None]
            col = col * (1 - t) + hex_lin(top) * t
        if glow < 0.5:  # gemalte Schattierung: nach oben heller, nach unten dunkler
            col = col * (1 + shade * nrm[:, 2:3])
        alpha = np.full((len(pts), 1), 1 - glow)
        self.v.append(pts); self.n.append(nrm); self.c.append(np.hstack([np.clip(col, 0, 1), alpha]))
        self.f.append(tris + self.count)
        for p in pts:
            ws = bone(p) if callable(bone) else [(bone, 1.0)]
            ws = sorted(ws, key=lambda x: -x[1])[:2]
            if len(ws) == 1:
                ws.append((ws[0][0], 0.0))
            s = ws[0][1] + ws[1][1]
            self.w.append((self.index[ws[0][0]], self.index[ws[1][0]], ws[0][1] / s, ws[1][1] / s))
        self.count += len(pts)
        return self

    # -------------------------------------------------------------- Formen
    def ball(self, center, r, color, seg=14, rings=9, box=1.0, turn=None, warp=None, **kw):
        """Ellipsoid; box < 1 macht es kantiger (Quader mit runden Kanten)."""
        r = np.broadcast_to(np.asarray(r, float), 3)
        p = lambda c: math.copysign(abs(c) ** box, c)  # noqa: E731
        pts = []
        for i in range(rings + 1):
            th = math.pi * i / rings
            for j in range(seg):
                ph = 2 * math.pi * (j + (0.5 if box < 1 else 0)) / seg
                pts.append((r[0] * p(math.sin(th)) * p(math.cos(ph)), r[1] * p(math.sin(th)) * p(math.sin(ph)), r[2] * p(math.cos(th))))
        pts = np.array(pts)
        if warp:
            pts = np.array([warp(q) for q in pts])
        if turn is not None:
            pts = pts @ rot(*turn).T
        return self.add(pts + np.asarray(center, float), self._grid(rings, seg), color, **kw)

    def lathe(self, profile, center, color, seg=16, squash=(1, 1), turn=None, wave=None, **kw):
        """Drehkörper aus [(radius, höhe), ...] von oben nach unten. wave(winkel, i) verändert den Radius."""
        pts = []
        for i, (r, z) in enumerate(profile):
            for j in range(seg):
                a = 2 * math.pi * j / seg
                k = r * (wave(a, i) if wave else 1)
                pts.append((k * math.cos(a) * squash[0], k * math.sin(a) * squash[1], z))
        pts = np.array(pts)
        if turn is not None:
            pts = pts @ rot(*turn).T
        return self.add(pts + np.asarray(center, float), self._grid(len(profile) - 1, seg), color, **kw)

    def tube(self, path, radii, color, seg=8, bones=None, flatten=1.0, **kw):
        """Schlauch entlang einer Punktfolge. bones: ein Knochen je Punkt (dazwischen wird weich gemischt)."""
        path = np.asarray(path, float)
        n = len(path)
        radii = [radii] * n if np.isscalar(radii) else list(radii)
        rings, ring_bone = [], []
        ref = np.array([1.0, 0, 0])
        for i in range(n):
            d = path[min(i + 1, n - 1)] - path[max(i - 1, 0)]
            d = d / max(np.linalg.norm(d), 1e-9)
            if abs(d @ ref) > 0.95:
                ref = np.array([0, 1.0, 0])
            u = ref - d * (d @ ref); u /= np.linalg.norm(u)
            w = np.cross(d, u); ref = u
            caps = [(radii[i], 0.0)]
            if i == 0:
                caps = [(0.0, -radii[i] * 0.8), (radii[i] * 0.7, -radii[i] * 0.5), (radii[i], 0.0)]
            if i == n - 1:
                caps = caps + [(radii[i] * 0.7, radii[i] * 0.5), (0.0, radii[i] * 0.8)]
            for r, off in caps:
                rings.append([path[i] + d * off + (u * math.cos(a) + w * math.sin(a) * flatten) * r
                              for a in (2 * math.pi * j / seg for j in range(seg))])
                ring_bone.append(i)
        pts = np.array(rings).reshape(-1, 3)
        if bones:
            kw['bone'] = self._along(path, bones)
        tris = self._grid(len(rings) - 1, seg)[:, ::-1]
        return self.add(pts, tris, color, **kw)

    def crystal(self, center, r, h, color, seg=6, turn=None, tip=0.45, base=0.35, **kw):
        """Kantiger Kristall; h ist die Gesamthöhe, sein unteres Ende liegt bei center."""
        prof = [(0, h), (r, h * (1 - tip)), (r * 0.8, h * base * 0.5), (0, 0)]
        kw.setdefault('flat', True)
        return self.lathe(prof, center, color, seg=seg, turn=turn, **kw)

    def slab(self, center, size, color, turn=None, taper=1.0, **kw):
        """Quader mit harten Kanten; taper verjüngt ihn nach oben. center ist die Mitte."""
        x, y, z = (s / 2 for s in size)
        t = taper
        pts = np.array([(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x * t, -y * t, z), (x * t, -y * t, z), (x * t, y * t, z), (-x * t, y * t, z)])
        if turn is not None:
            pts = pts @ rot(*turn).T
        tris = [(0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7), (0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7)]
        kw.setdefault('flat', True)
        return self.add(pts + np.asarray(center, float), tris, color, **kw)

    def rock(self, center, r, color, seed=1, seg=7, rings=5, rough=0.22, **kw):
        """Unregelmäßiger, kantiger Stein."""
        rng = np.random.default_rng(seed)
        noise = {}

        def warp(q):
            k = tuple(np.round(q, 4))
            if k not in noise:
                noise[k] = 1 + rng.uniform(-rough, rough)
            return q * noise[k]
        kw.setdefault('flat', True)
        return self.ball(center, r, color, seg=seg, rings=rings, warp=warp, **kw)

    def sheet(self, outline, center, color, thick=0.03, bend=0.0, turn=None, **kw):
        """Flaches Blatt aus einem Umriss in der xz-Ebene (Flügel, Tücher, Klingen), leicht gewölbt."""
        o = np.asarray(outline, float)
        m = o.mean(axis=0)
        n = len(o)
        y = lambda p: bend * (p[0] ** 2 + p[1] ** 2)  # noqa: E731
        front = [(p[0], -thick / 2 + y(p), p[1]) for p in o] + [(m[0], -thick + y(m), m[1])]
        back = [(p[0], thick / 2 + y(p), p[1]) for p in o] + [(m[0], thick + y(m), m[1])]
        pts = np.array(front + back)
        tris = []
        area = sum(o[i][0] * o[(i + 1) % n][1] - o[(i + 1) % n][0] * o[i][1] for i in range(n))
        for i in range(n):
            j = (i + 1) % n
            t = [(i, j, n), (n + 1 + j, n + 1 + i, 2 * n + 1), (i, n + 1 + i, n + 1 + j), (i, n + 1 + j, j)]
            tris += t if area > 0 else [q[::-1] for q in t]
        if turn is not None:
            pts = pts @ rot(*turn).T
        kw.setdefault('flat', True)
        return self.add(pts + np.asarray(center, float), tris, color, **kw)

    # -------------------------------------------------------------- Hilfen
    @staticmethod
    def _grid(rows, seg):
        tris = []
        for i in range(rows):
            for j in range(seg):
                a, b = i * seg + j, i * seg + (j + 1) % seg
                c, d = a + seg, b + seg
                tris += [(a, c, b), (b, c, d)]
        return np.array(tris)

    @staticmethod
    def _along(path, bones):
        """Gewichte nach der Lage entlang des Wegs: an den Punkten 50/50, dazwischen ein Knochen."""
        def weight(p):
            best = (1e9, 0, 0)
            for i in range(len(path) - 1):
                a, b = path[i], path[i + 1]
                ab = b - a
                t = min(1.0, max(0.0, float((p - a) @ ab / max(ab @ ab, 1e-9))))
                d = float(np.linalg.norm(p - a - ab * t))
                if d < best[0] - 1e-6:
                    best = (d, i, t)
            _, i, t = best
            return [(bones[i], max(0.0, 1 - t)), (bones[i + 1], max(1e-6, t))] if bones[i] != bones[i + 1] else [(bones[i], 1.0)]
        return weight

    def arrays(self):
        return (np.vstack(self.v), np.vstack(self.n), np.vstack(self.c), np.array(self.w, float), np.vstack(self.f))
