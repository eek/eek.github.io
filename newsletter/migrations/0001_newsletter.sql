-- Subscribers with double opt-in (GDPR-clean: unsubscribe deletes the row, unconfirmed rows expire after 48h).
CREATE TABLE IF NOT EXISTS subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active')),
  -- SHA-256 (base64url) of the confirmation token sent by email; plaintext token never stored.
  confirm_hash TEXT UNIQUE,
  confirm_expires TEXT,
  confirm_sent_at TEXT,
  -- Set when a transient email error occurs; retried by the 15-minute cron.
  confirm_queued_at TEXT,
  created_at TEXT NOT NULL,
  confirmed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_subscribers_status ON subscribers (status, confirmed_at);
CREATE INDEX IF NOT EXISTS idx_subscribers_queue ON subscribers (confirm_queued_at) WHERE confirm_queued_at IS NOT NULL;

-- Saved newsletter editions (keyed by post slug) so batch sending is resumable and idempotent.
CREATE TABLE IF NOT EXISTS editions (
  slug TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  html TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Delivery log guaranteeing each subscriber receives an edition at most once.
CREATE TABLE IF NOT EXISTS sent_log (
  edition_slug TEXT NOT NULL,
  subscriber_id TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  PRIMARY KEY (edition_slug, subscriber_id),
  FOREIGN KEY (subscriber_id) REFERENCES subscribers(id) ON DELETE CASCADE
);
