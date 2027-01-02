/** Builds the Postgres schema from schema/entities.ts. Safe to run on every deploy: it only adds. */
import { ENTITIES, type Field } from '../schema/entities';
const q = (s: unknown) => `'${String(s).replace(/'/g, "''")}'`;
const TYPE: Record<string, string> = { text: 'text', long: 'text', rich: 'text', url: 'text', file: 'text', int: 'integer', num: 'double precision', money: 'bigint', date: 'date', time: 'text', ts: 'timestamptz', bool: 'boolean', enum: 'text', ref: 'uuid', tags: 'text[]' };
const col = (t: string, k: string, f: Field) => {
  const d = f.t === 'tags' ? `DEFAULT '{}'` : f.def === undefined ? '' : ['int', 'num', 'money', 'bool'].includes(f.t) ? `DEFAULT ${f.def}` : `DEFAULT ${q(f.def)}`;
  return `ALTER TABLE "${t}" ADD COLUMN IF NOT EXISTS "${k}" ${TYPE[f.t]} ${d}${f.t === 'ref' ? ` REFERENCES "${f.ref}"(id) DEFERRABLE INITIALLY DEFERRED` : ''};`;
};
const check = (t: string, k: string, f: Field) => {
  const c = f.t === 'enum' ? `"${k}" IN (${f.opts!.map(q).join(', ')})` : ['int', 'num', 'money'].includes(f.t) && (f.min !== undefined || f.max !== undefined) ? [f.min !== undefined && `"${k}" >= ${f.min}`, f.max !== undefined && `"${k}" <= ${f.max}`].filter(Boolean).join(' AND ') : f.t === 'time' ? `"${k}" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'` : '';
  const out: string[] = []; if (c) out.push(`ALTER TABLE "${t}" DROP CONSTRAINT IF EXISTS "${t}_${k}_ck";`, `ALTER TABLE "${t}" ADD CONSTRAINT "${t}_${k}_ck" CHECK ("${k}" IS NULL OR (${c}));`);
  if (f.req) out.push(`ALTER TABLE "${t}" ALTER COLUMN "${k}" SET NOT NULL;`); if (f.idx) out.push(`CREATE INDEX IF NOT EXISTS "${t}_${k}_ix" ON "${t}" ("${k}") WHERE deleted_at IS NULL;`); return out;
};
export function sql() {
  const T = Object.entries(ENTITIES), L: string[] = ['-- Generated from schema/entities.ts. Do not edit by hand.', `SELECT pg_advisory_xact_lock(727001);`];
  for (const [t] of T) L.push(`CREATE TABLE IF NOT EXISTS "${t}" (id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz);`);
  for (const [t, e] of T) for (const [k, f] of Object.entries(e.fields)) L.push(col(t, k, f));
  for (const [t, e] of T) for (const [k, f] of Object.entries(e.fields)) L.push(...check(t, k, f));
  L.push(`CREATE UNIQUE INDEX IF NOT EXISTS settings_key_uq ON settings (key) WHERE deleted_at IS NULL;`, `CREATE UNIQUE INDEX IF NOT EXISTS one_open_session ON work_sessions ((true)) WHERE ended_at IS NULL AND deleted_at IS NULL;`,
    `CREATE TABLE IF NOT EXISTS owner (id boolean PRIMARY KEY DEFAULT true CHECK (id), password_hash text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());`,
    `CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, agent text);`,
    `CREATE TABLE IF NOT EXISTS rate_limits (bucket text PRIMARY KEY, hits integer NOT NULL, reset_at timestamptz NOT NULL);`,
    `CREATE TABLE IF NOT EXISTS files (id uuid PRIMARY KEY, mime text NOT NULL, bytes bytea NOT NULL, created_at timestamptz NOT NULL DEFAULT now());`,
    // The exact version that was sent, its fingerprint, and the signed result. Never part of the normal data API.
    `CREATE TABLE IF NOT EXISTS doc_versions (document_id uuid PRIMARY KEY REFERENCES documents(id), title text NOT NULL, sheets jsonb NOT NULL, reading jsonb NOT NULL, pdf bytea NOT NULL, sha256 text NOT NULL, company_signature bytea NOT NULL, company_date date NOT NULL, signed_pdf bytea, signed_sha256 text, created_at timestamptz NOT NULL DEFAULT now());`,
    `CREATE TABLE IF NOT EXISTS sign_links (token_hash text PRIMARY KEY, document_ids uuid[] NOT NULL, expires_at timestamptz NOT NULL, revoked boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());`,
    `CREATE TABLE IF NOT EXISTS sign_events (id bigserial PRIMARY KEY, document_id uuid NOT NULL, at timestamptz NOT NULL DEFAULT now(), what text NOT NULL, name text, ip text, agent text);`,
    `CREATE INDEX IF NOT EXISTS sign_events_ix ON sign_events (document_id);`);
  // No policies are defined, so any role other than the owner (for example Supabase's public API roles) sees nothing.
  for (const t of [...Object.keys(ENTITIES), 'owner', 'sessions', 'rate_limits', 'files', 'doc_versions', 'sign_links', 'sign_events']) L.push(`ALTER TABLE "${t}" ENABLE ROW LEVEL SECURITY;`);
  return L.join('\n');
}
async function main() {
  if (process.argv.includes('--print')) { console.log(sql()); return; }
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) { console.log('No DATABASE_URL yet: skipping the migration. The app will show setup steps until a database is connected.'); return; }
  const { default: pg } = await import('pg'), c = new pg.Client({ connectionString: url }); await c.connect();
  try { await c.query('BEGIN'); await c.query(sql()); await c.query('COMMIT'); console.log('Database is up to date.'); } catch (e) { await c.query('ROLLBACK'); throw e; } finally { await c.end(); }
}
if (process.argv[1]?.endsWith('migrate.ts')) main().catch((e) => { console.error('Migration failed:', e.message); process.exit(1); });
