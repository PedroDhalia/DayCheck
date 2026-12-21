/** Small helpers for the Web-standard (Request → Response) function handlers. */

export class HttpError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

export async function readJson(request: Request, maxBytes = 512_000): Promise<unknown> {
  const text = await request.text()
  if (text.length > maxBytes) throw new HttpError(413, 'Requisição grande demais.')
  try {
    return JSON.parse(text)
  } catch {
    throw new HttpError(400, 'JSON inválido.')
  }
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) return json({ error: error.message }, error.status)
  console.error(error)
  return json({ error: 'Erro no servidor.' }, 500)
}

/** Wraps a handler so thrown HttpErrors become JSON responses. */
export function handler(fn: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      return await fn(request)
    } catch (error) {
      return errorResponse(error)
    }
  }
}

export function requireEnv(env: Record<string, string | undefined>, ...names: string[]): string {
  for (const name of names) {
    const value = env[name]
    if (value) return value
  }
  throw new HttpError(503, `Servidor de notificações não configurado (${names[0]}).`)
}
