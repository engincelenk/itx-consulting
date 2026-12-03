# agents-platform – Starter-Monorepo für gehostete KI-Agenten auf Cloudflare

Vorlage, um KI-Use-Cases als gehostetes Produkt für mehrere Kunden zu betreiben.
Der Ordner ist eigenständig (eigene `package.json`) und kann unverändert in ein eigenes Repo verschoben werden.
Alles hier sind **Platzhalter**: keine echten Secrets, IDs oder Domains.

## Architektur

```
Kunde ──HTTPS + API-Key──▶ orchestrator-kunde-a ──Service Binding (RPC)──▶ agent-research ─┐
                           (1 Worker pro Kunde)  └────────────────────────▶ agent-checker  ─┼─▶ Cloudflare AI Gateway ─▶ Claude
                           │  └─ Workflow: Recherche → Prüfung → (Wiederholung mit Feedback)─┘
                           ├─ D1  (customers, api_keys, runs, usage – immer mit customer_id)
                           └─ R2  (customers/<kunden-id>/runs/<run>.json)
```

| Ordner | Inhalt |
|---|---|
| `packages/shared` | Auth (API-Key pro Kunde), Logging (JSON), Kostenzähler + Budget, AI-Gateway-Client, Workflow, HTTP-Handler |
| `workers/agent-research`, `workers/agent-checker` | Gemeinsame Agenten, nur per Service Binding erreichbar (`workers_dev: false`, keine Route) |
| `workers/orchestrator-kunde-a`, `-b` | Je Kunde ein Worker: eigene `CUSTOMER_ID`, eigener Workflow, eigene Domain/Config |
| `db/migrations`, `db/seed.example.sql` | D1-Schema und Beispieldaten |
| `scripts/` | `new-api-key.mjs` (Key + Hash erzeugen), `check-wrangler.mjs` |

**API eines Kunden-Orchestrators** (Header `Authorization: Bearer <API-Key>`):
`POST /run {"topic": "..."}` → `202 {runId}` · `GET /run/<runId>` → Status/Ergebnis · `GET /usage` → Verbrauch im Monat · `GET /health`

**Ablauf des Workflows** (`packages/shared/src/pipeline.ts`): Konfiguration laden → Recherche → Prüfung → bei Ablehnung neue Recherche mit Prüfer-Feedback (max. `maxRounds` aus der Kundenkonfiguration) → Ergebnis in R2 + D1. Jeder Schritt wird bei Fehlern bis zu 3× mit exponentiellem Backoff wiederholt; ist das Monatsbudget erschöpft, bricht der Lauf ohne Wiederholung ab.

**Mandantentrennung:** Jede Abfrage filtert auf `customer_id`; R2-Schlüssel haben das Präfix `customers/<id>/`; ein API-Key gilt nur für den Worker seines Kunden. Für härtere Trennung kann ein Kunde eine **eigene D1-Datenbank/R2-Bucket** bekommen – nur `database_id` bzw. `bucket_name` in seiner `wrangler.jsonc` ändern.

## Lokal starten

```bash
npm install
npm run typecheck          # TypeScript-Prüfung aller Pakete
npm run check:wrangler     # Plausibilitätscheck der wrangler-Configs
```

Lokaler Lauf (Agenten + Kunde A zusammen, Service Bindings funktionieren mit mehreren `-c`):

```bash
# .dev.vars in jedem Worker-Ordner anlegen (wird nicht eingecheckt):
#   AI_GATEWAY_TOKEN=...   ANTHROPIC_API_KEY=...
npm run db:migrate:local
npx wrangler d1 execute agents-platform-db --local -c workers/orchestrator-kunde-a/wrangler.jsonc --file db/seed.example.sql   # vorher Hashes eintragen
npm run dev:kunde-a
```

## Deploy-Schritte (einmalig)

Voraussetzung: Cloudflare-Account mit **Workers Paid** (Workflows, Service Bindings), `npx wrangler login`.

