import { requireUser } from '@/lib/server/auth/session';
import { handleRoute, readJsonBody } from '@/lib/server/http/responses';
import { acceptInviteSchema, inviteTokenParamsSchema } from '@/lib/server/schemas/invites';
import { acceptInvite } from '@/lib/server/services/invites';

type Params = {
  params: Promise<{ token: string }>;
};

export async function POST(req: Request, { params }: Params) {
  return handleRoute(async () => {
    const { userId } = await requireUser();
    const resolved = await params;
    const { token } = inviteTokenParamsSchema.parse(resolved);
    const { participating } = acceptInviteSchema.parse(await readJsonBody(req, {}));
    return acceptInvite(token, userId, participating);
  });
}
