import { GroupDetailClient } from '@/components/groups/GroupDetailClient';
import { AppShell } from '@/components/layout/AppShell';
import { requirePortalSession } from '@/lib/webui/auth';

export default async function GroupDetailPage({ params }: { params: Promise<{ groupId: string }> }) {
  const resolved = await params;
  const { user } = await requirePortalSession(`/portal/groups/${resolved.groupId}`);

  return (
    <AppShell title="Group detail">
      <GroupDetailClient key={resolved.groupId} groupId={resolved.groupId} userId={user.id} />
    </AppShell>
  );
}
