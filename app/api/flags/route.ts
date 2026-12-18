import { NextResponse } from 'next/server';

import { addFlag, hasDb } from '@/lib/admin/store';

// POST /api/flags: a phone flags a question, or the host's fix is logged
// with its optional reason. Anyone in a game can send one.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  if (!hasDb()) {
    console.warn('flag received but DATABASE_URL is not set', body);
    return NextResponse.json({ stored: false }, { status: 202 });
  }
  await addFlag(body);
  return NextResponse.json({ stored: true });
}
