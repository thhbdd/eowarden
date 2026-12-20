import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = join(ROOT, 'migrations');

export const OUTPUT_DIR = join(ROOT, 'db', 'migrations');
// Makers ExecuteDatabaseStatement rejects SQL longer than 10,000 characters.
export const MAX_MAKERS_SQL_CHARS = 10_000;

const GENERATED_NOTICE = [
  '-- GENERATED FILE. Do not edit directly.',
  '-- Regenerate with: npm run migrations:makers',
];

function normalizeNewlines(source) {
  return source.replace(/\r\n?/g, '\n');
}

export function convertD1SchemaToPostgres(source) {
  const lines = normalizeNewlines(source).split('\n');
  const firstCreate = lines.findIndex((line) => /^CREATE\s/i.test(line));
  if (firstCreate === -1) {
    throw new Error('migrations/0001_init.sql does not contain a CREATE statement');
  }

  // The D1 file opens with a SQLite PRAGMA and a D1-specific header comment.
  // Only those and comments may precede the schema; fail loudly if that changes.
  const unsupportedPrelude = lines.slice(0, firstCreate)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('--') && !/^PRAGMA\b/i.test(line));
  if (unsupportedPrelude.length > 0) {
    throw new Error(`Unsupported SQLite prelude statement: ${unsupportedPrelude[0]}`);
  }

  const body = lines.slice(firstCreate).join('\n')
    .replace(/^PRAGMA\b[^\n]*\n?/gim, '')
    // PostgreSQL INTEGER is 32-bit. eowarden stores epoch milliseconds and
    // other large numbers in these columns, so every SQLite INTEGER becomes BIGINT.
    .replace(/\bINTEGER\b/gi, 'BIGINT')
    .trimEnd();

  if (!body) throw new Error('Converted PostgreSQL schema is empty');

  return [
    ...GENERATED_NOTICE,
    '-- Source: migrations/0001_init.sql',
    '-- PostgreSQL schema for EdgeOne Makers. Safe to re-run on every deployment.',
    '',
    body,
    '',
  ].join('\n');
}

function renderMakersBootstrap(source) {
  const body = normalizeNewlines(source).trimEnd();
  if (!body) throw new Error('migrations/makers.sql is empty');
  return [
    ...GENERATED_NOTICE,
    '-- Source: migrations/makers.sql',
    '-- Makers-specific tables, signed nw_execute RPC and database permissions.',
    '',
    body,
    '',
  ].join('\n');
}

export async function renderMakersMigrations() {
  const [d1Schema, makersBootstrap] = await Promise.all([
    readFile(join(SOURCE_DIR, '0001_init.sql'), 'utf8'),
    readFile(join(SOURCE_DIR, 'makers.sql'), 'utf8'),
  ]);
  const files = new Map([
    ['0001_schema.sql', convertD1SchemaToPostgres(d1Schema)],
    ['0002_makers.sql', renderMakersBootstrap(makersBootstrap)],
  ]);

  for (const [name, sql] of files) {
    if (sql.length > MAX_MAKERS_SQL_CHARS) {
      throw new Error(`${name} is ${sql.length} characters; Makers accepts at most ${MAX_MAKERS_SQL_CHARS} per SQL call. Split the migration.`);
    }
  }
  return files;
}

async function main() {
  const checkOnly = process.argv.includes('--check');
  const files = await renderMakersMigrations();

  if (checkOnly) {
    let stale = false;
    for (const [name, expected] of files) {
      let actual = null;
      try {
        actual = await readFile(join(OUTPUT_DIR, name), 'utf8');
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error;
      }
      // Git may check files out with CRLF on Windows; compare logical content.
      if (actual === null || normalizeNewlines(actual) !== expected) {
        console.error(`out of date: ${relative(ROOT, join(OUTPUT_DIR, name))}`);
        stale = true;
      } else {
        console.log(`ok: ${relative(ROOT, join(OUTPUT_DIR, name))} (${expected.length} chars)`);
      }
    }
    if (stale) {
      console.error('Run `npm run migrations:makers` and commit the regenerated files.');
      process.exitCode = 1;
    }
    return;
  }

  await mkdir(OUTPUT_DIR, { recursive: true });
  for (const [name, sql] of files) {
    await writeFile(join(OUTPUT_DIR, name), sql, 'utf8');
    console.log(`wrote ${relative(ROOT, join(OUTPUT_DIR, name))} (${sql.length} chars)`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
