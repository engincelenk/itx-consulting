import type { LlmEnv, Usage } from "./types";

export function computeCostMicroEur(
  env: Pick<LlmEnv, "PRICE_IN_EUR_PER_MTOK" | "PRICE_OUT_EUR_PER_MTOK">,
  inputTokens: number,
  outputTokens: number,
): number {
  // EUR je 1 Mio. Tokens == Mikro-EUR je Token
  const pIn = Number(env.PRICE_IN_EUR_PER_MTOK ?? "3");
  const pOut = Number(env.PRICE_OUT_EUR_PER_MTOK ?? "15");
  return Math.round(inputTokens * pIn + outputTokens * pOut);
}

/** Idempotent: gleicher `id` (z. B. "<run>:research-1") wird bei Wiederholung ueberschrieben. */
export async function recordUsage(
  db: D1Database,
  p: { id: string; customerId: string; runId: string; agent: string; usage: Usage },
): Promise<void> {
  await db
    .prepare(
      `INSERT OR REPLACE INTO usage (id, customer_id, run_id, agent, model, input_tokens, output_tokens, cost_micro_eur)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`,
    )
    .bind(p.id, p.customerId, p.runId, p.agent, p.usage.model, p.usage.inputTokens, p.usage.outputTokens, p.usage.costMicroEur)
    .run();
}

export async function monthlySpendMicroEur(db: D1Database, customerId: string): Promise<number> {
  const row = await db
    .prepare(
      `SELECT COALESCE(SUM(cost_micro_eur), 0) AS total FROM usage
       WHERE customer_id = ?1 AND created_at >= strftime('%Y-%m-01', 'now')`,
    )
    .bind(customerId)
    .first<{ total: number }>();
  return row?.total ?? 0;
}

export async function isOverBudget(db: D1Database, customerId: string, budgetCents: number): Promise<boolean> {
  const spent = await monthlySpendMicroEur(db, customerId);
  return spent >= budgetCents * 10_000; // 1 Cent = 10_000 Mikro-EUR
}

export async function usageSummary(db: D1Database, customerId: string) {
  const { results } = await db
    .prepare(
      `SELECT agent, COUNT(*) AS calls, SUM(input_tokens) AS input_tokens,
              SUM(output_tokens) AS output_tokens, SUM(cost_micro_eur) AS cost_micro_eur
       FROM usage WHERE customer_id = ?1 AND created_at >= strftime('%Y-%m-01', 'now')
       GROUP BY agent`,
    )
    .bind(customerId)
    .all();
  return results;
}
