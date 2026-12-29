-- BLAKTY Local Network (Espace Graveur / Dispatch) — Relational Migration Draft
-- Target: Cloudflare D1 (SQLite) or PostgreSQL (adapt TIMESTAMPTZ / JSONB accordingly).
-- Status: Reference schema matching src/types/partnerNetwork.ts. NOT executed by the POC JSON store.

CREATE TABLE IF NOT EXISTS pilot_rollout_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  pilot_cities_json TEXT NOT NULL,
  restrict_to_pilot_cities INTEGER NOT NULL DEFAULT 1,
  default_offer_ttl_seconds INTEGER NOT NULL DEFAULT 300,
  max_cascade_attempts INTEGER NOT NULL DEFAULT 5,
  default_commission_rate_pct REAL NOT NULL DEFAULT 12.0,
  require_verified_docs_for_active INTEGER NOT NULL DEFAULT 1,
  require_pin_on_handoff INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS partners (
  id TEXT PRIMARY KEY,
  data_origin TEXT NOT NULL CHECK (data_origin IN ('MOCK_PILOT_DATA', 'LIVE')),
  status TEXT NOT NULL CHECK (status IN ('REGISTERED', 'VERIFIED', 'ACTIVE_PARTNER', 'SUSPENDED')),
  trade_name TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  registration_ref TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  coverage_radius_km REAL NOT NULL DEFAULT 15,
  phone TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  hours_json TEXT NOT NULL,
  services_json TEXT NOT NULL,
  format_rates_json TEXT NOT NULL,
  delivery_fee_dh REAL NOT NULL DEFAULT 0,
  installation_fee_dh REAL NOT NULL DEFAULT 0,
  daily_capacity INTEGER NOT NULL DEFAULT 10,
  today_order_count INTEGER NOT NULL DEFAULT 0,
  is_open_manual INTEGER NOT NULL DEFAULT 1,
  dispatch_paused INTEGER NOT NULL DEFAULT 0,
  commission_rate_pct REAL NOT NULL DEFAULT 12.0,
  rating_avg REAL NOT NULL DEFAULT 0,
  rating_count INTEGER NOT NULL DEFAULT 0,
  acceptance_rate_pct REAL NOT NULL DEFAULT 100,
  sla_on_time_pct REAL NOT NULL DEFAULT 100,
  created_at TEXT NOT NULL,
  verified_at TEXT,
  activated_at TEXT,
  suspended_reason TEXT
);

CREATE INDEX IF NOT EXISTS idx_partners_status_city ON partners (status, city);

CREATE TABLE IF NOT EXISTS partner_verification_docs (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_key TEXT NOT NULL UNIQUE, -- Private object bucket key ONLY (never public URL)
  status TEXT NOT NULL CHECK (status IN ('uploaded', 'verified', 'rejected', 'purged')),
  uploaded_at TEXT NOT NULL,
  reviewed_by TEXT,
  reviewed_at TEXT,
  rejection_reason TEXT
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  data_origin TEXT NOT NULL CHECK (data_origin IN ('MOCK_PILOT_DATA', 'LIVE')),
  routing_mode TEXT NOT NULL CHECK (routing_mode IN ('nearest_partner', 'smart_match', 'direct_blakty')),
  status TEXT NOT NULL CHECK (status IN (
    'REQUESTED', 'OFFERED', 'ACCEPTED', 'IN_PRODUCTION', 'READY', 'COMPLETED',
    'REJECTED', 'EXPIRED', 'CANCELLED', 'DISPUTED', 'REFUNDED'
  )),
  customer_user_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  customer_lat REAL,
  customer_lng REAL,
  plate_json TEXT NOT NULL,
  fulfillment_service TEXT NOT NULL CHECK (fulfillment_service IN ('pickup', 'delivery', 'installation')),
  kyc_required INTEGER NOT NULL DEFAULT 0,
  assigned_partner_id TEXT REFERENCES partners(id),
  handoff_pin_hash TEXT,
  pricing_snapshot_json TEXT NOT NULL,     -- Frozen server-computed snapshot
  commission_snapshot_json TEXT,           -- Frozen commission snapshot once assigned/completed
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  completed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders (customer_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_partner_status ON orders (assigned_partner_id, status);

CREATE TABLE IF NOT EXISTS kyc_documents (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_key TEXT NOT NULL UNIQUE, -- Private object bucket key ONLY
  status TEXT NOT NULL CHECK (status IN ('uploaded', 'verified', 'rejected', 'purged')),
  uploaded_at TEXT NOT NULL,
  purged_at TEXT
);

CREATE TABLE IF NOT EXISTS dispatch_offers (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  partner_id TEXT NOT NULL REFERENCES partners(id),
  attempt_order INTEGER NOT NULL,
  rank_score REAL NOT NULL,
  distance_km REAL NOT NULL,
  quoted_total_dh REAL NOT NULL,
  estimated_eta_minutes INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('OFFERED', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'SUPERSEDED')),
  offered_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  responded_at TEXT,
  decline_reason TEXT,
  UNIQUE (order_id, partner_id, attempt_order)
);

CREATE INDEX IF NOT EXISTS idx_dispatch_offers_partner ON dispatch_offers (partner_id, status, expires_at);
CREATE INDEX IF NOT EXISTS idx_dispatch_offers_order ON dispatch_offers (order_id, attempt_order);

-- Immutable append-only ledger (one row per completed order via UNIQUE(order_id))
CREATE TABLE IF NOT EXISTS commission_ledger (
  ledger_id TEXT PRIMARY KEY,
  data_origin TEXT NOT NULL CHECK (data_origin IN ('MOCK_PILOT_DATA', 'LIVE')),
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),
  partner_id TEXT NOT NULL REFERENCES partners(id),
  order_total_dh REAL NOT NULL,
  commission_rate_pct REAL NOT NULL,
  commission_amount_dh REAL NOT NULL,
  partner_payout_dh REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'MAD',
  snapshot_hash TEXT NOT NULL,
  settlement_status TEXT NOT NULL CHECK (settlement_status IN ('accrued', 'pending_payout', 'settled', 'disputed', 'refunded')),
  locked_at TEXT NOT NULL,
  settled_at TEXT,
  settled_by TEXT,
  dispute_note TEXT
);

CREATE TABLE IF NOT EXISTS partner_reviews (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),
  partner_id TEXT NOT NULL REFERENCES partners(id),
  customer_user_id TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS network_order_transitions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor TEXT NOT NULL,
  role TEXT NOT NULL,
  note TEXT,
  occurred_at TEXT NOT NULL
);
