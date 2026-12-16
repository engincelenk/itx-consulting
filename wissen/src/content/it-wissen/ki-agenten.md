# KI-Agenten: Architekturmuster

Nachschlagewerk auf Deutsch nach einer türkischen Grafikreihe (8 Teile) von @MuratGPT („yatay zeka“), abgeleitet aus der Anthropic-Dokumentation. Modellnamen stammen aus der Quelle. **Grundregel: Mit dem einfachsten Muster anfangen, erst bei Bedarf das nächste nehmen.**

| Nr. | Muster | Kernidee | Modelle | Wann |
|---|---|---|---|---|
| 1 | Einzelner Agent | Ein Modell, wenige Tools, ausführlicher System-Prompt; es plant selbst, handelt, beobachtet | Sonnet, optional Opus als Planer | Wenige Tools, klare begrenzte Aufgabe, Schritte ergeben sich im Lauf |
| 2 | Prompt Chaining | Feste Abfolge, pro Stufe ein Modellaufruf; Ausgabe der einen Stufe ist Eingabe der nächsten; Kontrollen dazwischen | Sonnet | Reihenfolge ändert sich nie, Ein-/Ausgabe jeder Stufe klar, Qualität vor Tempo |
| 3 | Routing | Ein billiger Klassifizierer verteilt an spezialisierte Prompts oder Modelle | Haiku routet, Sonnet arbeitet | Verschiedene Eingabearten, Kosten bei einfachen Aufgaben wichtig, Kategorien klar getrennt |
| 4 | Parallelisierung | Unabhängige Teilaufgaben gleichzeitig; Ergebnisse zusammenführen oder dreimal laufen lassen und Mehrheit entscheiden | Sonnet | Teilaufgaben unabhängig, Antwortzeit wichtig; senkt Wartezeit, erhöht Tokenkosten |
| 5 | Orchestrator | Opus zerlegt die Aufgabe, startet je Ansatz einen Agenten im eigenen Kontext; ein Synthesizer fasst zusammen | Opus plant, Sonnet arbeitet | Teilaufgaben vorab unbekannt, umfangreiche offene Recherche |
| 6 | Evaluator-Optimizer | Erzeuger schreibt Entwurf, Bewerter vergibt Punkte nach klaren Kriterien, Entwurf wird überarbeitet bis zur Freigabe | Sonnet erzeugt, Opus bewertet | Messbare Qualitätsziele, Feedback verbessert nachweislich, Zusatzkosten vertretbar |
| 7 | Harness (Agenten-Unterbau) | Modell mit Tools, Kontext, Hooks und Berechtigungen ausstatten | Opus, Sonnet, Haiku | Echte Coding-Agenten, lange Sitzungen, Zugriff auf reale Systeme |
| 8 | Evals (Testläufe) | Festes Testset aus echten Aufgaben; jede Änderung vorher/nachher messen | Opus | Häufige Änderungen, teure Qualitätsverluste, Produktivbetrieb |

## Goldene Regeln je Muster

1. **Einzelner Agent:** Tool-Ergebnisse als Tool-Ausgabe zurückgeben, nicht als neue Nutzernachricht. Antwort nach Schema formatieren, Schrittzahl begrenzen.
2. **Prompt Chaining:** Steht die Reihenfolge fest, im Code festlegen, nicht dem Modell überlassen. Tokens für die Arbeit ausgeben, nicht fürs Neuplanen.
3. **Routing:** Das Routing dem kleinen Modell überlassen, das große nur wo nötig. Kategorien protokollieren, um das System zu verbessern.
4. **Parallelisierung:** Unabhängiges nicht nacheinander ausführen. Parallelität begrenzen, damit das Token-Budget hält.
5. **Orchestrator:** Agenten liefern Zusammenfassungen statt Rohkontext. Nur Planer und Synthesizer sehen alles; so bleiben Kontexte klein und Kosten niedrig.
6. **Evaluator-Optimizer:** Abbruchbedingung und Rundenlimit festlegen. Nach klaren Kriterien bewerten, nicht nach Gefühl.
7. **Harness:** Geheimnisse schützen, bevor ein Tool läuft. Nach jeder Änderung formatieren, linten und Typen prüfen. Lesezugriff über definierte Berechtigungen begrenzen. CLAUDE.md kurz halten, Kontext bei Bedarf laden. Wenige Tools mit je einer Aufgabe und verständlichen Fehlermeldungen.
8. **Evals:** Jeden Lauf aufzeichnen, damit Fehler reproduzierbar sind. Änderungen behalten, die besser punkten, den Rest verwerfen. Nie einem einzelnen Testergebnis trauen.

## Beispiel-Prompts (sinngemäß)

- Einzelner Agent: „Du bist ein Support-Agent mit den Tools get_order und refund. Denke, handle, beobachte. Stopp, sobald die Antwort steht oder 8 Schritte erreicht sind.“
- Chaining: „Stufe 1: Felder als JSON extrahieren. Stufe 2: Daten prüfen. Stufe 3: Bericht aus den geprüften Feldern schreiben.“
- Routing: „Klassifiziere die Anfrage: {Abrechnung, Fehler, Vertrieb, Sonstiges}. Gib nur ein Wort zurück, dann leite an den passenden Prompt weiter.“
- Parallel: „Prüfe diesen PR auf Sicherheit, Codestil und Tests. Drei getrennte Aufrufe parallel, Befunde in einem Bericht zusammenführen.“
- Orchestrator: „Teile die Aufgabe in 3 bis 5 Ansätze, starte je Ansatz einen Agenten mit eigenem Kontext, fasse deren Zusammenfassungen in einer Antwort zusammen.“
- Evaluator: „Schreibe den Entwurf, bewerte ihn für Richtigkeit und Klarheit von 1 bis 5. Bei weniger als 5 Korrekturen auflisten und neu schreiben. Stopp bei Freigabe oder nach 3 Runden.“
- Evals: „Führe mein Testset aus 20 Aufgaben vor und nach der Änderung aus. Melde Erfolgsquote, Tokenverbrauch und Rundenzahl. Behalte die Änderung nur bei besserer Punktzahl.“

Siehe auch [KI & Agenten](#git-repos-ki) bei den Git-Repos.
