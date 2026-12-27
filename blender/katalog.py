"""Verzeichnis aller Modelle: Name -> Funktion, die das Modell baut."""
import begleiter
import bosse
import gegner
import gegner_asche
import gegner_auftrag
import gegner_sterne
import gegner_wald
import helden
import natur
import requisiten
import titanen

MODELLE = {fn.__name__: fn for modul in (helden, gegner, gegner_wald, gegner_asche, gegner_sterne, gegner_auftrag, begleiter, bosse, titanen, natur, requisiten) for fn in modul.ALLE}
