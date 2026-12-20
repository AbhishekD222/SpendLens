-- SpendLens Postgres Schema (Neon / PostgreSQL)
-- Matches live Postgres tables and indexes for Step 10A/10B.

CREATE TABLE IF NOT EXISTS saved_reports (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'INR')),
  fx_config_json JSONB,
  workloads_json JSONB NOT NULL,
  analysis_json JSONB NOT NULL,
  monthly_baseline_usd NUMERIC NOT NULL,
  monthly_savings_usd NUMERIC NOT NULL,
  email TEXT,
  company TEXT,
  role TEXT,
  monthly_spend_band TEXT,
  wants_intro BOOLEAN NOT NULL DEFAULT FALSE,
  email_status TEXT NOT NULL DEFAULT 'not_requested' CHECK (
    email_status IN ('not_requested', 'sent', 'sandbox_skipped', 'failed')
  )
);

CREATE TABLE IF NOT EXISTS price_drop_alerts (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  email TEXT NOT NULL,
  report_id TEXT REFERENCES saved_reports(id) ON DELETE SET NULL,
  monthly_baseline_usd NUMERIC,
  notes TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS price_drop_alerts_email_report_idx
  ON price_drop_alerts (LOWER(email), COALESCE(report_id, ''));

CREATE TABLE IF NOT EXISTS intake_daily_spend (
  utc_date DATE PRIMARY KEY,
  reserved_usd NUMERIC NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS intake_ip_events (
  id BIGSERIAL PRIMARY KEY,
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS intake_ip_events_lookup_idx
  ON intake_ip_events (ip_hash, created_at);
