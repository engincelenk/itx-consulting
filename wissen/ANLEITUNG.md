# Wissens-Wiki (itx-consulting.de/wissen/)

Eine einzelne Seite, gebaut aus `wissen/src/content/*.md` plus der automatisch erzeugten Liste „Meine Repos". Die Pages-Pipeline verschlüsselt sie mit [StaticCrypt](https://github.com/robinmoisson/staticrypt) (AES im Browser) und legt sie nach `/wissen/`.

## Einmalig einrichten
GitHub → Settings → Secrets and variables → Actions → New repository secret: **`WISSEN_PASSWORD`** (mindestens 12 Zeichen, besser ein langer Satz). Dann Workflow *Deploy to GitHub Pages* per *Run workflow* starten. Ohne das Secret bricht der Build ab, es geht nie eine unverschlüsselte Seite online.

Passwort ändern: Secret ersetzen, Workflow neu starten.

## Inhalte pflegen
Markdown-Dateien in `wissen/src/content/` bearbeiten. Neue Datei: in `wissen/build.mjs` unter `order` eintragen. Lokal testen: `cd wissen && npm ci && npm run build`, Ergebnis `out/index.html` (unverschlüsselt, nur lokal).

## Grenzen
- Das Repo ist öffentlich: Quelltext und Klartext-Markdown sind es auch. Keine Kundendaten, keine Zugangsdaten.
- Die verschlüsselte Datei ist öffentlich abrufbar und kann offline durchprobiert werden. Darum ein langes Passwort. Für Vertrauliches ist das kein Ersatz für echten Serverschutz.
- „Meine Repos" aktualisiert sich bei jedem Pages-Lauf (täglich, bei Push, per Hand).
