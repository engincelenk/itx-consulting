import { WorkerEntrypoint } from "cloudflare:workers";
import { callClaude, type AgentContext, type AgentResult, type LlmEnv, type ResearchApi } from "@itx/shared";

/** Gemeinsamer Recherche-Agent. Wird nur per Service Binding (RPC) von Orchestratoren aufgerufen. */
export class ResearchAgent extends WorkerEntrypoint<LlmEnv> implements ResearchApi {
  async research(ctx: AgentContext, topic: string, feedback?: string): Promise<AgentResult> {
    const system =
      ctx.config.researchPrompt ??
      `Du bist ein sorgfaeltiger Recherche-Assistent. Antworte auf ${ctx.config.language}, strukturiert und knapp. ` +
        `Kennzeichne Unsicherheiten, erfinde keine Quellen.`;
    const user = feedback
      ? `Thema: ${topic}\n\nRueckmeldung des Pruefers zur letzten Fassung (bitte beruecksichtigen):\n${feedback}`
      : `Thema: ${topic}`;
    const { text, usage } = await callClaude(this.env, ctx, { agent: "research", system, user, maxTokens: 1500 });
    return { output: text, usage };
  }
}

// Kein oeffentlicher HTTP-Zugang: workers_dev/routes sind in wrangler.jsonc deaktiviert.
export default {
  fetch: () => new Response("Nur per Service Binding erreichbar", { status: 404 }),
} satisfies ExportedHandler;
