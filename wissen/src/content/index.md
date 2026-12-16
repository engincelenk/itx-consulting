# ITx Wissen

Private Wissensablage: gute Git-Repos, IT-Infos und eine Übersicht über alles, was unter [itx-consulting.de](https://www.itx-consulting.de) und auf GitHub liegt.

- [Git-Repos](git-repos/index.md): kuratierte Fundstücke nach Thema (Büro-Prozesse, KI, KI-Security, Security, DevOps, Video)
- [Web-Tools](web-tools.md): nützliche Webseiten nach Thema
- [IT-Wissen](it-wissen/index.md): Cheatsheets, Notizen, KI-Agenten-Muster
- [Projekte](projekte.md): alle Seiten unter itx-consulting.de
- [Meine Repos](meine-repos.md): automatisch aus GitHub erzeugt
- [Eingang](eingang.md): schnell einen Link ablegen, später einsortieren

**Keine Kundendaten, keine Zugangsdaten.** Der Quelltext dieser Seite liegt in einem öffentlichen GitHub-Repository, nur die ausgelieferte Seite ist verschlüsselt.

## So kommt etwas ins Wiki

1. Markdown-Datei unter `wissen/src/content/` ergänzen (auch im GitHub-Editor). Eine neue Datei zusätzlich in `wissen/build.mjs` unter `order` eintragen.
2. Auf `main` mergen. Der Pages-Workflow baut, verschlüsselt und veröffentlicht.
3. Noch nicht einsortierte Links zuerst in den [Eingang](eingang.md).
