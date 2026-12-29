// Baut wissen/out/index.html: eine einzelne, schlichte Seite aus src/content/*.md
// plus automatisch erzeugter Liste der eigenen GitHub-Repos.
// Verschlüsselt wird danach in der Pipeline (staticrypt), siehe .github/workflows/pages.yml.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { marked } from "marked";

const USER = "engincelenk";
const REPO = "engincelenk/itx-consulting", BRANCH = "main";
const marked_umd = readFileSync("node_modules/marked/lib/marked.umd.js", "utf8");
const editor = readFileSync("editor.js", "utf8");
const order = [
  "index", "git-repos/index", "git-repos/buero", "git-repos/ki", "git-repos/security", "git-repos/ki-security",
  "git-repos/devops", "git-repos/video-animation",
  "it-wissen/index", "it-wissen/ki-agenten", "it-wissen/ai-development-patterns", "it-wissen/git", "it-wissen/linux", "web-tools", "projekte", "meine-repos", "eingang",
];
const idOf = p => p.replace(/\/index$/, "").replace(/\//g, "-");
const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

async function reposMarkdown() {
  const head = `# Meine Repos\n\nAutomatisch aus den öffentlichen Repos von [${USER}](https://github.com/${USER}), gruppiert nach dem ersten GitHub-Topic. Neues Repo einordnen: auf GitHub ein Topic setzen.\n`;
  try {
    const headers = { Accept: "application/vnd.github+json", "User-Agent": "wissen-build" };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    let repos = [];
    for (let page = 1; ; page++) {
      const r = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&page=${page}&type=owner`, { headers });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const b = await r.json();
      repos = repos.concat(b);
      if (b.length < 100) break;
    }
    repos = repos.filter(r => !r.fork && !r.archived && !r.private).sort((a, b) => a.name.localeCompare(b.name));
    const groups = {};
    for (const r of repos) (groups[r.topics?.[0] || "sonstige"] ||= []).push(r);
    const keys = Object.keys(groups).sort((a, b) => (a === "sonstige") - (b === "sonstige") || a.localeCompare(b));
    let md = head;
    for (const k of keys) {
      md += `\n## ${k.replace(/-/g, " ")}\n\n| Repo | Beschreibung | Sprache |\n|---|---|---|\n`;
      for (const r of groups[k]) md += `| [${r.name}](${r.html_url}) | ${(r.description || "").replace(/\|/g, "\\|")} | ${r.language || ""} |\n`;
    }
    return md;
  } catch (e) {
    console.warn(`WARN: GitHub-API nicht erreichbar (${e.message}); Repo-Liste leer`);
    return head + `\nListe beim letzten Build nicht abrufbar.\n`;
  }
}

const ids = new Set(order.map(idOf));
let body = "", toc = "";
const sources = {};
for (const p of order) {
  let md = p === "meine-repos" ? await reposMarkdown() : readFileSync(`src/content/${p}.md`, "utf8");
  // interne .md-Links -> Anker
  md = md.replace(/\]\((?:\.\.\/)?([\w/-]+?)(\.md)\)/g, (m, t) => {
    const a = [...ids].find(i => i === idOf(t) || i.endsWith("-" + idOf(t)) || idOf(t).endsWith(i));
    return a ? `](#${a})` : m;
  });
  // Bilder aus src/content/img als data:-URI einbetten (die Seite ist eine einzelne verschlüsselte Datei)
  const html = marked.parse(md).replace(/src="img\/([\w.-]+)"/g, (m, f) => {
    const mime = f.endsWith(".png") ? "image/png" : "image/jpeg";
    return `src="data:${mime};base64,${readFileSync(`src/content/img/${f}`).toString("base64")}"`;
  });
  const title = (md.match(/^# (.+)$/m) || [, p])[1];
  const id = idOf(p);
  const editable = p !== "meine-repos";
  if (editable) sources[id] = { path: `wissen/src/content/${p}.md`, md: readFileSync(`src/content/${p}.md`, "utf8") };
  toc += `<a href="#${id}"${p.includes("/") && !p.endsWith("/index") ? ' class="sub"' : ""}>${esc(title)}</a>`;
  body += `<section id="${id}" data-edit="${editable ? 1 : 0}"><div class="view">${html}</div></section>\n`;
}

const page = `<!doctype html>
<html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>ITx Wissen</title>
<style>
:root{color-scheme:light dark;--bg:#fff;--fg:#1c2128;--mut:#667;--ac:#0b6bcb;--bd:#d8dee4;--cd:#f6f8fa}
@media(prefers-color-scheme:dark){:root{--bg:#0d1117;--fg:#e6edf3;--mut:#9aa7b4;--ac:#58a6ff;--bd:#30363d;--cd:#161b22}}
body{margin:0;font:16px/1.6 system-ui,sans-serif;background:var(--bg);color:var(--fg);display:flex;min-height:100vh}
nav{width:15rem;flex:none;padding:1.5rem 1rem;border-right:1px solid var(--bd);position:sticky;top:0;height:100vh;box-sizing:border-box;overflow:auto}
nav b{display:block;margin-bottom:1rem}nav a{display:block;padding:.2rem 0;color:var(--fg);text-decoration:none}
nav a.sub{padding-left:1rem;color:var(--mut);font-size:.92em}nav a:hover{color:var(--ac)}
main{max-width:52rem;padding:1.5rem 2rem 4rem;min-width:0}
section{padding-bottom:1.5rem;border-bottom:1px solid var(--bd);margin-bottom:1.5rem}
a{color:var(--ac)}table{border-collapse:collapse;display:block;overflow-x:auto}td,th{border:1px solid var(--bd);padding:.35rem .7rem;text-align:left}
.bar{display:flex;gap:.4rem;flex-wrap:wrap;margin:.5rem 0}button{font:inherit;padding:.25rem .7rem;border:1px solid var(--bd);background:var(--cd);color:var(--fg);border-radius:6px;cursor:pointer}button.pri{background:var(--ac);color:#fff;border-color:var(--ac)}
.ed{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.ed textarea{width:100%;min-height:22rem;box-sizing:border-box;font:14px/1.5 ui-monospace,monospace;background:var(--cd);color:var(--fg);border:1px solid var(--bd);border-radius:6px;padding:.7rem}.prev{border:1px solid var(--bd);border-radius:6px;padding:0 1rem;overflow:auto;max-height:30rem}
#msg{position:fixed;bottom:1rem;right:1rem;background:var(--cd);border:1px solid var(--bd);padding:.6rem 1rem;border-radius:8px;max-width:22rem;display:none}
@media(max-width:760px){.ed{grid-template-columns:1fr}}
pre{background:var(--cd);padding:1rem;overflow:auto;border-radius:6px}code{font-size:.92em}
@media(max-width:760px){body{display:block}nav{position:static;width:auto;height:auto;border:0;border-bottom:1px solid var(--bd)}main{padding:1rem}}
</style></head><body>
<nav><b>ITx Wissen</b>${toc}</nav>
<main>${body}</main>
<script>${marked_umd}</script>
<script>window.WIKI=${JSON.stringify({ repo: REPO, branch: BRANCH, ids: [...ids], sources }).replace(/</g, "\\u003c")};</script>
<script>${editor}</script>
</body></html>`;
mkdirSync("out", { recursive: true });
writeFileSync("out/index.html", page);
console.log("wissen/out/index.html geschrieben");
