/**
 * Unique id. crypto.randomUUID only exists in secure contexts (HTTPS /
 * localhost), so fall back when testing over the LAN via plain http.
 */
export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Random 32-char hex token (crypto.getRandomValues also works over plain http). */
export function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
