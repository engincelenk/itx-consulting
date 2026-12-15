#!/usr/bin/env python3
"""Erzeugt docs/meine-repos.md aus den öffentlichen GitHub-Repos eines Nutzers.

Gruppiert nach dem ersten GitHub-Topic (ohne Topic: "Sonstige").
Aufruf: python scripts/gen_repos.py [nutzer]   (Token optional via GITHUB_TOKEN)
Fällt bei Fehlern (z. B. Rate-Limit) auf die vorhandene Datei zurück und bricht den Build nicht ab.
"""
import json, os, sys, urllib.request
from collections import defaultdict
from pathlib import Path

user = sys.argv[1] if len(sys.argv) > 1 else "engincelenk"
out = Path(__file__).resolve().parent.parent / "docs" / "meine-repos.md"

def fetch():
    repos, page = [], 1
    while True:
        req = urllib.request.Request(
            f"https://api.github.com/users/{user}/repos?per_page=100&page={page}&type=owner",
            headers={"Accept": "application/vnd.github+json", "User-Agent": "wissen-build"})
        if os.environ.get("GITHUB_TOKEN"):
            req.add_header("Authorization", "Bearer " + os.environ["GITHUB_TOKEN"])
        with urllib.request.urlopen(req, timeout=20) as r:
            batch = json.load(r)
        repos += batch
        if len(batch) < 100:
            return repos
        page += 1

try:
    repos = [r for r in fetch() if not r["fork"] and not r["archived"] and not r["private"]]
except Exception as e:
    print(f"WARN: GitHub-API nicht erreichbar ({e}); Seite bleibt unverändert", file=sys.stderr)
    sys.exit(0)

groups = defaultdict(list)
for r in sorted(repos, key=lambda r: r["name"].lower()):
    groups[(r.get("topics") or ["sonstige"])[0]].append(r)

lines = ["# Meine Repos", "",
         f"Automatisch erzeugt aus den öffentlichen Repos von [{user}](https://github.com/{user}), gruppiert nach dem ersten GitHub-Topic. "
         "Neues Repo einordnen: auf GitHub ein Topic setzen.", ""]
for topic in sorted(groups, key=lambda t: (t == "sonstige", t)):
    lines += [f"## {topic.replace('-', ' ').title()}", "", "| Repo | Beschreibung | Sprache |", "|---|---|---|"]
    for r in groups[topic]:
        desc = (r.get("description") or "").replace("|", "\\|")
        lines.append(f"| [{r['name']}]({r['html_url']}) | {desc} | {r.get('language') or ''} |")
    lines.append("")
out.write_text("\n".join(lines), encoding="utf-8")
print(f"{len(repos)} Repos geschrieben")
