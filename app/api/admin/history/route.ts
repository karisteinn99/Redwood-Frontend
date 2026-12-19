import { NextResponse } from 'next/server';

import { isAdmin } from '@/lib/admin/auth';
import { revert } from '@/lib/admin/store';

// POST {id}: undo one admin change. POST {id, since: true}: undo it and everything after.
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'not signed in' }, { status: 401 });
  const { id, since } = (await req.json()) as { id: number; since?: boolean };
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  await revert(id, !!since);
  return NextResponse.json({ ok: true });
}
