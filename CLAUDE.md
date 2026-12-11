# gueck.eu – Regeln für Claude
- Jörg ist kein Programmierer: Deutsch, einfach, ohne Fachbegriffe.
- Die Seite läuft auf dem **leeren Webbaukasten** (aus plajaman/goettenmar-2027, Branch feature/leerer-webbaukasten, `baukasten/webbaukasten.zip`). Jörg pflegt Inhalte selbst unter https://gueck.eu/verwaltung/service/login.php.
- **Inhalte liegen auf dem Server** (verwaltung/data/, assets/uploads/). Die Kopien hier sind nur die Erstbefüllung; `tools/hochladen.py` lädt sie nur hoch, wenn sie auf dem Server fehlen. Inhalte daher im Webeditor ändern, nicht hier.
- Neue Baukasten-Fassung einspielen: ZIP hier drüber entpacken (ohne verwaltung/data/ und assets/uploads/ anzufassen), committen, auf main pushen.
- Niemals `verwaltung/data/zugang.json` (Passwort) ins Repository. Das Repository ist öffentlich.
- Keine fremden Server (Google Fonts, Tracking) – sonst Datenschutzerklärung anpassen.
- Hochladen automatisch bei jeder Änderung auf `main` (`.github/workflows/hochladen.yml`).
- Eigenes Design von gueck.eu (dunkel, digital/KI, Bewegung): `assets/eigen/design.css` und `design.js`. Eingebunden über einen kleinen Zusatz in `inc/header.php` (lädt assets/eigen/design.* falls vorhanden). Nach einem Baukasten-Update prüfen, dass dieser Zusatz noch drin ist.
