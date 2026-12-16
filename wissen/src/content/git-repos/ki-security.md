# KI-Security & Red Teaming

![Cybersecurity versus AI Security](img/cyber-vs-ai-security.jpg)

*Übersicht klassische Cybersecurity gegen KI-Security (Assets, Kontrollen, Betrieb, Bedrohungen). Grafik von @e_opore auf X.*

## Üben & Labs

| Repo | Wofür |
|---|---|
| [microsoft/AI-Red-Teaming-Playground-Labs](https://github.com/microsoft/AI-Red-Teaming-Playground-Labs) | Labs für AI-Red-Teaming-Trainings inkl. Infrastruktur (ca. 2k Sterne) |
| [AISecurityConsortium/AIGoat](https://github.com/AISecurityConsortium/AIGoat) | Bewusst verwundbare Spielwiese für LLM-Red-Teaming, deckt die OWASP LLM Top 10 mit steigenden Abwehrstufen ab |
| [ppradyoth/prompt-injection-ctf](https://github.com/ppradyoth/prompt-injection-ctf) | Prompt-Injection-CTF. Name aus abgeschnittenem Link per Suche ergänzt |
| [Well-Kept Secrets](https://well-kept-secrets.vercel.app) | Cybersecurity-Kurs fürs KI-Zeitalter: 80 Lektionen, von Krypto-Grundlagen bis Post-Quantum-TLS |
| [cisco-foundation-ai/Sec-ACE](https://github.com/cisco-foundation-ai/Sec-ACE) | Cisco-Benchmark: wie gut sind KI-Agenten bei Security-Aufgaben (Apache-2.0) |

## Prüfen & Abwehr

| Repo | Wofür |
|---|---|
| [sandhiveio/How-Could-I-Be-Hacked](https://github.com/sandhiveio/How-Could-I-Be-Hacked) | PR-Review mit Security-Checks aus echten Open-Source-Projekten; der Coding-Agent passt sie an den Diff an und führt sie lokal aus |
| [beenuar/AiSOC](https://github.com/beenuar/AiSOC) | Open-Source AI Security Operations Center (MIT): Alerts, Untersuchung, Cases mit KI-Agent |
| [ThreatDefence/agentic-attack-detections](https://github.com/ThreatDefence/agentic-attack-detections) | Erkennungsregeln, IOCs und Köder gegen Angriffe durch KI-Agenten-Frameworks (KQL, Sigma, Suricata, YARA, Splunk) |
| [huhusmang/Awesome-LLMs-for-Vulnerability-Detection](https://github.com/huhusmang/Awesome-LLMs-for-Vulnerability-Detection) | Sammlung von Forschung zu LLMs für Schwachstellenerkennung (Papers, Datasets, Benchmarks). Besitzer per Suche ergänzt |
| [Vyber07/cyber-security (Hugging Face)](https://huggingface.co/datasets/Vyber07/cyber-security) | Kleiner Cybersecurity-Wissensdatensatz (Q&A, JSON, Apache-2.0) |

## Offensive KI-Tools (nur autorisiert, zum Verstehen der Abwehr)

| Repo | Wofür |
|---|---|
| [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX) | Selbst gehostete, LLM-gesteuerte Pentest-Plattform (AGPL-3.0). Im Screenshot war es ein Fork. Berichte nennen Sicherheitslücken im Tool selbst: nur isoliert betreiben |
| [BitterSecurity/Decepticon](https://github.com/BitterSecurity/Decepticon) | Autonomer Hacking-Agent für Red Teams: ein automatisiertes Team für Angriff und Abwehr (ca. 14k Sterne). Nur in eigener Testumgebung |
| [OpenOSINT/OpenOSINT](https://github.com/OpenOSINT/OpenOSINT) | OSINT-Toolkit für KI-Agenten (Skill, MCP, CLI), passiv per Default, MIT (ca. 2k Sterne). Personenbezogene Recherche: DSGVO beachten |

## Nachschlagen: Cybersecurity gegen KI-Security

Nach der Grafik oben, auf Deutsch zusammengefasst.

| | Klassische Cybersecurity | KI-Security |
|---|---|---|
| Zu schützen | Geräte, Daten, Anwendungen, Netze, Nutzer | Trainingsdaten, Modelle (Gewichte), GenAI-Apps (Chatbots, Agenten), KI-Pipelines (Training, Fine-Tuning, RAG), KI-Infrastruktur (GPUs, Cloud, APIs) |
| Angreifer | Hacker, Insider, Bots (Exploits, Phishing, Malware) | KI-spezifische Angriffe (Jailbreak, Prompt Injection, Data Poisoning, Modelldiebstahl) |
| Kontrollen | Firewalls, Zugriffskontrolle (IAM), Verschlüsselung, IDS/IPS, Endpoint-Schutz (EDR) | Ein-/Ausgabe-Guardrails, Modellzugriff (API-Keys, RBAC), Modell- und Datenschutz (Verschlüsselung, Wasserzeichen), Missbrauchs- und Inhaltsfilter, Monitoring und Red Teaming |
| Betrieb | SOC: erkennen (24/7), untersuchen, eindämmen, wiederherstellen, laufend überwachen | Modellnutzung überwachen, feindliche Eingaben erkennen, Missbrauch prüfen, Modellsicherheit bewerten, Richtlinien durchsetzen |
| Schwerpunkte | Vertraulichkeit, Integrität, Verfügbarkeit, Identitäts- und Zugriffsverwaltung, Risikomanagement | Modellsicherheit, Datensicherheit, verantwortungsvolle KI, Fairness/Bias, Datenschutz (PII, Datenabfluss) |
| Typische Bedrohungen | Malware, Phishing, Exploits, Datenpannen, Insider | Prompt Injection, Data Poisoning, Modelldiebstahl, Modellmissbrauch, Jailbreaking |

Kreislauf in beiden Fällen: **Angriff, erkennen und bewerten, reagieren bzw. abmildern (sperren, filtern, neu trainieren), absichern und verbessern.**
