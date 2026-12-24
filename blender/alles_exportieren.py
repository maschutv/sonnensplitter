"""Baut alle Modelle und schreibt sie nach game/assets/modelle. Aufruf: blender -b -P blender/alles_exportieren.py [-- name ...]"""
import sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER))
from export import write  # noqa: E402
from helden import OBERKOERPER  # noqa: E402
from katalog import MODELLE  # noqa: E402

namen = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else list(MODELLE)
for name in namen:
    tris = write(MODELLE[name](), HIER.parent / 'game/assets/modelle' / f'{name}.bin', OBERKOERPER)
    print(f'OK {name}: {tris} Dreiecke', flush=True)
