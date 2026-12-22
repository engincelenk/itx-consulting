# AI Development Patterns

Nachschlagewerk auf Deutsch zum Katalog [AI Development Patterns](https://paulduvall.github.io/ai-development-patterns/) von Paul Duvall (Quelle: [README im GitHub-Repo](https://github.com/PaulDuvall/ai-development-patterns)). 29 Muster für die Softwareentwicklung mit KI, in drei Ebenen: **Foundation** baut auf nichts auf, **Development** nutzt Foundation, **Operations** nutzt Development. Das ist eher ein Lernpfad als ein starrer Ablauf.

## Drift Remediation (Operations, Stufe „Advanced")

**Idee:** Abweichungen („Drift") zwischen dem deklarierten Soll-Zustand (z. B. Terraform) und der echten Infrastruktur erkennen und per KI einen **prüfbaren Korrektur-Patch** vorschlagen lassen. Erkennen geschieht deterministisch, die Korrektur bleibt reviewbar mit ausdrücklicher Freigabe.

**Voraussetzungen:** Agent Observability und Bounded Autonomy. Verwandt: Error Resolution.

**Ablauf:**
1. Soll-Zustand, Ist-Zustand, Provider-Plan und Risikoklasse festhalten (z. B. `terraform plan -detailed-exitcode`: Exit-Code 2 bedeutet Drift; Plan als JSON exportieren).
2. KI bitten, den **kleinsten** Patch vorzuschlagen, **nicht anzuwenden**, und zerstörerische Änderungen sowie nötige Freigaben zu benennen.
3. Nach dem Review deterministisch neu planen (Re-Check).
4. Nur eine **von Menschen freigegebene Pipeline** wendet den Plan an. Der Agent, der den Patch vorschlägt, darf ihn weder freigeben noch anwenden.

**Anti-Pattern „Blind Reconciliation":** Eine generierte Korrektur automatisch anwenden. Das kann absichtlich geänderte Ressourcen zerstören oder einen kompromittierten Soll-Zustand verbreiten. Stattdessen: Diff aufbewahren, zerstörerische Aktionen klassifizieren, vor dem Apply freigeben lassen.

## Katalog nach Ebene

**Foundation (Team und Grundlagen)**
- Agent Readiness: Codebasis und Team auf KI-Einsatz prüfen
- Codified Rules: KI-Regeln als versionierte Konfigurationsdateien
- Security Sandbox: KI-Werkzeuge isoliert, ohne Zugriff auf Geheimnisse
- Developer Lifecycle: Feature in Stufen vom Problem bis zur Produktion, erst planen
- Tool Integration: KI an Daten, APIs und Werkzeuge anbinden
- Issue Generation: Arbeitspakete unter einer KI-Stunde mit Abnahmekriterien

**Development (tägliches Arbeiten)**
- Spec-Driven Development: Code aus ausführbaren Spezifikationen
- Planned Implementation: erst befragen, begrenzen, planen
- Incremental Generation: kleine, auslieferbare Schritte
- Agent Memory: Kontext und Entscheidungen über Sitzungen behalten
- Agent Hooks: Befehle und Richtlinienchecks an Lebenszyklus-Haken
- Custom Commands: wiederkehrende Abläufe als Befehle
- Progressive Disclosure: nur die für die Aufgabe nötigen Regeln laden
- Atomic Decomposition: Arbeit in unabhängige Agentenaufgaben teilen
- Guided Refactoring: Code nach messbaren Regeln verbessern, Verhalten erhalten
- Agent Observability: Traces, Tool-Ereignisse und Bewertungen erfassen
- Image Spec: Screenshots und Mockups in UI-Code übersetzen
- Adversarial Evaluator: Erzeugung und unabhängige Gegenprüfung trennen
- Parallel Agents: Agenten gleichzeitig in getrennten Umgebungen
- Error Resolution: Fehler diagnostizieren, Fix nur nach Review und deterministischer Prüfung
- Model Routing: Modell nach Fähigkeit, Kontext, Tempo und Kosten wählen
- Code Research: technische Fragen mit isolierten Experimenten beantworten
- Bounded Autonomy: Agentenschleifen nach Schritten, Kosten, Zeit und Stillstand begrenzen

**Operations (Richtlinien, Nachweise, Betrieb)**
- Policy Generation: Policy-as-Code (Cedar, Rego, OPA, Gatekeeper) erzeugen und validieren
- Evidence Automation: datierte, auditfähige Nachweise laufend sammeln
- Centralized Rules: organisationsweite KI-Anweisungen aus einer zentralen Quelle
- **Drift Remediation:** siehe oben
- Debt Forecasting: Wartungslast aus Trends (Komplexität, Abdeckung, Änderungshäufigkeit) vorhersagen
- Guided Chaos: Chaos-Experimente mit Hypothese, Wirkungsradius, Abbruchbedingung und Wiederherstellung

## Merksatz
Die KI schlägt vor, deterministische Prüfungen und Menschen entscheiden. Das gilt quer durch die Operations-Muster.

Siehe auch [KI-Agenten: Architekturmuster](#it-wissen-ki-agenten).
