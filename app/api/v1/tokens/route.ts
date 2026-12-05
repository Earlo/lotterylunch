import { requireUser } from '@/lib/server/auth/session';
import { handleRoute, readJsonBody } from '@/lib/server/http/responses';
import { createApiTokenSchema } from '@/lib/server/schemas/tokens';
import { createApiToken, listApiTokens } from '@/lib/server/services/tokens';

export async function GET() {
  return handleRoute(async () => {
    const { userId } = await requireUser();
    return listApiTokens(userId);
  });
}

export async function POST(req: Request) {
  return handleRoute(async () => {
    const { userId } = await requireUser();
    const body: unknown = await readJsonBody(req);
    const input = createApiTokenSchema.parse(body);
    return createApiToken(userId, input.name);
  });
}
