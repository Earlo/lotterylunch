import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export async function getPortalSession() {
  const headerList = await headers();
  return auth.api.getSession({
    headers: Object.fromEntries(headerList.entries()),
  });
}

export async function requirePortalSession(nextPath: string) {
  const session = await getPortalSession();
  if (!session?.user?.id) {
    const encoded = encodeURIComponent(nextPath);
    redirect(`/?next=${encoded}`);
  }

  return session;
}
