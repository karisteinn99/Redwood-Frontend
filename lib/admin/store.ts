import { neon } from '@neondatabase/serverless';

// Question flags and draft batches live in the Neon database. The tables
// are created on first use, so there's no migration step to run.

export const hasDb = () => !!process.env.DATABASE_URL;
const sql = () => neon(process.env.DATABASE_URL!);

let ready: Promise<unknown> | null = null;
function ensure() {
  ready ??= (async () => {
    const q = sql();
    await q`CREATE TABLE IF NOT EXISTS question_flags (
      id serial PRIMARY KEY,
      created_at timestamptz NOT NULL DEFAULT now(),
      room text, kind text NOT NULL, mini text, round int,
      question jsonb, reason text, note text,
      status text NOT NULL DEFAULT 'open'
    )`;
    await q`CREATE TABLE IF NOT EXISTS question_drafts (
      id serial PRIMARY KEY,
      created_at timestamptz NOT NULL DEFAULT now(),
      mini text NOT NULL DEFAULT 'versus', pack text,
      prompt text NOT NULL, a text NOT NULL, a_value text, b text NOT NULL, b_value text,
      answer text NOT NULL, source text, note text,
      status text NOT NULL DEFAULT 'review'
    )`;
    await q`ALTER TABLE question_drafts ADD COLUMN IF NOT EXISTS batch text`;
    // Every admin change is written here first, with what it replaced, so any
    // of them (or everything since a break-in) can be put back from History.
    await q`CREATE TABLE IF NOT EXISTS admin_log (
      id serial PRIMARY KEY,
      created_at timestamptz NOT NULL DEFAULT now(),
      action text NOT NULL, summary text,
      before jsonb NOT NULL,
      reverted_at timestamptz
    )`;
  })();
  return ready;
}

export interface FlagRow {
  id: number;
  created_at: string;
  room: string | null;
  kind: string;
  mini: string | null;
  round: number | null;
  question: { pack?: string; prompt: string; a: string; b: string; answer: string } | null;
  reason: string | null;
  note: string | null;
  status: string;
}

export interface DraftRow {
  id: number;
  created_at: string;
  mini: string;
  pack: string | null;
  prompt: string;
  a: string;
  a_value: string | null;
  b: string;
  b_value: string | null;
  answer: 'a' | 'b';
  source: string | null;
  note: string | null;
  status: 'review' | 'approved' | 'rejected' | 'removed';
  batch: string | null;
}

export interface LogRow {
  id: number;
  created_at: string;
  action: 'import' | 'draft' | 'flags';
  summary: string | null;
  before: { table: 'question_drafts' | 'question_flags'; rows: { id: number; status: string }[] };
  reverted_at: string | null;
}

const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : null);

export async function addFlag(f: Record<string, unknown>) {
  await ensure();
  const q = f.question && typeof f.question === 'object' ? JSON.stringify(f.question).slice(0, 2000) : null;
  await sql()`INSERT INTO question_flags (room, kind, mini, round, question, reason, note)
    VALUES (${clip(f.room, 20)}, ${clip(f.kind, 20) ?? 'flag'}, ${clip(f.mini, 20)}, ${typeof f.round === 'number' ? f.round : null},
            ${q}::jsonb, ${clip(f.reason, 40)}, ${clip(f.note, 500)})`;
}

export async function listFlags(status = 'open') {
  await ensure();
  return (await sql()`SELECT * FROM question_flags WHERE status = ${status} ORDER BY created_at DESC LIMIT 500`) as FlagRow[];
}

async function log(action: LogRow['action'], summary: string, before: LogRow['before']) {
  await sql()`INSERT INTO admin_log (action, summary, before) VALUES (${action}, ${summary.slice(0, 200)}, ${JSON.stringify(before)}::jsonb)`;
}

export async function setFlagStatus(ids: number[], status: string) {
  await ensure();
  const rows = (await sql()`SELECT id, status FROM question_flags WHERE id = ANY(${ids})`) as { id: number; status: string }[];
  if (!rows.length) return;
  await log('flags', `${rows.length} flag${rows.length > 1 ? 's' : ''} marked ${status}`, { table: 'question_flags', rows });
  await sql()`UPDATE question_flags SET status = ${status} WHERE id = ANY(${ids})`;
}

export async function listDrafts(status?: string) {
  await ensure();
  return (status
    ? await sql()`SELECT * FROM question_drafts WHERE status = ${status} ORDER BY id`
    : await sql()`SELECT * FROM question_drafts WHERE status <> 'removed' ORDER BY id`) as DraftRow[];
}

// Nothing is ever deleted: an import is logged as rows that were "removed"
// before it, so reverting it hides the whole batch again.
export async function addDrafts(rows: Partial<DraftRow>[]) {
  await ensure();
  const batch = new Date().toISOString();
  const added: { id: number; status: string }[] = [];
  for (const r of rows) {
    if (!r.prompt || !r.a || !r.b || (r.answer !== 'a' && r.answer !== 'b')) continue;
    const [row] = (await sql()`INSERT INTO question_drafts (mini, pack, prompt, a, a_value, b, b_value, answer, source, note, batch)
      VALUES (${clip(r.mini, 20) ?? 'versus'}, ${clip(r.pack, 60)}, ${clip(r.prompt, 300)}, ${clip(r.a, 200)}, ${clip(r.a_value, 100)},
              ${clip(r.b, 200)}, ${clip(r.b_value, 100)}, ${r.answer}, ${clip(r.source, 500)}, ${clip(r.note, 500)}, ${batch})
      RETURNING id`) as { id: number }[];
    added.push({ id: row.id, status: 'removed' });
  }
  if (added.length) await log('import', `Imported ${added.length} question${added.length > 1 ? 's' : ''}`, { table: 'question_drafts', rows: added });
}

export async function setDraftStatus(id: number, status: string) {
  await ensure();
  const rows = (await sql()`SELECT id, status, prompt FROM question_drafts WHERE id = ${id}`) as { id: number; status: string; prompt: string }[];
  if (!rows.length) return;
  await log('draft', `${status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'Reopened'} “${rows[0].prompt}”`, {
    table: 'question_drafts',
    rows: [{ id, status: rows[0].status }],
  });
  await sql()`UPDATE question_drafts SET status = ${status} WHERE id = ${id}`;
}

export async function listLog() {
  await ensure();
  return (await sql()`SELECT * FROM admin_log ORDER BY id DESC LIMIT 300`) as LogRow[];
}

// Put back what one change replaced. With `since`, undo that change and every
// later one, newest first (for "someone got in at 2am, undo all of it").
export async function revert(id: number, since = false) {
  await ensure();
  const entries = (since
    ? await sql()`SELECT * FROM admin_log WHERE id >= ${id} AND reverted_at IS NULL ORDER BY id DESC`
    : await sql()`SELECT * FROM admin_log WHERE id = ${id} AND reverted_at IS NULL`) as LogRow[];
  for (const e of entries) {
    for (const r of e.before.rows) {
      if (e.before.table === 'question_drafts') await sql()`UPDATE question_drafts SET status = ${r.status} WHERE id = ${r.id}`;
      else await sql()`UPDATE question_flags SET status = ${r.status} WHERE id = ${r.id}`;
    }
    await sql()`UPDATE admin_log SET reverted_at = now() WHERE id = ${e.id}`;
  }
}
