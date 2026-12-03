// Schneller Plausibilitaetscheck: alle wrangler.jsonc parsen und typische Fehler finden.
import { readdirSync, readFileSync } from "node:fs";

const strip = (s) => s.replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1");
let bad = 0;
for (const dir of readdirSync("workers")) {
  const cfg = JSON.parse(strip(readFileSync(`workers/${dir}/wrangler.jsonc`, "utf8")));
  const needs = ["name", "main", "compatibility_date"];
  for (const k of needs) if (!cfg[k]) { console.error(`${dir}: ${k} fehlt`); bad++; }
  const text = readFileSync(`workers/${cfg.main ? dir : dir}/${cfg.main}`, "utf8");
  for (const w of cfg.workflows ?? []) {
    if (!text.includes(`class ${w.class_name} `)) { console.error(`${dir}: Workflow-Klasse ${w.class_name} nicht exportiert`); bad++; }
  }
  for (const s of cfg.services ?? []) console.log(`${dir}: ${s.binding} -> ${s.service}#${s.entrypoint}`);
}
console.log(bad ? `${bad} Problem(e)` : "wrangler-Configs OK");
process.exit(bad ? 1 : 0);
