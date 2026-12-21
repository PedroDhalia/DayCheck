import { requireEnv } from './http.js'

type Command = Array<string | number>

/** The few Redis operations the push server needs. */
export interface RedisClient {
  cmd: (...command: Command) => Promise<unknown>
  /** Several commands in one round trip (not atomic). */
  pipeline: (commands: Command[]) => Promise<unknown[]>
  /** Several commands atomically (MULTI/EXEC). */
  transaction: (commands: Command[]) => Promise<unknown[]>
}

interface RestReply {
  result?: unknown
  error?: string
}

/**
 * Upstash Redis over its REST API (no TCP connections: fits serverless).
 * Reads the variables set by the Vercel Marketplace integration.
 */
export function createRedis(env: Record<string, string | undefined> = process.env): RedisClient {
  const url = requireEnv(env, 'KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL').replace(/\/$/, '')
  const token = requireEnv(env, 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN')

  async function post(path: string, body: unknown): Promise<unknown> {
    const response = await fetch(url + path, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = (await response.json().catch(() => null)) as unknown
    if (!response.ok) {
      const message = (data as RestReply | null)?.error ?? `HTTP ${response.status}`
      throw new Error(`Redis: ${message}`)
    }
    return data
  }

  function unwrap(reply: RestReply): unknown {
    if (reply.error) throw new Error(`Redis: ${reply.error}`)
    return reply.result
  }

  return {
    cmd: async (...command) => unwrap((await post('', command)) as RestReply),
    pipeline: async (commands) => ((await post('/pipeline', commands)) as RestReply[]).map(unwrap),
    transaction: async (commands) => ((await post('/multi-exec', commands)) as RestReply[]).map(unwrap),
  }
}
