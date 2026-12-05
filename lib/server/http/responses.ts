import { badRequest, HttpError } from '@/lib/server/http/errors';
import { ZodError } from 'zod';

type ErrorEnvelope = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export function jsonOk(data: unknown, init?: ResponseInit) {
  return Response.json(data, { status: 200, ...init });
}

export function jsonCreated(data: unknown, init?: ResponseInit) {
  return Response.json(data, { status: 201, ...init });
}

export async function readJsonBody(request: Request, emptyBody?: object): Promise<unknown> {
  const body = await request.text();
  if (body === '' && emptyBody !== undefined) return emptyBody;
  try {
    return JSON.parse(body);
  } catch (error) {
    if (error instanceof SyntaxError) throw badRequest('Request body must be valid JSON');
    throw error;
  }
}

export function jsonError(err: unknown): Response {
  const normalized = normalizeError(err);
  const body: ErrorEnvelope = {
    error: {
      code: normalized.code,
      message: normalized.message,
      details: normalized.details,
    },
  };
  return Response.json(body, { status: normalized.status });
}

export async function handleRoute<T>(fn: () => T | Promise<T>): Promise<Response> {
  try {
    const data = await fn();
    return data instanceof Response ? data : jsonOk(data);
  } catch (err) {
    return jsonError(err);
  }
}

function normalizeError(err: unknown): HttpError {
  if (err instanceof HttpError) return err;

  if (err instanceof ZodError) {
    return badRequest('Validation failed', {
      issues: err.issues,
    });
  }

  console.error('[http] unhandled error', err);
  return new HttpError(500, 'internal_error', 'Something went wrong');
}
