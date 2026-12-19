-- Run once with npm run db:migrate. All access goes through the server.
CREATE TABLE IF NOT EXISTS bond_attempts (
  id uuid NOT NULL,
  session_hash text NOT NULL CHECK (length(session_hash) = 64),
  mission_id text NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (session_hash, id)
);
CREATE INDEX IF NOT EXISTS bond_attempts_owner_date ON bond_attempts (session_hash, created_at DESC);
CREATE TABLE IF NOT EXISTS bond_rate_limits (
  bucket text NOT NULL,
  window_id bigint NOT NULL,
  hits integer NOT NULL DEFAULT 1 CHECK (hits > 0),
  PRIMARY KEY (bucket, window_id)
);
-- No public role receives access; application credentials remain server-side.
REVOKE ALL ON bond_attempts, bond_rate_limits FROM PUBLIC;
