// Erzeugt einen API-Key fuer einen Kunden. Den Klartext-Key nur EINMAL an den Kunden geben;
// in der Datenbank steht nur der Hash.
// Aufruf: npm run newkey -- kunde-a
import { randomBytes, createHash } from "node:crypto";

const customer = process.argv[2];
if (!customer || !/^[a-z0-9-]{2,40}$/.test(customer)) {
  console.error("Aufruf: npm run newkey -- <kunden-id>   (a-z, 0-9, Bindestrich)");
  process.exit(1);
}
const key = `itx_${customer}_${randomBytes(24).toString("hex")}`;
const hash = createHash("sha256").update(key).digest("hex");
console.log(`API-Key (nur einmal anzeigen): ${key}`);
console.log(`SQL:\nINSERT INTO api_keys (key_hash, customer_id, label) VALUES ('${hash}', '${customer}', 'produktiv');`);
