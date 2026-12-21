import { createHash, timingSafeEqual } from 'node:crypto'

const digest = (value: string) => createHash('sha256').update(value).digest()

/** The clock authenticates with "Authorization: Bearer <secret>" or "?key=<secret>". */
export function isAuthorized(request: Request, secret: string): boolean {
  const header = request.headers.get('authorization')
  const given = header?.startsWith('Bearer ') ? header.slice(7) : new URL(request.url).searchParams.get('key')
  return given != null && timingSafeEqual(digest(given), digest(secret))
}
