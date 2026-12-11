# Lädt die Webseite (Webbaukasten) per FTPS zu All-inkl hoch.
# Regeln:
#  - Programmdateien werden immer aktualisiert.
#  - Inhalte (verwaltung/data/, assets/uploads/) werden NUR hochgeladen, wenn sie auf dem Server noch fehlen.
#    So überschreibt GitHub nie, was Jörg im Webeditor geändert hat.
#  - verwaltung/data/zugang.json (Passwort) wird nie übertragen.
#  - Gelöscht werden nur die Dateien der alten statischen Seite (feste Liste ALT_LOESCHEN), sonst nichts.
import os, ftplib
AUSLASSEN = {".git", ".github", "tools", "README.md", "CLAUDE.md"}
INHALTE = ("verwaltung/data/", "assets/uploads/")
ALT_LOESCHEN = ["index.html", "404.html", "assets/style.css", "assets/favicon.svg", "assets/bilder/joerg-arbeitsplatz.jpg",
  "datenschutz/index.html", "impressum/index.html", "kontakt/index.html", "ueber-mich/index.html",
  "gedanken-ki/index.html", "lernen-mit-ki/index.html", "projekte/index.html", "projekte/omivaro/index.html",
  "projekte/citygame/index.html", "projekte/stay/index.html", "projekte/rechner/index.html"]
ALT_ORDNER = ["projekte/omivaro", "projekte/citygame", "projekte/stay", "projekte/rechner", "projekte", "datenschutz",
  "impressum", "kontakt", "ueber-mich", "gedanken-ki", "lernen-mit-ki", "assets/bilder"]
f = ftplib.FTP_TLS(os.environ["S"], timeout=90)
f.login(os.environ["U"], os.environ["P"]); f.prot_p(); f.voidcmd("TYPE I")
f.cwd(os.environ.get("ZIEL") or "/")
B = f.pwd().rstrip("/")
def da(pfad):
    # Gibt es die Datei auf dem Server? (Ordnerinhalt abfragen, unabhängig vom SIZE-Befehl)
    ordner, name = pfad.rsplit("/", 1)
    if ordner not in CACHE:
        try: CACHE[ordner] = {n for n, _ in f.mlsd(ordner or "/", facts=["type"])}
        except ftplib.error_perm: CACHE[ordner] = set()
    return name in CACHE[ordner]
CACHE = {}
for a in ALT_LOESCHEN:
    if da(B + "/" + a): f.delete(B + "/" + a); print("alte Datei entfernt:", a)
CACHE.clear()
for o in ALT_ORDNER:
    try: f.rmd(B + "/" + o); print("alter Ordner entfernt:", o)
    except ftplib.error_perm: pass
def ordner(p):
    try: f.mkd(p)
    except ftplib.error_perm: pass
neu = ueber = behalten = 0
for wurzel, dirs, files in os.walk("."):
    rel = os.path.relpath(wurzel, ".").replace(os.sep, "/")
    dirs[:] = sorted(d for d in dirs if not (rel == "." and d in AUSLASSEN))
    for d in dirs: ordner(B + "/" + (d if rel == "." else rel + "/" + d))
    for name in sorted(files):
        if rel == "." and name in AUSLASSEN: continue
        r = name if rel == "." else rel + "/" + name
        if r == "verwaltung/data/zugang.json": continue
        fern = B + "/" + r
        if r.startswith(INHALTE) and not r.endswith(".htaccess"):
            if da(fern): behalten += 1; continue
            neu += 1
        else: ueber += 1
        with open(os.path.join(wurzel, name), "rb") as fh: f.storbinary("STOR " + fern, fh)
f.quit()
print(f"Fertig: {ueber} Programmdateien aktualisiert, {neu} Inhalte neu angelegt, {behalten} Inhalte vom Server behalten")
