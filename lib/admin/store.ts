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
  status: 'review' | 'approved' | 'rejected';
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

export async function setFlagStatus(ids: number[], status: string) {
  await ensure();
  await sql()`UPDATE question_flags SET status = ${status} WHERE id = ANY(${ids})`;
}

export async function listDrafts(status?: string) {
  await ensure();
  return (status
    ? await sql()`SELECT * FROM question_drafts WHERE status = ${status} ORDER BY id`
    : await sql()`SELECT * FROM question_drafts ORDER BY id`) as DraftRow[];
}

export async function addDrafts(rows: Partial<DraftRow>[]) {
  await ensure();
  for (const r of rows) {
    if (!r.prompt || !r.a || !r.b || (r.answer !== 'a' && r.answer !== 'b')) continue;
    await sql()`INSERT INTO question_drafts (mini, pack, prompt, a, a_value, b, b_value, answer, source, note)
      VALUES (${r.mini ?? 'versus'}, ${r.pack ?? null}, ${r.prompt}, ${r.a}, ${r.a_value ?? null}, ${r.b}, ${r.b_value ?? null},
              ${r.answer}, ${r.source ?? null}, ${r.note ?? null})`;
  }
}

export async function setDraftStatus(id: number, status: string) {
  await ensure();
  await sql()`UPDATE question_drafts SET status = ${status} WHERE id = ${id}`;
}
