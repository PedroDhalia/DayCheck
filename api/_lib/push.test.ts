import { describe, expect, it, vi } from 'vitest'
import { isAuthorized } from './auth.js'
import { VAPID_PUBLIC_KEY } from './config.js'
import { HttpError } from './http.js'
import {
  clearDevice,
  LIMITS,
  parseSchedule,
  parseSubscription,
  runTick,
  saveSchedule,
  sendTest,
  STALE_MS,
  type PushItem,
  type SendResult,
} from './push.js'
import { createRedis, type RedisClient } from './redis.js'
import { VAPID_PUBLIC_KEY as CLIENT_VAPID_KEY } from '../../src/lib/pushConfig.js'

/** In-memory Redis with just the commands the push server uses. */
function fakeRedis(): RedisClient & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>()
  const set = (k: string) => (data.get(k) as Set<string> | undefined) ?? new Set<string>()
  const zset = (k: string) => (data.get(k) as Map<string, number> | undefined) ?? new Map<string, number>()

  function run([name, ...args]: Array<string | number>): unknown {
    const key = String(args[0])
    switch (name) {
      case 'GET':
        return data.get(key) ?? null
      case 'SET':
        data.set(key, String(args[1]))
        return 'OK'
      case 'DEL':
        return data.delete(key) ? 1 : 0
      case 'SADD': {
        const s = set(key)
        const before = s.size
        args.slice(1).forEach((m) => s.add(String(m)))
        data.set(key, s)
        return s.size - before
      }
      case 'SREM':
        return set(key).delete(String(args[1])) ? 1 : 0
      case 'SISMEMBER':
        return set(key).has(String(args[1])) ? 1 : 0
      case 'SCARD':
        return set(key).size
      case 'SMEMBERS':
        return [...set(key)]
      case 'ZADD': {
        const z = zset(key)
        for (let i = 1; i < args.length; i += 2) z.set(String(args[i + 1]), Number(args[i]))
        data.set(key, z)
        return (args.length - 1) / 2
      }
      case 'ZREM':
        return zset(key).delete(String(args[1])) ? 1 : 0
      case 'ZRANGEBYSCORE': {
        const max = Number(args[2])
        return [...zset(key)].filter(([, score]) => score <= max).sort((a, b) => a[1] - b[1]).map(([m]) => m)
      }
      default:
        throw new Error(`fake redis: ${name} not implemented`)
    }
  }

  return {
    data,
    cmd: async (...command) => run(command),
    pipeline: async (commands) => commands.map(run),
    transaction: async (commands) => commands.map(run),
  }
}

const NOW = Date.UTC(2026, 11, 21, 10, 0, 0)
const DEVICE = 'device_abcdefghijklmnopqrstuvwxyz'
const subscription = {
  endpoint: 'https://web.push.apple.com/QGxkZW1vLXRva2Vu',
  keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' },
}

function item(partial: Partial<PushItem> = {}): PushItem {
  return { id: 't1:0', at: NOW + 60_000, title: 'Academia', body: 'Agora · 07:00', url: '/dia/2026-12-21', tag: 't1', ...partial }
}

function body(items: unknown[], extra: Record<string, unknown> = {}) {
  return { deviceId: DEVICE, subscription, items, ...extra }
}

function sender(results: SendResult[] = []) {
  const calls: string[] = []
  const send = vi.fn(async (_sub: unknown, payload: string) => {
    calls.push(JSON.parse(payload).title)
    return results.shift() ?? 'ok'
  })
  return { send, calls }
}

describe('parseSchedule', () => {
  it('accepts a valid schedule and skips bad or duplicate items', () => {
    const result = parseSchedule(
      body([
        item(),
        item(), // duplicate id
        item({ id: 'past', at: NOW - 5 * 60_000 }),
        item({ id: 'far', at: NOW + LIMITS.horizonMs + 1 }),
        item({ id: 'ext', url: 'https://evil.example' }),
        item({ id: 'proto', url: '//evil.example' }),
        item({ id: 'empty', title: '   ' }),
        null,
      ]),
      NOW,
    )
    expect(result.items).toEqual([item()])
    expect(result.skipped).toBe(7)
    expect(result.subscription).toEqual(subscription)
  })

  it('rejects a bad device id or too many items', () => {
    expect(() => parseSchedule(body([], { deviceId: 'short' }), NOW)).toThrow(HttpError)
    expect(() => parseSchedule(body(Array.from({ length: LIMITS.items + 1 }, () => item())), NOW)).toThrow(
      /No máximo/,
    )
  })

  it('only accepts known push services over https', () => {
    expect(parseSubscription(subscription).endpoint).toBe(subscription.endpoint)
    expect(parseSubscription({ ...subscription, endpoint: 'https://fcm.googleapis.com/fcm/send/x' })).toBeTruthy()
    for (const endpoint of ['http://web.push.apple.com/x', 'https://example.com/push', 'https://push.apple.com.evil.io/x', 'nope']) {
      expect(() => parseSubscription({ ...subscription, endpoint })).toThrow(HttpError)
    }
    expect(() => parseSubscription({ ...subscription, keys: { p256dh: 'a b', auth: 'x' } })).toThrow(HttpError)
  })
})

