-- Beispieldaten (ohne Secrets). API-Key-Hash vorher mit `npm run newkey -- kunde-a` erzeugen
-- und unten ersetzen. Ausfuehren: wrangler d1 execute agents-platform-db --remote --file db/seed.example.sql
INSERT INTO customers (id, name, config) VALUES
 ('kunde-a', 'Beispielkunde A GmbH',
  '{"language":"de","model":"claude-sonnet-5-5","maxRounds":3,"monthlyBudgetCents":5000}'),
 ('kunde-b', 'Beispielkunde B AG',
  '{"language":"de","model":"claude-haiku-5-5","maxRounds":2,"monthlyBudgetCents":2000,"researchPrompt":"Fasse knapp in Stichpunkten zusammen."}');

INSERT INTO api_keys (key_hash, customer_id, label) VALUES
 ('REPLACE_WITH_SHA256_HEX_OF_KUNDE_A_KEY', 'kunde-a', 'produktiv'),
 ('REPLACE_WITH_SHA256_HEX_OF_KUNDE_B_KEY', 'kunde-b', 'produktiv');
