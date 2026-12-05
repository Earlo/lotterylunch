'use client';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { selectBaseStyles } from '@/components/ui/formStyles';
import { Input } from '@/components/ui/Input';
import { Notice } from '@/components/ui/Notice';
import { getErrorMessage } from '@/lib/webui/api/client';
import { createGroup, joinGroup } from '@/lib/webui/mutations/groups';
import { acceptInvite } from '@/lib/webui/mutations/invites';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { z } from 'zod';

type JoinedGroup = {
  id: string;
  name: string;
  participating: boolean;
};

const groupIdSchema = z.uuid();

function formText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function parseJoinEntry(entry: string, origin: string) {
  if (entry.startsWith('/') || URL.canParse(entry)) {
    const url = new URL(entry, origin);
    if (url.origin === origin) {
      const token = url.pathname === '/portal/groups' ? url.searchParams.get('invite') : null;
      if (token) return { type: 'invite' as const, token };
      const group = groupIdSchema.safeParse(url.pathname.match(/^\/portal\/groups\/([^/]+)\/?$/)?.[1]);
      if (group.success) return { type: 'group' as const, groupId: group.data };
    }
    throw new Error('Use an invite link or group link from this LotteryLunch site.');
  }
  if (groupIdSchema.safeParse(entry).success) return { type: 'group' as const, groupId: entry };
  return { type: 'invite' as const, token: entry };
}

export function GroupsClient({ groups, inviteToken }: { groups: JoinedGroup[]; inviteToken: string }) {
  const router = useRouter();
  const [entry, setEntry] = useState(inviteToken);
  const [busy, setBusy] = useState<'join' | 'create' | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const handleJoin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !entry.trim()) return;
    const participating = new FormData(event.currentTarget).has('participating');
    setBusy('join');
    setJoinError(null);
    try {
      const target = parseJoinEntry(entry.trim(), window.location.origin);
      let groupId: string;
      if (target.type === 'invite') {
        const membership = await acceptInvite(target.token, participating);
        groupId = membership.groupId;
      } else {
        await joinGroup(target.groupId, participating);
        groupId = target.groupId;
      }
      router.replace(`/portal/groups/${encodeURIComponent(groupId)}`);
    } catch (error) {
      setJoinError(getErrorMessage(error, 'Unable to join group.'));
      setBusy(null);
    }
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const name = formText(form, 'name');
    if (!name) {
      setCreateError('Enter a group name.');
      return;
    }
    setBusy('create');
    setCreateError(null);
    try {
      const group = await createGroup({
        name,
        description: formText(form, 'description'),
        visibility: form.get('visibility') === 'invite_only' ? 'invite_only' : 'open',
      });
      router.push(`/portal/groups/${encodeURIComponent(group.id)}`);
    } catch (error) {
      setCreateError(getErrorMessage(error, 'Unable to create group.'));
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div id="join-group" className="scroll-mt-6 lg:col-start-2 lg:row-start-1">
        <Card title="Join a group">
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              void handleJoin(event);
            }}
          >
            {joinError ? <Notice role="alert">{joinError}</Notice> : null}
            <label htmlFor="group-join-entry" className="grid gap-1 text-sm font-medium">
              Invite link, token or group ID
              <Input
                id="group-join-entry"
                required
                disabled={busy !== null}
                maxLength={1024}
                autoComplete="off"
                spellCheck={false}
                value={entry}
                onChange={(event) => setEntry(event.target.value)}
              />
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="participating" className="mt-1 accent-(--moss)" disabled={busy !== null} />
              Enter me in future lunch draws for this group
            </label>
            <div>
              <Button variant="accent" type="submit" disabled={busy !== null || !entry.trim()}>
                {busy === 'join' ? 'Joining…' : 'Join group'}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <div className="grid content-start gap-6 lg:col-start-1 lg:row-start-1">
        <Card title="Your groups">
          {groups.length ? (
            <ul className="grid gap-2">
              {groups.map((group) => (
                <li key={group.id}>
                  <Link
                    href={`/portal/groups/${encodeURIComponent(group.id)}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[rgba(20,18,21,0.12)] bg-white/70 px-4 py-3 hover:border-(--moss)"
                  >
                    <span className="text-sm font-semibold">{group.name}</span>
                    <span className="text-xs text-(--moss)">
                      {group.participating ? 'In the lottery' : 'Out of the lottery'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">You haven’t joined a group yet.</p>
          )}
        </Card>

        <details className="rounded-lg border border-[rgba(20,18,21,0.12)] bg-white/70 p-5">
          <summary className="cursor-pointer font-semibold">Create a group</summary>
          <form
            className="mt-3 grid gap-3"
            onSubmit={(event) => {
              void handleCreate(event);
            }}
          >
            {createError ? <Notice role="alert">{createError}</Notice> : null}
            <fieldset disabled={busy !== null} className="grid gap-3">
              <label htmlFor="create-group-name" className="grid gap-1 text-sm">
                Group name
                <Input id="create-group-name" name="name" required maxLength={120} />
              </label>
              <label htmlFor="create-group-description" className="grid gap-1 text-sm">
                Description (optional)
                <Input id="create-group-description" name="description" maxLength={2000} />
              </label>
              <label className="grid gap-1 text-sm">
                Visibility
                <select name="visibility" className={`${selectBaseStyles} px-4 py-2`}>
                  <option value="open">Open (anyone can join)</option>
                  <option value="invite_only">Private (invite only)</option>
                </select>
              </label>
              <div>
                <Button type="submit">{busy === 'create' ? 'Creating…' : 'Create group'}</Button>
              </div>
            </fieldset>
          </form>
        </details>
      </div>
    </div>
  );
}
