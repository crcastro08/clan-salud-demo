export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

export function errorJson(message: string, status = 400): Response {
  return json({ error: message }, status);
}

export async function parseBody<T = Record<string, any>>(req: Request): Promise<T> {
  try {
    const text = await req.text();
    if (!text) return {} as T;
    return JSON.parse(text) as T;
  } catch {
    throw new HttpError('Cuerpo JSON inválido', 400);
  }
}

export class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function handleError(err: unknown): Response {
  if (err instanceof HttpError) {
    return errorJson(err.message, err.status);
  }
  console.error('[API ERROR]', err);
  const message = err instanceof Error ? err.message : 'Error interno del servidor';
  return errorJson(message, 500);
}

export function getRouteSegments(req: Request, basePath: string): string[] {
  const { pathname } = new URL(req.url);
  const trimmed = pathname.startsWith(basePath) ? pathname.slice(basePath.length) : '';
  return trimmed.split('/').filter(Boolean);
}

export function toInt(val: string | number | null | undefined, label = 'ID'): number {
  const n = Number(val);
  if (!Number.isInteger(n) || n <= 0) {
    throw new HttpError(`${label} inválido`, 400);
  }
  return n;
}
