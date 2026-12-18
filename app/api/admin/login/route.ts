import { NextResponse } from 'next/server';

import { COOKIE, hasPassword, token } from '@/lib/admin/auth';

export async function POST(req: Request) {
  const form = await req.formData();
  const ok = hasPassword() && form.get('password') === process.env.ADMIN_PASSWORD;
  const res = NextResponse.redirect(new URL(ok ? '/admin' : '/admin?wrong=1', req.url), 303);
  if (ok) res.cookies.set(COOKIE, token(), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 90 });
  return res;
}
