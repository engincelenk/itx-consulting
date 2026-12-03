/** Kundenkonfiguration (liegt als JSON in der D1-Tabelle `customers`). */
export interface CustomerConfig {
  language: string;
  /** Anthropic-Modellname, z. B. "claude-sonnet-5-5" */
  model: string;
  /** Max. Durchlaeufe Recherche -> Pruefung (Wiederholung bei Ablehnung) */
  maxRounds: number;
  /** Monatsbudget in Euro-Cent; bei Ueberschreitung werden Aufrufe gestoppt */
  monthlyBudgetCents: number;
  researchPrompt?: string;
  checkerPrompt?: string;
}

/** Kontext, der bei jedem Agent-Aufruf mitgegeben wird. */
export interface AgentContext {
  customerId: string;
  runId: string;
  config: CustomerConfig;
}

export interface Usage {
  model: string;
  inputTokens: number;
  outputTokens: number;
  /** Mikro-Euro (1_000_000 = 1 EUR) */
  costMicroEur: number;
}

export interface AgentResult {
  output: string;
  usage: Usage;
}

export interface CheckResult {
  approved: boolean;
  feedback: string;
  usage: Usage;
}

/** RPC-Schnittstelle des Recherche-Agenten (per Service Binding aufgerufen). */
export interface ResearchApi {
  research(ctx: AgentContext, topic: string, feedback?: string): Promise<AgentResult>;
}

/** RPC-Schnittstelle des Pruefer-Agenten. */
export interface CheckerApi {
  check(ctx: AgentContext, topic: string, draft: string): Promise<CheckResult>;
}

/** Service Binding mit typisierten RPC-Methoden. */
export type RpcService<T> = Fetcher & T;

/** Bindings der LLM-Aufrufe ueber das AI Gateway. */
export interface LlmEnv {
  CF_ACCOUNT_ID: string;
  AI_GATEWAY_ID: string;
  /** Secret: Token, falls das Gateway "Authenticated Gateway" nutzt */
  AI_GATEWAY_TOKEN?: string;
  /** Secret: Anthropic-Key. Entfaellt, wenn der Key im Gateway hinterlegt ist (BYOK). */
  ANTHROPIC_API_KEY?: string;
  /** Platzhalterpreise in EUR je 1 Mio. Tokens -- vor Produktivbetrieb pruefen! */
  PRICE_IN_EUR_PER_MTOK?: string;
  PRICE_OUT_EUR_PER_MTOK?: string;
}

export interface OrchestratorEnv extends LlmEnv {
  CUSTOMER_ID: string;
  DB: D1Database;
  FILES: R2Bucket;
  PIPELINE: Workflow<PipelinePayload>;
  RESEARCH: RpcService<ResearchApi>;
  CHECKER: RpcService<CheckerApi>;
}

export interface PipelinePayload {
  runId: string;
  topic: string;
}
