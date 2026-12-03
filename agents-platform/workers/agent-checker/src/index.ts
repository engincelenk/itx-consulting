import { WorkerEntrypoint } from "cloudflare:workers";
import { callClaude, type AgentContext, type CheckResult, type CheckerApi, type LlmEnv } from "@itx/shared";

/** Gemeinsamer Pruefer-Agent: bewertet eine Fassung und gibt Freigabe + Feedback zurueck. */
export class CheckerAgent extends WorkerEntrypoint<LlmEnv> implements CheckerApi {
  async check(ctx: AgentContext, topic: string, draft: string): Promise<CheckResult> {
    const system =
      ctx.config.checkerPrompt ??
      `Du bist ein strenger Pruefer. Pruefe die Fassung auf Richtigkeit, Vollstaendigkeit und erfundene Angaben zum Thema. ` +
        `Antworte NUR mit JSON: {"approved": boolean, "feedback": string}. Feedback auf ${ctx.config.language}.`;
    const user = `Thema: ${topic}\n\nFassung:\n${draft}`;
    const { text, usage } = await callClaude(this.env, ctx, { agent: "checker", system, user, maxTokens: 500 });
    return { ...parseVerdict(text), usage };
  }
}

function parseVerdict(text: string): { approved: boolean; feedback: string } {
  const match = /\{[\s\S]*\}/.exec(text);
  try {
    const v = JSON.parse(match?.[0] ?? "") as { approved?: unknown; feedback?: unknown };
    return { approved: v.approved === true, feedback: typeof v.feedback === "string" ? v.feedback : "" };
  } catch {
    // Unlesbare Antwort -> sicherheitshalber nicht freigeben, Workflow versucht eine weitere Runde.
    return { approved: false, feedback: "Pruefer-Antwort war nicht lesbar." };
  }
}

export default {
  fetch: () => new Response("Nur per Service Binding erreichbar", { status: 404 }),
} satisfies ExportedHandler;
