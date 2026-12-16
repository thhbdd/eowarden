import { createClient, type Client } from '@edgeone/makers-pg';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';

type SqlValue = string | number | null | undefined;
type SqlCommand = { sql: string; params: SqlValue[]; read: boolean };
type SqlResult<Row> = { results: Row[]; success: true; meta: { changes: number } };

function compile(sql: string, params: SqlValue[], read: boolean): SqlCommand {
  let index = 0;
  // LIMIT -1 is SQLite's unbounded limit. PostgreSQL uses LIMIT ALL.
  const text = sql.replace(/\bLIMIT -1 OFFSET\b/, 'LIMIT ALL OFFSET').replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|\?/g, (token) => {
    if (token !== '?') return token;
    const position = index++;
    const value = params[position];
    if (value == null) return 'NULL';
    if (typeof value === 'number') return '(($1->>' + position + ')::bigint)';
    return '($1->>' + position + ')';
  });
  if (index !== params.length) throw new Error('SQL parameter count does not match');
  return { sql: text, params, read };
}

class Statement {
  constructor(
    private database: MakersDatabase,
    private sql: string,
    private values: SqlValue[] = []
  ) {}

  bind(...values: SqlValue[]): Statement {
    return new Statement(this.database, this.sql, values);
  }

  command(read: boolean = /^\s*SELECT\b/i.test(this.sql)): SqlCommand {
    return compile(this.sql, this.values, read);
  }

  async first<Row>(): Promise<Row | null>;
  async first<Value>(column: string): Promise<Value | null>;
  async first<Row>(column?: string): Promise<Row | null> {
    const row = (await this.all<Row>()).results[0];
    return (column === undefined ? row : (row as Record<string, Row> | undefined)?.[column]) ?? null;
  }

  async all<Row>(): Promise<SqlResult<Row>> {
    const [result] = await this.database.execute<Row>([this.command(true)]);
    return result;
  }

  async run<Row>(): Promise<SqlResult<Row>> {
    const [result] = await this.database.execute<Row>([this.command()]);
    return result;
  }
}

class MakersDatabase {
  readonly managedSchema = true;

  private signingKey: Promise<CryptoKey>;

  constructor(private client: Client, signingKeyHex: string) {
    this.signingKey = crypto.subtle.importKey(
      'raw', hexToBytes(signingKeyHex), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
    );
  }

  prepare(sql: string): Statement {
    return new Statement(this, sql);
  }

  batch<Row>(statements: Statement[]): Promise<SqlResult<Row>[]> {
    return this.execute<Row>(statements.map((statement) => statement.command()));
  }

  async execute<Row>(commands: SqlCommand[]): Promise<SqlResult<Row>[]> {
    const payload = JSON.stringify(commands);
    const signature = await crypto.subtle.sign('HMAC', await this.signingKey, new TextEncoder().encode(payload));
    const { data, error } = await this.client.rpc('nw_execute', { payload, signature: bytesToHex(new Uint8Array(signature)) });
    if (error) throw new Error('NodeWarden PostgreSQL request failed (' + (error.code ?? 'unknown') + ')');
    return data as SqlResult<Row>[];
  }
}

// The storage repositories use prepare, bind, first, all, run and batch.
// Retain their D1 interface and map those operations to the PostgreSQL Data API.
export function connectMakersDatabase(url: string, secret: string, signingKeyHex: string): D1Database {
  return new MakersDatabase(createClient(url, secret), signingKeyHex) as unknown as D1Database;
}
