# Wissens-Wiki (itx-consulting.de/wissen/)

Eine einzelne Seite, gebaut aus `wissen/src/content/*.md` plus der automatisch erzeugten Liste „Meine Repos". Die Pages-Pipeline verschlüsselt sie mit [StaticCrypt](https://github.com/robinmoisson/staticrypt) (AES im Browser) und legt sie nach `/wissen/`.

## Einmalig einrichten
GitHub → Settings → Secrets and variables → Actions → New repository secret: **`WISSEN_PASSWORD`** (mindestens 12 Zeichen, besser ein langer Satz). Dann Workflow *Deploy to GitHub Pages* per *Run workflow* starten. Ohne das Secret bricht der Build ab, es geht nie eine unverschlüsselte Seite online.

Passwort ändern: Secret ersetzen, Workflow neu starten.

## Bearbeiten im Browser
Nach dem Login hat jeder Abschnitt einen Knopf **Bearbeiten** (Markdown mit Vorschau, Werkzeugleiste, Strg+S). **Speichern** legt einen Commit auf `main` an, der Deploy veröffentlicht die Änderung nach ca. 2 Minuten. Das Feld im Abschnitt Eingang legt Links/Notizen direkt ab. Entwürfe werden lokal im Browser zwischengespeichert.

Einmalig brauchst du ein **GitHub-Token** (Settings → Developer settings → Fine-grained tokens): nur Repo `engincelenk/itx-consulting`, Berechtigung *Contents: Read and write*, möglichst kurze Laufzeit. Der Editor fragt beim ersten Speichern danach und speichert es nur im Browser (localStorage von itx-consulting.de). „GitHub-Token entfernen" steht in der Seitenleiste.

## Inhalte pflegen (alternativ im Repo)
Markdown-Dateien in `wissen/src/content/` bearbeiten. Neue Datei: in `wissen/build.mjs` unter `order` eintragen. Lokal testen: `cd wissen && npm ci && npm run build`, Ergebnis `out/index.html` (unverschlüsselt, nur lokal).

## Grenzen
- Das Repo ist öffentlich: Quelltext und Klartext-Markdown sind es auch. Keine Kundendaten, keine Zugangsdaten.
- Die verschlüsselte Datei ist öffentlich abrufbar und kann offline durchprobiert werden. Darum ein langes Passwort. Für Vertrauliches ist das kein Ersatz für echten Serverschutz.
- „Meine Repos" aktualisiert sich bei jedem Pages-Lauf (täglich, bei Push, per Hand).
