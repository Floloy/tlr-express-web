-- D1 schema for the TLR Express quote form.
-- Apply with: npx wrangler d1 execute <DB_NAME> --file server/schema.sql --remote
--
-- The Function in functions/api/quote.ts assumes this table exists and that
-- `reference` is unique.

CREATE TABLE IF NOT EXISTS quote_requests (
  id           TEXT PRIMARY KEY,
  reference    TEXT NOT NULL UNIQUE,
  created_at   TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'nuevo',
  doc_type     TEXT NOT NULL,
  doc_number   TEXT NOT NULL,
  name         TEXT NOT NULL,
  phone        TEXT NOT NULL,
  email        TEXT NOT NULL,
  cargo_type   TEXT NOT NULL,
  origin       TEXT NOT NULL,
  destination  TEXT NOT NULL,
  merchandise  TEXT NOT NULL,
  weight       TEXT NOT NULL DEFAULT '',
  notes        TEXT NOT NULL DEFAULT '',
  ip_hash      TEXT
);

CREATE INDEX IF NOT EXISTS idx_quote_requests_created_at
  ON quote_requests (created_at);