1. **AI Gateway** im Dashboard anlegen (Name z. B. `agents-gateway`). Optional „Authenticated Gateway“ aktivieren (Token → `AI_GATEWAY_TOKEN`) und den Anthropic-Key im Gateway hinterlegen (BYOK) – dann braucht kein Worker `ANTHROPIC_API_KEY`. Doku: <https://developers.cloudflare.com/ai-gateway/>
2. **D1 und R2 in der EU anlegen:**
   ```bash
   npx wrangler d1 create agents-platform-db --jurisdiction eu
   npx wrangler r2 bucket create agents-platform-files --jurisdiction eu
   ```
   Die zurückgegebene `database_id` in alle `orchestrator-*/wrangler.jsonc` eintragen. `"jurisdiction": "eu"` ist am R2-Binding und am Workflow bereits gesetzt (Workflow-Jurisdiktion braucht Wrangler ≥ 4.152; kann nach dem ersten Deploy nicht mehr geändert werden). D1-Jurisdiktion geht nur beim Anlegen.
3. **Platzhalter ersetzen:** `CF_ACCOUNT_ID`, `AI_GATEWAY_ID`, `database_id`, ggf. Preise (`PRICE_*`, EUR je 1 Mio. Tokens, **bitte mit aktueller Anthropic-Preisliste abgleichen**).
4. **Migration:** `npm run db:migrate:remote`
5. **Agenten zuerst deployen** (Orchestratoren referenzieren sie): `npm run deploy:agents`
6. **Secrets setzen** (je Worker; nie in Dateien):
   ```bash
   npx wrangler secret put AI_GATEWAY_TOKEN -c workers/agent-research/wrangler.jsonc
   npx wrangler secret put AI_GATEWAY_TOKEN -c workers/agent-checker/wrangler.jsonc
   # nur ohne BYOK zusätzlich: ANTHROPIC_API_KEY
   ```
   Die Orchestratoren rufen das LLM nicht selbst auf und brauchen die Secrets nicht.
7. **Kunden anlegen:** `npm run newkey -- kunde-a` → Hash-SQL ausführen, Kunde in `customers` eintragen (siehe `db/seed.example.sql`), Klartext-Key einmalig an den Kunden geben.
8. **Orchestrator deployen:** `npm run deploy:kunde-a` (optional vorher Domain-Route in der Config aktivieren).
9. **Test:**
   ```bash
   curl -X POST https://<worker-url>/run -H "Authorization: Bearer $KEY" -d '{"topic":"Beispiel"}'
   curl https://<worker-url>/run/<runId> -H "Authorization: Bearer $KEY"
   ```

**Neuen Kunden hinzufügen:** Ordner `workers/orchestrator-kunde-a` kopieren, Namen, `CUSTOMER_ID`, Workflow-Name und Klassenname (`KundeXPipeline` in `src/index.ts` und `class_name`) anpassen, Scripts in der Root-`package.json` ergänzen, Kunde + Key in D1 anlegen.

## Struktur-Seite (itx-consulting.de/multiagent)

Statische Seite `public/multiagent/index.html` (im Website-Ordner, wird mit der Website über GitHub Pages ausgeliefert): Diagramm der Worker und Service Bindings, Detailansicht pro Worker (Rolle, Prompt, Tools, Kunde).

* **Daten:** `public/multiagent/registry.json` wird erzeugt (`npm run registry` hier im Ordner) aus allen `workers/*/wrangler.jsonc` (Bindings, Kunden-ID, Workflows) und `registry/platform.json` (Texte). Neuer Worker: Ordner anlegen, Text in `registry/platform.json` ergänzen, `npm run registry`, JSON einchecken. Ohne Text erscheint er trotzdem, markiert als „nicht beschrieben“. Der Workflow `registry-check.yml` schlägt fehl, wenn die JSON veraltet ist.
* **Laufstatus und Kosten:** optional über den Worker `workers/dashboard-api` (`GET /status`, nur lesend, Token). Deploy: `npm run deploy:dashboard-api`, `npx wrangler secret put DASHBOARD_TOKEN -c workers/dashboard-api/wrangler.jsonc`, `database_id` eintragen. Adresse und Token trägt man auf der Seite ein (nur im Browser-Tab, nicht gespeichert). Die Seite liefert selbst keine Kundendaten.
* **Zugriff:** GitHub Pages kann keinen Passwortschutz. Die Seite ist öffentlich lesbar, trägt `noindex`, enthält aber nur Struktur und Platzhalter, keine Secrets oder echten Kunden. Echte Kundennamen oder interne Prompts nicht in `registry/platform.json` eintragen, solange die Seite öffentlich ist.
* **Upload:** Der FTP-Upload (`deploy-contact.yml`) lädt ausschließlich `server/webhosting/contact.php` hoch; die Website selbst läuft über GitHub Pages (`pages.yml`, nur der Vite-Ordner `dist`). `agents-platform/` gelangt in keinen der beiden Wege.

