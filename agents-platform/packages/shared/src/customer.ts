import type { CustomerConfig } from "./types";

const ID_RE = /^[a-z0-9-]{2,40}$/;

export function assertCustomerId(id: string): string {
  if (!ID_RE.test(id)) throw new Error(`Ungueltige Kunden-ID: ${id}`);
  return id;
}

/** R2-Schluessel immer mit Kunden-Praefix: so kann kein Code versehentlich fremde Daten lesen. */
export function customerKey(customerId: string, ...parts: string[]): string {
  return ["customers", assertCustomerId(customerId), ...parts].join("/");
}

const DEFAULTS: CustomerConfig = {
  language: "de",
  model: "claude-sonnet-5-5",
  maxRounds: 3,
  monthlyBudgetCents: 1000,
};

export async function getCustomerConfig(db: D1Database, customerId: string): Promise<CustomerConfig> {
  const row = await db
    .prepare("SELECT config FROM customers WHERE id = ?1")
    .bind(customerId)
    .first<{ config: string }>();
  if (!row) throw new Error(`Kunde nicht gefunden: ${customerId}`);
  return { ...DEFAULTS, ...(JSON.parse(row.config) as Partial<CustomerConfig>) };
}
