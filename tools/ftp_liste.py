import os, ftplib
f = ftplib.FTP_TLS(os.environ["S"], timeout=60)
f.login(os.environ["U"], os.environ["P"]); f.prot_p()
print("PWD:", f.pwd())
for d in ["/", "/gueck.eu"]:
    print("== Ordner", d)
    try:
        for name, facts in sorted(f.mlsd(d, facts=["type", "modify", "size"])):
            if name in (".", ".."): continue
            print(f"{facts.get('modify','?')}  {facts.get('type','?'):5} {facts.get('size',''):>8}  {name}")
    except Exception as e:
        print("Fehler:", e)
f.quit()
