import { NextResponse } from 'next/server';

import { isAdmin } from '@/lib/admin/auth';
import { addDrafts, listDrafts, setDraftStatus, type DraftRow } from '@/lib/admin/store';

// GET: every draft (approved ones are what gets added to the game).
// POST {drafts}: import a batch for review. POST {id, status}: approve/reject.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'not signed in' }, { status: 401 });
  return NextResponse.json(await listDrafts());
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'not signed in' }, { status: 401 });
  const body = (await req.json()) as { drafts?: Partial<DraftRow>[]; id?: number; status?: string };
  if (body.drafts) await addDrafts(body.drafts.slice(0, 200));
  else if (body.id && ['review', 'approved', 'rejected'].includes(body.status ?? '')) await setDraftStatus(body.id, body.status!);
  return NextResponse.json({ ok: true });
}
