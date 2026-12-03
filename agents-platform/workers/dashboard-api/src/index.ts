/**
 * Status-API fuer die Struktur-Seite (/multiagent): liefert je Kunde Monatskosten, Budget,
 * Laeufe der letzten 30 Tage und Kosten je Agent. Nur lesend, keine Prompts, keine Eingaben, keine Ergebnisse.
 * Zugriff: Authorization: Bearer <DASHBOARD_TOKEN>.
 */
interface Env {
  DB: D1Database;
  DASHBOARD_TOKEN?: string;
  ALLOWED_ORIGIN: string;
}

const enc = new TextEncoder();

/** Zeitkonstanter Vergleich ueber SHA-256-Hashes. */
async function sameToken(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([a, b].map(async (s) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))));
  let diff = 0;
  for (let i = 0; i < ha!.length; i++) diff |= ha![i]! ^ hb![i]!;
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const cors = {
      "access-control-allow-origin": env.ALLOWED_ORIGIN,
      "access-control-allow-headers": "authorization",
      "access-control-allow-methods": "GET",
      vary: "origin",
    };
    const reply = (data: unknown, status = 200) =>
      new Response(JSON.stringify(data), { status, headers: { ...cors, "content-type": "application/json", "cache-control": "no-store" } });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    if (request.method !== "GET" || url.pathname !== "/status") return reply({ error: "not_found" }, 404);

    const token = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
    if (!env.DASHBOARD_TOKEN || !token || !(await sameToken(token, env.DASHBOARD_TOKEN))) return reply({ error: "unauthorized" }, 401);

    const [customers, spend, runs, last, agents] = await Promise.all([
      env.DB.prepare("SELECT id, name, config FROM customers ORDER BY id").all<{ id: string; name: string; config: string }>(),
      env.DB.prepare(
        "SELECT customer_id, COALESCE(SUM(cost_micro_eur),0) AS total FROM usage WHERE created_at >= strftime('%Y-%m-01','now') GROUP BY customer_id",
      ).all<{ customer_id: string; total: number }>(),
      env.DB.prepare(
        "SELECT customer_id, status, COUNT(*) AS n FROM runs WHERE created_at >= datetime('now','-30 days') GROUP BY customer_id, status",
      ).all<{ customer_id: string; status: string; n: number }>(),
      env.DB.prepare(
        "SELECT customer_id, status, created_at FROM runs r WHERE created_at = (SELECT MAX(created_at) FROM runs WHERE customer_id = r.customer_id) GROUP BY customer_id",
      ).all<{ customer_id: string; status: string; created_at: string }>(),
      env.DB.prepare(
        "SELECT customer_id, agent, COUNT(*) AS calls, SUM(cost_micro_eur) AS cost FROM usage WHERE created_at >= strftime('%Y-%m-01','now') GROUP BY customer_id, agent",
      ).all<{ customer_id: string; agent: string; calls: number; cost: number }>(),
    ]);

    return reply({
      customers: customers.results.map((c) => {
        let budgetCents = 0;
        try {
          budgetCents = Number((JSON.parse(c.config) as { monthlyBudgetCents?: number }).monthlyBudgetCents ?? 1000);
        } catch {
          /* defekte Konfiguration: Budget 0 anzeigen */
        }
        const l = last.results.find((x) => x.customer_id === c.id);
        return {
          id: c.id,
          budgetMicroEur: budgetCents * 10_000,
          spentMicroEur: spend.results.find((x) => x.customer_id === c.id)?.total ?? 0,
          runs30d: Object.fromEntries(runs.results.filter((x) => x.customer_id === c.id).map((x) => [x.status, x.n])),
          lastRunAt: l?.created_at ?? null,
          lastRunStatus: l?.status ?? null,
          perAgent: agents.results.filter((x) => x.customer_id === c.id).map((x) => ({ agent: x.agent, calls: x.calls, costMicroEur: x.cost })),
        };
      }),
    });
  },
} satisfies ExportedHandler<Env>;
