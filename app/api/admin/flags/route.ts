import { NextResponse } from 'next/server';

import { isAdmin } from '@/lib/admin/auth';
import { setFlagStatus } from '@/lib/admin/store';

// Mark flags handled (or open again).
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'not signed in' }, { status: 401 });
  const { ids, status } = (await req.json()) as { ids: number[]; status: 'open' | 'done' };
  await setFlagStatus(ids.filter(Number.isInteger), status === 'open' ? 'open' : 'done');
  return NextResponse.json({ ok: true });
}
