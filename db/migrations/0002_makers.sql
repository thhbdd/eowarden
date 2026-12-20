-- GENERATED FILE. Do not edit directly.
-- Regenerate with: npm run migrations:makers
-- Source: migrations/makers.sql
-- Makers-specific tables, signed nw_execute RPC and database permissions.

ALTER TABLE users ADD COLUMN IF NOT EXISTS yubikey_key1 TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS yubikey_key2 TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS yubikey_key3 TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS yubikey_key4 TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS yubikey_key5 TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS yubikey_nfc BIGINT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  count BIGINT NOT NULL,
  expires_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_expires ON rate_limit_buckets(expires_at);

CREATE TABLE IF NOT EXISTS nw_database_signing_key (
  singleton BOOLEAN PRIMARY KEY CHECK (singleton),
  key_value BYTEA NOT NULL
);

CREATE OR REPLACE FUNCTION json_extract(source TEXT, path TEXT)
RETURNS TEXT
LANGUAGE sql IMMUTABLE STRICT
SET search_path = pg_catalog, pg_temp
AS $func$
  SELECT source::jsonb ->> substring(path FROM 3)
$func$;

CREATE OR REPLACE FUNCTION json_remove(source TEXT, VARIADIC paths TEXT[])
RETURNS TEXT
LANGUAGE sql IMMUTABLE STRICT
SET search_path = pg_catalog, pg_temp
AS $func$
  SELECT (source::jsonb - ARRAY(SELECT substring(path FROM 3) FROM unnest(paths) AS path))::text
$func$;

-- Only the application signs SQL. Vault data and filter values stay in the
-- JSON parameter passed to EXECUTE USING. Each RPC is a PostgreSQL transaction.
CREATE OR REPLACE FUNCTION nw_execute(payload TEXT, signature TEXT)
RETURNS SETOF JSONB
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $func$
DECLARE
  signing_key BYTEA;
  entry JSONB;
  statement TEXT;
  statement_results JSONB;
  change_count BIGINT;
BEGIN
  SELECT key_value INTO signing_key FROM public.nw_database_signing_key WHERE singleton;
  IF signing_key IS NULL OR signature IS DISTINCT FROM
     encode(extensions.hmac(convert_to(payload, 'UTF8'), signing_key, 'sha256'), 'hex') THEN
    RAISE EXCEPTION 'Invalid database request signature' USING ERRCODE = '42501';
  END IF;

  FOR entry IN SELECT value FROM jsonb_array_elements(payload::jsonb)
  LOOP
    statement := entry ->> 'sql';
    statement_results := '[]'::jsonb;
    change_count := 0;
    IF (entry ->> 'read')::boolean THEN
      IF statement !~* '^\s*SELECT\s' THEN
        RAISE EXCEPTION 'Invalid read statement';
      END IF;
      EXECUTE format('SELECT coalesce(jsonb_agg(to_jsonb(r)), ''[]''::jsonb) FROM (%s) AS r', statement)
        INTO statement_results USING entry -> 'params';
    ELSE
      IF statement !~* '^\s*(INSERT|UPDATE|DELETE)\s' THEN
        RAISE EXCEPTION 'Invalid write statement';
      END IF;
      IF statement LIKE 'INSERT INTO users(%WHERE NOT EXISTS (SELECT 1 FROM users LIMIT 1)' THEN
        PERFORM pg_advisory_xact_lock(243427600);
      END IF;
      EXECUTE statement USING entry -> 'params';
      GET DIAGNOSTICS change_count = ROW_COUNT;
    END IF;
    RETURN NEXT jsonb_build_object('results', statement_results, 'success', true,
      'meta', jsonb_build_object('changes', change_count));
  END LOOP;
END;
$func$;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION json_extract(TEXT, TEXT), json_remove(TEXT, TEXT[]), nw_execute(TEXT, TEXT)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION nw_execute(TEXT, TEXT) TO service_role;