describe('saveSchedule / clearDevice', () => {
  it('replaces the previous schedule of the device', async () => {
    const redis = fakeRedis()
    await saveSchedule(redis, parseSchedule(body([item({ id: 'a' }), item({ id: 'b' })]), NOW))
    await saveSchedule(redis, parseSchedule(body([item({ id: 'c' })]), NOW))
    const queue = redis.data.get(`dc:queue:${DEVICE}`) as Map<string, number>
    expect([...queue.keys()].map((m) => JSON.parse(m).id)).toEqual(['c'])
    expect(JSON.parse(String(redis.data.get(`dc:sub:${DEVICE}`)))).toEqual(subscription)

    await clearDevice(redis, DEVICE)
    expect(redis.data.has(`dc:sub:${DEVICE}`)).toBe(false)
    expect(redis.data.has(`dc:queue:${DEVICE}`)).toBe(false)
    expect((redis.data.get('dc:devices') as Set<string>).size).toBe(0)
  })

  it('limits how many devices can register', async () => {
    const redis = fakeRedis()
    for (let i = 0; i < LIMITS.devices; i++) {
      await saveSchedule(redis, parseSchedule(body([], { deviceId: `${DEVICE}${i}` }), NOW))
    }
    await expect(saveSchedule(redis, parseSchedule(body([]), NOW))).rejects.toThrow(/Limite/)
    // An already registered device can still update.
    await expect(saveSchedule(redis, parseSchedule(body([], { deviceId: `${DEVICE}0` }), NOW))).resolves.toBeUndefined()
  })
})

describe('runTick', () => {
  async function setup(items: PushItem[]) {
    const redis = fakeRedis()
    await saveSchedule(redis, { deviceId: DEVICE, subscription, items, skipped: 0 })
    return redis
  }

  it('sends what is due (up to 30 s early), once', async () => {
    const redis = await setup([
      item({ id: 'now', title: 'Agora', at: NOW }),
      item({ id: 'soon', title: 'Quase', at: NOW + 20_000 }),
      item({ id: 'later', title: 'Depois', at: NOW + 5 * 60_000 }),
    ])
    const { send, calls } = sender()
    expect(await runTick(redis, send, NOW)).toMatchObject({ devices: 1, sent: 2 })
    expect(calls).toEqual(['Agora', 'Quase'])

    // Same minute again: nothing new. Five minutes later: the last one.
    expect((await runTick(redis, send, NOW)).sent).toBe(0)
    expect((await runTick(redis, send, NOW + 5 * 60_000)).sent).toBe(1)
    expect(calls).toEqual(['Agora', 'Quase', 'Depois'])
  })

  it('drops notifications that are too late', async () => {
    const redis = await setup([item({ at: NOW })])
    const { send } = sender()
    expect(await runTick(redis, send, NOW + STALE_MS + 1)).toMatchObject({ sent: 0, stale: 1 })
    expect(send).not.toHaveBeenCalled()
  })

  it('retries a failed send on the next tick', async () => {
    const redis = await setup([item({ at: NOW })])
    const { send } = sender(['error', 'ok'])
    expect(await runTick(redis, send, NOW)).toMatchObject({ sent: 0, retried: 1 })
    expect(await runTick(redis, send, NOW + 60_000)).toMatchObject({ sent: 1 })
  })

  it('forgets a device whose subscription is gone', async () => {
    const redis = await setup([item({ id: 'a', at: NOW }), item({ id: 'b', at: NOW })])
    const { send } = sender(['gone'])
    expect(await runTick(redis, send, NOW)).toMatchObject({ removedDevices: 1, sent: 0 })
    expect(send).toHaveBeenCalledTimes(1)
    expect(redis.data.has(`dc:sub:${DEVICE}`)).toBe(false)
  })
})

describe('sendTest', () => {
  it('sends to a known device and reports unknown or expired ones', async () => {
    const redis = fakeRedis()
    const { send, calls } = sender(['ok', 'gone'])
    await expect(sendTest(redis, send, DEVICE)).rejects.toMatchObject({ status: 404 })

    await saveSchedule(redis, { deviceId: DEVICE, subscription, items: [], skipped: 0 })
    await sendTest(redis, send, DEVICE)
    expect(calls).toEqual(['DayCheck'])
    await expect(sendTest(redis, send, DEVICE)).rejects.toMatchObject({ status: 410 })
    expect(redis.data.has(`dc:sub:${DEVICE}`)).toBe(false)
  })
})

describe('isAuthorized', () => {
  it('accepts the secret as a bearer token or ?key=', () => {
    const secret = 's3cr3t-value'
    expect(isAuthorized(new Request('https://x/api/push/tick', { headers: { authorization: `Bearer ${secret}` } }), secret)).toBe(true)
    expect(isAuthorized(new Request(`https://x/api/push/tick?key=${secret}`), secret)).toBe(true)
    expect(isAuthorized(new Request('https://x/api/push/tick?key=wrong'), secret)).toBe(false)
    expect(isAuthorized(new Request('https://x/api/push/tick'), secret)).toBe(false)
  })
})

describe('createRedis', () => {
  it('talks to the Upstash REST API with the Vercel variables', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify([{ result: 1 }, { result: 'OK' }])))
    vi.stubGlobal('fetch', fetchMock)
    try {
      const redis = createRedis({ KV_REST_API_URL: 'https://db.upstash.io/', KV_REST_API_TOKEN: 'tok' })
      expect(await redis.pipeline([['SADD', 'k', 'v'], ['SET', 'a', 'b']])).toEqual([1, 'OK'])
      expect(fetchMock).toHaveBeenCalledWith('https://db.upstash.io/pipeline', expect.objectContaining({ method: 'POST' }))
      const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1]
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer tok')
      expect(JSON.parse(String(init.body))).toEqual([['SADD', 'k', 'v'], ['SET', 'a', 'b']])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('says clearly when it is not configured', () => {
    expect(() => createRedis({})).toThrow(/não configurado/)
  })
})

describe('VAPID public key', () => {
  it('is the same on the server and in the app', () => {
    expect(VAPID_PUBLIC_KEY).toBe(CLIENT_VAPID_KEY)
  })
})
