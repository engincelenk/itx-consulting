import { assertCustomerId } from "./customer";

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Prueft `Authorization: Bearer <key>` gegen die gehashten Keys in D1.
 * Der Key muss zu GENAU dem Kunden dieses Workers gehoeren (CUSTOMER_ID).
 * Gibt true/false zurueck; Details nie an den Aufrufer geben.
 */
export async function authenticate(
  request: Request,
  db: D1Database,
  customerId: string,
): Promise<boolean> {
  assertCustomerId(customerId);
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  if (!match?.[1]) return false;
  const hash = await sha256Hex(match[1]);
  const row = await db
    .prepare("SELECT 1 AS ok FROM api_keys WHERE key_hash = ?1 AND customer_id = ?2 AND active = 1")
    .bind(hash, customerId)
    .first();
  return row !== null;
}
