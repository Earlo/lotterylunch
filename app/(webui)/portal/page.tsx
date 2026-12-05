import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { listUpcomingLunches } from '@/lib/server/services/lottery';
import { requirePortalSession } from '@/lib/webui/auth';
import Link from 'next/link';

export default async function PortalPage() {
  const { user } = await requirePortalSession('/portal');
  const lunches = await listUpcomingLunches(user.id);

  return (
    <AppShell
      title="Your lunches"
      actions={
        <Button variant="accent" as={Link} href="/portal/groups#join-group">
          Join a group
        </Button>
      }
    >
      <section aria-labelledby="upcoming-lunches" className="grid gap-4">
        <h2 id="upcoming-lunches" className="text-xl font-semibold">
          Upcoming lunches
        </h2>
        {lunches.length ? (
          <ul className="grid gap-3">
            {lunches.map(({ id, group, partners, scheduledFor, scheduledUntil }) => {
              const formatter = new Intl.DateTimeFormat('en', {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: group.timezone,
              });
              const when =
                scheduledUntil && scheduledUntil > scheduledFor
                  ? formatter.formatRange(scheduledFor, scheduledUntil)
                  : formatter.format(scheduledFor);

              return (
                <li
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[rgba(20,18,21,0.12)] bg-white/70 p-5"
                >
                  <div className="grid gap-1">
                    <h3 className="text-lg font-semibold">{group.name}</h3>
                    <p className="text-sm">
                      <time dateTime={scheduledFor.toISOString()}>{when}</time> ({group.timezone})
                    </p>
                    {partners.length ? <p className="text-sm">With {partners.join(', ')}</p> : null}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    as={Link<`/portal/groups/${string}`>}
                    href={`/portal/groups/${group.id}`}
                  >
                    Open group
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rounded-lg border border-[rgba(20,18,21,0.12)] bg-white/70 p-5">
            <p className="font-semibold">No confirmed lunches yet</p>
            <p className="mt-1 text-sm">
              Join a group’s lottery and add your availability to be included in its draws.
            </p>
            <Link href="/portal/groups" className="mt-3 inline-block text-sm font-semibold underline">
              View your groups
            </Link>
          </div>
        )}
      </section>
    </AppShell>
  );
}
