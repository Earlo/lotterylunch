import { GroupsClient } from '@/components/groups/GroupsClient';
import { AppShell } from '@/components/layout/AppShell';
import { listActiveGroupsForUser } from '@/lib/server/db/groups';
import { requirePortalSession } from '@/lib/webui/auth';

export default async function GroupsPage({ searchParams }: { searchParams: Promise<{ invite?: string | string[] }> }) {
  const { invite } = await searchParams;
  const inviteToken = typeof invite === 'string' && invite.length <= 128 ? invite : '';
  const nextPath = inviteToken ? `/portal/groups?invite=${encodeURIComponent(inviteToken)}` : '/portal/groups';
  const { user } = await requirePortalSession(nextPath);
  const memberships = await listActiveGroupsForUser(user.id);
  const groups = memberships.map(({ group, participating }) => ({
    id: group.id,
    name: group.name,
    participating,
  }));

  return (
    <AppShell title="Groups">
      <GroupsClient key={inviteToken} groups={groups} inviteToken={inviteToken} />
    </AppShell>
  );
}
