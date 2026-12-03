import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers";
import { NonRetryableError } from "cloudflare:workflows";
import { customerKey, getCustomerConfig } from "./customer";
import { logger } from "./logger";
import type { AgentContext, OrchestratorEnv, PipelinePayload } from "./types";
import { isOverBudget, recordUsage } from "./usage";

const RETRY = { retries: { limit: 3, delay: "10 seconds", backoff: "exponential" }, timeout: "2 minutes" } as const;

/**
 * Mehrstufiger Ablauf: Recherche -> Pruefung -> (bei Ablehnung) Recherche mit Feedback -> ...
 * Jeder Schritt wird von Workflows persistiert und bei Fehlern automatisch wiederholt.
 * Pro Kunde eine Unterklasse exportieren (siehe workers/orchestrator-kunde-*).
 */
export class PipelineWorkflow extends WorkflowEntrypoint<OrchestratorEnv, PipelinePayload> {
  async run(event: WorkflowEvent<PipelinePayload>, step: WorkflowStep) {
    const { runId, topic } = event.payload;
    const customerId = this.env.CUSTOMER_ID;
    const db = this.env.DB;
    const config = await step.do("lade-kundenkonfiguration", () => getCustomerConfig(db, customerId));
    const ctx: AgentContext = { customerId, runId, config };

    const guardBudget = async () => {
      if (await isOverBudget(db, customerId, config.monthlyBudgetCents)) {
        throw new NonRetryableError("Monatsbudget ueberschritten");
      }
    };

    try {
      let draft = "";
      let feedback: string | undefined;
      let approved = false;
      let round = 0;

      while (round < config.maxRounds && !approved) {
        round++;
        draft = await step.do(`recherche-${round}`, RETRY, async () => {
          await guardBudget();
          const r = await this.env.RESEARCH.research(ctx, topic, feedback);
          await recordUsage(db, { id: `${runId}:recherche-${round}`, customerId, runId, agent: "research", usage: r.usage });
          return r.output;
        });

        const verdict = await step.do(`pruefung-${round}`, RETRY, async () => {
          await guardBudget();
          const c = await this.env.CHECKER.check(ctx, topic, draft);
          await recordUsage(db, { id: `${runId}:pruefung-${round}`, customerId, runId, agent: "checker", usage: c.usage });
          return { approved: c.approved, feedback: c.feedback };
        });
        approved = verdict.approved;
        feedback = verdict.feedback;
      }

      const status = approved ? "done" : "not_approved";
      await step.do("ergebnis-speichern", RETRY, async () => {
        const key = customerKey(customerId, "runs", `${runId}.json`);
        await this.env.FILES.put(key, JSON.stringify({ runId, topic, rounds: round, approved, result: draft, feedback }), {
          httpMetadata: { contentType: "application/json" },
        });
        await db
          .prepare("UPDATE runs SET status = ?1, result_key = ?2, finished_at = datetime('now') WHERE id = ?3 AND customer_id = ?4")
          .bind(status, key, runId, customerId)
          .run();
      });
      logger.info("run_finished", { customerId, runId, status, rounds: round });
      return { status, rounds: round };
    } catch (err) {
      await step.do("fehler-vermerken", async () => {
        await db
          .prepare("UPDATE runs SET status = 'failed', finished_at = datetime('now') WHERE id = ?1 AND customer_id = ?2")
          .bind(runId, customerId)
          .run();
      });
      logger.error("run_failed", { customerId, runId });
      throw err;
    }
  }
}
