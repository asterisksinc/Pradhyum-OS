import { ENTITIES, TABLES, type Row } from '../schema/entities';
import { clean } from '../schema/validate';
import { toast } from './store';
/** Reads a file made by "Export everything". Every record is checked like a form; the change log stays behind. */
export async function readExport(f: File): Promise<{ rows: { table: string; row: Row }[]; name: string }> {
  let j: any; try { j = JSON.parse(await f.text()); } catch { j = null; } if (j?.app !== 'Pradhyumn OS' || !j.data) throw new Error('That file is not a Pradhyumn OS export.');
  const rows: { table: string; row: Row }[] = [], now = new Date().toISOString(); let bad = 0;
  for (const t of TABLES) if (t !== 'audit_log' && ENTITIES[t]) for (const r of j.data[t] ?? []) { try { if (!/^[0-9a-f-]{36}$/i.test(r.id)) throw 0; rows.push({ table: t, row: { ...clean(t, r), id: r.id, created_at: r.created_at ?? now, updated_at: r.updated_at ?? now, deleted_at: r.deleted_at ?? null } as Row }); } catch { bad++; } }
  if (!rows.length) throw new Error('That export has no records in it.'); if (bad) toast(`${bad} unreadable records will be skipped`, { bad: true }); return { rows, name: f.name };
}
