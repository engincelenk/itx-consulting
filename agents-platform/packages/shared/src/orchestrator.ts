import { authenticate } from "./auth";
import { customerKey, getCustomerConfig } from "./customer";
import { logger } from "./logger";
import type { OrchestratorEnv } from "./types";
import { isOverBudget, usageSummary } from "./usage";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

/**
 * HTTP-Schnittstelle eines Kunden-Orchestrators:
 *   POST /run          { "topic": "..." }  -> 202 { runId }
 *   GET  /run/:id      -> Status + Ergebnis
 *   GET  /usage        -> Verbrauch des laufenden Monats
 */
export const orchestratorHandler: ExportedHandler<OrchestratorEnv> = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const customerId = env.CUSTOMER_ID;

    if (url.pathname === "/health") return json({ ok: true });

    if (!(await authenticate(request, env.DB, customerId))) {
      logger.warn("auth_failed", { customerId, path: url.pathname });
      return json({ error: "unauthorized" }, 401);
    }

    if (request.method === "POST" && url.pathname === "/run") {
      const body = (await request.json().catch(() => null)) as { topic?: unknown } | null;
      const topic = typeof body?.topic === "string" ? body.topic.trim() : "";
      if (!topic || topic.length > 4000) return json({ error: "topic fehlt oder zu lang (max. 4000 Zeichen)" }, 400);

      const config = await getCustomerConfig(env.DB, customerId);
      if (await isOverBudget(env.DB, customerId, config.monthlyBudgetCents)) {
        return json({ error: "Monatsbudget ueberschritten" }, 402);
      }
      const runId = crypto.randomUUID();
      await env.DB.prepare("INSERT INTO runs (id, customer_id, status, input) VALUES (?1, ?2, 'running', ?3)")
        .bind(runId, customerId, topic)
        .run();
      await env.PIPELINE.create({ id: runId, params: { runId, topic } });
      logger.info("run_started", { customerId, runId });
      return json({ runId }, 202);
    }

    const runMatch = /^\/run\/([0-9a-f-]{36})$/.exec(url.pathname);
    if (request.method === "GET" && runMatch?.[1]) {
      const row = await env.DB
        .prepare("SELECT id, status, result_key, created_at, finished_at FROM runs WHERE id = ?1 AND customer_id = ?2")
        .bind(runMatch[1], customerId)
        .first<{ id: string; status: string; result_key: string | null; created_at: string; finished_at: string | null }>();
      if (!row) return json({ error: "not_found" }, 404);
      let result: unknown = null;
      // Zusaetzliche Absicherung: nur Objekte unter dem eigenen Kunden-Praefix lesen.
      if (row.result_key && row.result_key.startsWith(customerKey(customerId) + "/")) {
        result = await (await env.FILES.get(row.result_key))?.json();
      }
      return json({ ...row, result_key: undefined, result });
    }

    if (request.method === "GET" && url.pathname === "/usage") {
      return json({ customerId, month: new Date().toISOString().slice(0, 7), usage: await usageSummary(env.DB, customerId) });
    }

    return json({ error: "not_found" }, 404);
  },
};
