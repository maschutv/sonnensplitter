"""Verzeichnis aller Modelle: Name -> Funktion, die das Modell baut."""
import bosse
import gegner
import helden
import requisiten

MODELLE = {fn.__name__: fn for modul in (helden, gegner, bosse, requisiten) for fn in modul.ALLE}
