import { logger } from "./logger";
import type { AgentContext, LlmEnv, Usage } from "./types";
import { computeCostMicroEur } from "./usage";

interface AnthropicResponse {
  content: { type: string; text?: string }[];
  usage: { input_tokens: number; output_tokens: number };
}

/**
 * Alle LLM-Aufrufe laufen ueber das Cloudflare AI Gateway (Provider "anthropic").
 * Vorteile: Logging, Caching, Rate Limits und Kosten pro Kunde ueber `cf-aig-metadata`.
 * Doku: https://developers.cloudflare.com/ai-gateway/usage/providers/anthropic/
 */
export async function callClaude(
  env: LlmEnv,
  ctx: AgentContext,
  p: { agent: string; system: string; user: string; maxTokens?: number },
): Promise<{ text: string; usage: Usage }> {
  const url = `https://gateway.ai.cloudflare.com/v1/${env.CF_ACCOUNT_ID}/${env.AI_GATEWAY_ID}/anthropic/v1/messages`;
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "anthropic-version": "2023-06-01",
    // Zuordnung im Gateway-Dashboard pro Kunde/Lauf (keine personenbezogenen Daten hier rein!)
    "cf-aig-metadata": JSON.stringify({ customerId: ctx.customerId, runId: ctx.runId, agent: p.agent }),
  };
  if (env.AI_GATEWAY_TOKEN) headers["cf-aig-authorization"] = `Bearer ${env.AI_GATEWAY_TOKEN}`;
  if (env.ANTHROPIC_API_KEY) headers["x-api-key"] = env.ANTHROPIC_API_KEY;

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: ctx.config.model,
      max_tokens: p.maxTokens ?? 1024,
      system: p.system,
      messages: [{ role: "user", content: p.user }],
    }),
  });

  if (!res.ok) {
    logger.error("llm_error", { customerId: ctx.customerId, runId: ctx.runId, agent: p.agent, status: res.status });
    throw new Error(`LLM-Aufruf fehlgeschlagen (HTTP ${res.status})`);
  }
  const data = (await res.json()) as AnthropicResponse;
  const text = data.content.filter((c) => c.type === "text").map((c) => c.text ?? "").join("");
  const usage: Usage = {
    model: ctx.config.model,
    inputTokens: data.usage.input_tokens,
    outputTokens: data.usage.output_tokens,
    costMicroEur: computeCostMicroEur(env, data.usage.input_tokens, data.usage.output_tokens),
  };
  logger.info("llm_call", { customerId: ctx.customerId, runId: ctx.runId, agent: p.agent, ...usage });
  return { text, usage };
}
