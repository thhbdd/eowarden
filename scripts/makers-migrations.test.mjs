import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import {
  MAX_MAKERS_SQL_CHARS,
  OUTPUT_DIR,
  convertD1SchemaToPostgres,
  renderMakersMigrations,
} from './generate-makers-migrations.mjs';

test('checked-in Makers migrations match their sources', async () => {
  const expected = await renderMakersMigrations();
  const committed = (await readdir(OUTPUT_DIR)).filter((name) => name.endsWith('.sql')).sort();
  assert.deepEqual(committed, [...expected.keys()].sort());

  for (const [name, sql] of expected) {
    const committedSql = await readFile(join(OUTPUT_DIR, name), 'utf8');
    assert.equal(
      committedSql.replace(/\r\n?/g, '\n'),
      sql,
      `${name} is stale; run npm run migrations:makers`,
    );
    assert.ok(sql.length <= MAX_MAKERS_SQL_CHARS, `${name} exceeds the Makers SQL limit`);
  }
});

test('PostgreSQL schema is converted from the D1 baseline', async () => {
  const schema = (await renderMakersMigrations()).get('0001_schema.sql');
  assert.doesNotMatch(schema, /^\s*PRAGMA\b/im);
  assert.doesNotMatch(schema, /\bINTEGER\b/i);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS users \(/);
  assert.match(schema, /kdf_iterations BIGINT NOT NULL/);
  assert.match(schema, /expires_at BIGINT NOT NULL/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS used_attachment_download_tokens/);
  assert.match(schema, /CREATE INDEX IF NOT EXISTS idx_sends_user_updated_id/);
});

test('Makers bootstrap keeps the signed RPC and permission hardening', async () => {
  const sql = (await renderMakersMigrations()).get('0002_makers.sql');
  assert.match(sql, /ALTER TABLE users ADD COLUMN IF NOT EXISTS yubikey_key1 TEXT;/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS nw_database_signing_key/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION nw_execute\(payload TEXT, signature TEXT\)/);
  assert.match(sql, /REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated, service_role;/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION nw_execute\(TEXT, TEXT\) TO service_role;/);
});

test('generator rejects SQLite statements it cannot port', () => {
  assert.throws(
    () => convertD1SchemaToPostgres('PRAGMA foreign_keys = ON;\nVACUUM;\nCREATE TABLE sample (count INTEGER);'),
    /Unsupported SQLite prelude statement: VACUUM;/,
  );
  assert.match(
    convertD1SchemaToPostgres('PRAGMA foreign_keys = ON;\r\nCREATE TABLE sample (count INTEGER);\r\n'),
    /CREATE TABLE sample \(count BIGINT\);\n$/,
  );
});
