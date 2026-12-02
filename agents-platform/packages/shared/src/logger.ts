/** Strukturiertes JSON-Logging (Cloudflare Workers Logs durchsuchbar nach customerId/runId). */
export interface LogFields {
  customerId?: string;
  runId?: string;
  [key: string]: unknown;
}

export function log(level: "info" | "warn" | "error", msg: string, fields: LogFields = {}): void {
  // Niemals Prompts, Antworten oder API-Keys loggen (DSGVO / Datensparsamkeit).
  console.log(JSON.stringify({ level, msg, ts: new Date().toISOString(), ...fields }));
}

export const logger = {
  info: (msg: string, f?: LogFields) => log("info", msg, f),
  warn: (msg: string, f?: LogFields) => log("warn", msg, f),
  error: (msg: string, f?: LogFields) => log("error", msg, f),
};
