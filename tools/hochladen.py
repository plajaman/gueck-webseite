# Lädt die Webseite per FTPS in den obersten Ordner des FTP-Zugangs. Löscht nie etwas.
import os, ftplib, sys
AUSLASSEN = {".git", ".github", "tools", "README.md", "CLAUDE.md"}
f = ftplib.FTP_TLS(os.environ["S"], timeout=60)
f.login(os.environ["U"], os.environ["P"]); f.prot_p()
ziel = os.environ.get("ZIEL") or "/"
f.cwd(ziel)
basis = f.pwd().rstrip("/")
def ordner(pfad):
    try: f.mkd(pfad)
    except ftplib.error_perm: pass
anzahl = 0
for wurzel, dirs, files in os.walk("."):
    rel = os.path.relpath(wurzel, ".")
    dirs[:] = sorted(d for d in dirs if not (rel == "." and d in AUSLASSEN))
    for d in dirs:
        ordner(basis + "/" + os.path.normpath(os.path.join(rel, d)).replace(os.sep, "/"))
    for name in sorted(files):
        if rel == "." and name in AUSLASSEN: continue
        lokal = os.path.join(wurzel, name)
        fern = basis + "/" + os.path.normpath(os.path.join(rel, name)).replace(os.sep, "/")
        with open(lokal, "rb") as fh:
            f.storbinary("STOR " + fern, fh)
        print("hochgeladen:", fern); anzahl += 1
print("== Kontrolle, Inhalt von", basis or "/")
for name, facts in sorted(f.mlsd(basis or "/", facts=["type", "modify"])):
    if name not in (".", ".."): print(facts.get("modify"), facts.get("type"), name)
f.quit()
print("Fertig:", anzahl, "Dateien")
