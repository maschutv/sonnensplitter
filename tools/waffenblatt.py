"""Setzt die gerenderten Waffen (blender/waffenbilder.py) zum Symbolblatt game/assets/bilder/waffen.jpg zusammen: vier Spalten, drei Reihen.

Aufruf: python tools/waffenblatt.py <ordner mit den Einzelbildern>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

FELD = 256
FARBEN = {'bram': (255, 122, 40), 'liss': (60, 214, 206), 'oona': (140, 200, 70), 'tikk': (90, 170, 255)}
ordner, blatt = Path(sys.argv[1]), Image.new('RGB', (4 * FELD, 3 * FELD))
y, x = np.mgrid[0:FELD, 0:FELD] / FELD - 0.5
strahlen = 0.5 + 0.5 * np.sin(np.arctan2(y, x) * 14)
for i, (held, nr) in enumerate((h, n) for h in FARBEN for n in range(3)):
    hof = np.clip(1.1 - np.hypot(x, y) * 1.75, 0, 1) ** 1.4 * (0.8 + 0.2 * strahlen)
    grund = np.stack([26 + (f * 0.72 - 26) * hof for f in FARBEN[held]], -1) * np.array([0.95, 0.85, 1.0]) + np.array([0, 0, 16])
    feld = Image.fromarray(np.clip(grund, 0, 255).astype(np.uint8)).convert('RGBA')
    waffe = Image.open(ordner / f'{held}{nr}.png').convert('RGBA').resize((FELD, FELD), Image.LANCZOS)
    rand = waffe.split()[3].filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1))   # dunkle Kontur wie bei den Figuren
    feld.paste(Image.new('RGBA', feld.size, (24, 12, 36, 255)), (0, 0), rand); feld.alpha_composite(waffe)
    blatt.paste(feld.convert('RGB'), (i % 4 * FELD, i // 4 * FELD))
blatt.save(Path(__file__).resolve().parent.parent / 'game/assets/bilder/waffen.jpg', quality=88)
