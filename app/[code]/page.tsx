import { notFound, redirect } from 'next/navigation';

import { normalizeRoomCode } from '@/lib/room-code';

// The short link the TV shows (gohomegames.com/snug11): straight to the join page.
export default async function ShortJoin({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const room = normalizeRoomCode(code);
  if (!/^[A-Z]+\d{2}$/.test(room)) notFound();
  redirect(`/join/${room}`);
}