## Kosten und Überwachung

* Jeder LLM-Aufruf schreibt Tokens und Kosten (Mikro-EUR) in `usage` (idempotent pro Schritt). Das Budget je Kunde steht in dessen Konfiguration (`monthlyBudgetCents`); bei Überschreitung antwortet die API mit `402`.
* Zusätzlich markiert der Code jeden Gateway-Aufruf mit `cf-aig-metadata` (Kunde, Lauf, Agent) – im AI-Gateway-Dashboard nach Kunde filterbar; dort lassen sich auch Rate Limits und Caching einstellen.
* Logs sind strukturiertes JSON ohne Prompts/Antworten (Workers Logs, `observability` ist aktiv).

## EU- / DSGVO-Hinweise (keine Rechtsberatung – mit Datenschutzbeauftragten prüfen)

* **Speicherort:** D1 und R2 mit EU-Jurisdiktion anlegen (Schritt 2). Auch der Workflow ist per `jurisdiction: "eu"` begrenzt ([Doku](https://developers.cloudflare.com/workflows/reference/data-location/)); die Einstellungen eines Workflows selbst liegen laut Doku außerhalb der Jurisdiktion.
* **Workers laufen standardmäßig weltweit.** Soll auch die Verarbeitung in der EU bleiben, braucht es Cloudflare Regional Services/Customer Metadata Boundary (Enterprise-Funktionen) – vorher beim Cloudflare-Vertrieb klären.
* **LLM-Aufrufe:** Prompts gehen über das AI Gateway an Anthropic. Zu klären: Auftragsverarbeitungsvertrag (AVV/DPA) mit Cloudflare **und** Anthropic, Drittlandübermittlung (SCC), Datenverarbeitungsregion des Anthropic-Kontos, Aufbewahrung. Im AI Gateway Logging nur aktivieren, wenn nötig – oder Aufbewahrung begrenzen; Prompts können personenbezogene Daten enthalten.
* **Datensparsamkeit:** Der Code loggt keine Inhalte. In `cf-aig-metadata` nie personenbezogene Daten schreiben. Kundendaten vor dem Prompt minimieren/pseudonymisieren.
* **Löschung & Auskunft:** Alle Daten eines Kunden sind über `customer_id` bzw. das R2-Präfix `customers/<id>/` auffindbar und löschbar. Eine automatische Aufbewahrungsfrist (z. B. R2 Lifecycle Rule) einrichten.
* **API-Keys** liegen nur als SHA-256-Hash in D1; Keys rotieren, indem ein neuer Eintrag angelegt und der alte auf `active = 0` gesetzt wird.

## Bekannte Grenzen dieser Vorlage

* Kein Rate Limiting im Worker (im AI Gateway bzw. per Cloudflare-Regel ergänzen).
* Monatsbudget wird vor jedem Schritt geprüft; parallele Läufe können es leicht überschreiten.
* Beispiel-Agenten sind bewusst einfach (ein Prompt, kein Tool-Einsatz). Eigene Use Cases: neue Agenten als weitere `WorkerEntrypoint`-Worker mit Service Binding ergänzen.
* Nur lokal gebaut und typgeprüft (`tsc`, `wrangler deploy --dry-run`), **nicht** gegen einen echten Cloudflare-Account oder die Anthropic-API getestet.
