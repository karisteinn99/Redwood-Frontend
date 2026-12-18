import { createHash } from 'crypto';
import { cookies } from 'next/headers';

// One shared admin password (ADMIN_PASSWORD in Vercel). The cookie holds a
// hash of it, so changing the password signs everyone out.
export const COOKIE = 'gohome_admin';
export const token = () => createHash('sha256').update(`gohome-admin:${process.env.ADMIN_PASSWORD ?? ''}`).digest('hex');
export const hasPassword = () => !!process.env.ADMIN_PASSWORD;

export async function isAdmin() {
  if (!hasPassword()) return false;
  return (await cookies()).get(COOKIE)?.value === token();
}
