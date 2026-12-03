// Erzeugt public/multiagent/registry.json (Website-Ordner) aus
//   - workers/*/wrangler.jsonc  (Namen, Service Bindings, Kunden-ID, Workflows, D1/R2)
//   - workers/*/src/index.ts    (oeffentliche RPC-Methoden der WorkerEntrypoints)
//   - registry/platform.json    (Texte: Rolle, Prompt-Zusammenfassung, Tools)
// Neue Worker erscheinen automatisch. Ohne Eintrag in platform.json werden sie als "nicht beschrieben" markiert.
// Aufruf: node scripts/build-registry.mjs [--check]   (--check: schreibt nichts, Exit 1 wenn veraltet/fehlerhaft)
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(root, "../public/multiagent/registry.json");
const check = process.argv.includes("--check");

// wrangler.jsonc: ganze Kommentarzeilen und Trailing Commas entfernen (Konvention in diesem Repo)
const parseJsonc = (s) => JSON.parse(s.replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1"));
const meta = parseJsonc(readFileSync(resolve(root, "registry/platform.json"), "utf8").replace(/^\s*\/\/.*$/gm, ""));

const errors = [];
const warnings = [];
const workers = [];

for (const dir of readdirSync(resolve(root, "workers")).sort()) {
  const cfgPath = resolve(root, "workers", dir, "wrangler.jsonc");
  if (!existsSync(cfgPath)) continue;
  const cfg = parseJsonc(readFileSync(cfgPath, "utf8"));
  const src = readFileSync(resolve(root, "workers", dir, cfg.main ?? "src/index.ts"), "utf8");
  const desc = meta.workers?.[cfg.name];
  if (!desc) warnings.push(`${cfg.name}: kein Eintrag in registry/platform.json (wird als "nicht beschrieben" angezeigt)`);

  const isOrchestrator = (cfg.workflows ?? []).length > 0;
  const entrypoints = [...src.matchAll(/class\s+(\w+)\s+extends\s+WorkerEntrypoint/g)].map((m) => m[1]);
  // Methoden: "async name(" mit 2 Leerzeichen Einrueckung = Klassenmethode, ohne "private"
  const methods = [...src.matchAll(/^ {2}async\s+(\w+)\s*\(/gm)].map((m) => m[1]);

  workers.push({
    id: cfg.name,
    dir,
    kind: desc?.kind ?? (isOrchestrator ? "orchestrator" : "agent"),
    title: desc?.title ?? cfg.name,
    role: desc?.role ?? null,
    promptSummary: desc?.promptSummary ?? null,
    tools: desc?.tools ?? [],
    notes: desc?.notes ?? null,
    described: Boolean(desc),
    customerId: cfg.vars?.CUSTOMER_ID ?? null,
    public: cfg.workers_dev !== false,
    entrypoints,
    rpcMethods: entrypoints.length ? methods : [],
    workflows: (cfg.workflows ?? []).map((w) => ({ name: w.name, className: w.class_name })),
    storage: [
      ...(cfg.d1_databases ?? []).map((d) => ({ type: "D1", name: d.database_name })),
      ...(cfg.r2_buckets ?? []).map((r) => ({ type: "R2", name: r.bucket_name })),
    ],
    calls: (cfg.services ?? []).map((s) => ({ binding: s.binding, target: s.service, entrypoint: s.entrypoint ?? null })),
  });
}

const ids = new Set(workers.map((w) => w.id));
for (const w of workers) for (const c of w.calls) if (!ids.has(c.target)) errors.push(`${w.id}: Service Binding ${c.binding} zeigt auf unbekannten Worker ${c.target}`);
for (const name of Object.keys(meta.workers ?? {})) if (!ids.has(name)) errors.push(`registry/platform.json: Worker ${name} existiert nicht in workers/*/wrangler.jsonc`);
const infra = new Set(Object.keys(meta.infrastructure ?? {}));
for (const e of meta.externalCalls ?? []) {
  if (!ids.has(e.from) && !infra.has(e.from)) errors.push(`externalCalls: unbekannter Start ${e.from}`);
  if (!ids.has(e.to) && !infra.has(e.to)) errors.push(`externalCalls: unbekanntes Ziel ${e.to}`);
}

const customerIds = [...new Set(workers.map((w) => w.customerId).filter(Boolean))].sort();
const customers = customerIds.map((id) => ({
  id,
  name: meta.customers?.[id]?.name ?? id,
  orchestrator: workers.find((w) => w.customerId === id)?.id,
}));

const registry = {
  // Kein Zeitstempel: gleiche Eingaben ergeben gleiche Datei (wichtig fuer --check)
  generatedFrom: "agents-platform/workers/*/wrangler.jsonc + agents-platform/registry/platform.json",
  customers,
  workers,
  infrastructure: Object.entries(meta.infrastructure ?? {}).map(([id, v]) => ({ id, ...v })),
  externalCalls: meta.externalCalls ?? [],
};
const text = JSON.stringify(registry, null, 2) + "\n";

warnings.forEach((w) => console.warn("Hinweis:", w));
errors.forEach((e) => console.error("Fehler:", e));
if (errors.length) process.exit(1);

if (check) {
  const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (current !== text) {
    console.error("public/multiagent/registry.json ist veraltet. Bitte `npm run registry` im Ordner agents-platform ausführen und die Datei einchecken.");
    process.exit(1);
  }
  console.log("registry.json aktuell.");
} else {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, text);
  console.log(`registry.json geschrieben: ${workers.length} Worker, ${customers.length} Kunden`);
}
