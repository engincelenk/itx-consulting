# Wissens-Wiki (wissen.itx-consulting.de)

MkDocs Material, Markdown unter `wissen/docs/`. Lokal ansehen: `pip install -r requirements.txt && mkdocs serve`.

## Warum eine Subdomain und nicht /wissen/
`www.itx-consulting.de` läuft auf GitHub Pages. Dort gibt es keine `.htaccess` und damit kein Basic Auth. Der All-inkl-Webspace (dort liegt schon `api.itx-consulting.de`) kann das. Deshalb: `wissen.itx-consulting.de`, auf der Hauptseite nur verlinkt.

## Einmalig einrichten
1. **DNS (Cloudflare):** A-Record `wissen` → IP des All-inkl-Webspace (wie bei `api`), Proxy aus.
2. **KAS:** Subdomain `wissen.itx-consulting.de` anlegen, Ordner z. B. `/wissen/`. SSL (Let's Encrypt) aktivieren.
3. **Benutzer setzen** (Passwort kommt nie ins Repo): lokal `htpasswd -nbB engin 'DEIN-PASSWORT'` ausführen (oder im KAS unter *Verzeichnisschutz* anlegen). Die Ausgabezeile in eine Datei `.htpasswd-wissen` legen, per FTP **außerhalb** des Web-Ordners hochladen, z. B. `/www/htdocs/w0123456/.htpasswd-wissen`.
4. **GitHub-Secrets** (Settings → Secrets → Actions): `FTP_HOST`, `FTP_USER`, `FTP_PASSWORD` gibt es schon (vom Kontaktformular). Neu:
   - `WISSEN_FTP_REMOTE_DIR`: Zielordner, z. B. `wissen`
   - `WISSEN_HTPASSWD_PATH`: absoluter Serverpfad der `.htpasswd-wissen` aus Schritt 3
5. Workflow *Deploy Wissen (all-inkl)* einmal per *Run workflow* starten. Danach `https://wissen.itx-consulting.de/` aufrufen, Login erscheint.

Passwort ändern: neue Zeile erzeugen, Datei auf dem Server ersetzen. Kein Deploy nötig.

## Wichtig
- Der Quelltext liegt im **öffentlichen** Repo. Geschützt ist nur die ausgelieferte Seite. Keine Kundendaten, keine Zugangsdaten ins Wiki.
- Der Server meldet `noindex`, `robots.txt` sperrt Suchmaschinen.
- „Meine Repos" wird beim Build per GitHub-API erzeugt (öffentliche Repos, nach erstem Topic gruppiert) und täglich aktualisiert.
