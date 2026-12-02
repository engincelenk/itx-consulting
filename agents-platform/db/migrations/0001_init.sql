-- Gemeinsame Tabellen. JEDE Zeile gehoert genau einem Kunden (customer_id).
-- Alle Abfragen im Code filtern zwingend auf customer_id.

CREATE TABLE customers (
  id TEXT PRIMARY KEY,                       -- z. B. 'kunde-a'
  name TEXT NOT NULL,
  config TEXT NOT NULL DEFAULT '{}',         -- JSON: Sprache, Modell, Prompts, Budget ...
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE api_keys (
  key_hash TEXT PRIMARY KEY,                 -- SHA-256 (hex) des API-Keys, nie der Klartext
  customer_id TEXT NOT NULL REFERENCES customers(id),
  label TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_api_keys_customer ON api_keys(customer_id);

CREATE TABLE runs (
  id TEXT PRIMARY KEY,                       -- = Workflow-Instanz-ID
  customer_id TEXT NOT NULL REFERENCES customers(id),
  status TEXT NOT NULL,                      -- running | done | not_approved | failed
  input TEXT NOT NULL,
  result_key TEXT,                           -- R2-Schluessel: customers/<id>/runs/<run>.json
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT
);
CREATE INDEX idx_runs_customer ON runs(customer_id, created_at);

CREATE TABLE usage (
  id TEXT PRIMARY KEY,                       -- '<run>:<step>' -> idempotent bei Wiederholungen
  customer_id TEXT NOT NULL REFERENCES customers(id),
  run_id TEXT,
  agent TEXT NOT NULL,
  model TEXT NOT NULL,
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  cost_micro_eur INTEGER NOT NULL,           -- 1_000_000 = 1 EUR
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_usage_customer ON usage(customer_id, created_at);
