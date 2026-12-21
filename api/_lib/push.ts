import { HttpError } from './http.js'
import type { RedisClient } from './redis.js'

/** One notification to deliver at `at` (epoch ms). */
export interface PushItem {
  id: string
  at: number
  title: string
  body: string
  /** Path inside the app opened by a tap, e.g. "/dia/2026-12-21". */
  url: string
  /** Notifications with the same tag replace each other (early warning → "agora"). */
  tag: string
}

export interface PushSubscriptionData {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

export interface Schedule {
  deviceId: string
  subscription: PushSubscriptionData
  items: PushItem[]
  /** Invalid items that were ignored. */
  skipped: number
}

export type SendResult = 'ok' | 'gone' | 'error'
/** Delivers one payload; 'gone' = the subscription no longer exists. */
export type Sender = (subscription: PushSubscriptionData, payload: string) => Promise<SendResult>

export const LIMITS = {
  items: 600,
  devices: 10,
  horizonMs: 45 * 24 * 60 * 60 * 1000,
}

/** Items up to this much ahead are sent in the current tick (the clock calls once a minute). */
export const EARLY_MS = 30_000
/** Later than this, a notification is dropped instead of sent (e.g. the clock was down). */
export const STALE_MS = 10 * 60_000
/** A failed send is retried on the next ticks while it is this recent. */
export const RETRY_MS = 3 * 60_000

const DEVICES_KEY = 'dc:devices'
const subKey = (deviceId: string) => `dc:sub:${deviceId}`
const queueKey = (deviceId: string) => `dc:queue:${deviceId}`

const DEVICE_ID_RE = /^[A-Za-z0-9_-]{20,64}$/
const BASE64URL_RE = /^[A-Za-z0-9_-]+=*$/
const APP_PATH_RE = /^\/[A-Za-z0-9/_-]{0,99}$/

/** Only real push services: the server must not be usable to POST anywhere. */
const PUSH_HOSTS = [/^web\.push\.apple\.com$/, /\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/]

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function shortString(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max
}

export function parseDeviceId(body: unknown): string {
  const deviceId = isObject(body) ? body.deviceId : undefined
  if (typeof deviceId !== 'string' || !DEVICE_ID_RE.test(deviceId)) throw new HttpError(400, 'deviceId inválido.')
  return deviceId
}

export function parseSubscription(value: unknown): PushSubscriptionData {
  if (!isObject(value) || typeof value.endpoint !== 'string' || !isObject(value.keys)) {
    throw new HttpError(400, 'Inscrição de push inválida.')
  }
  let host: string
  try {
    const url = new URL(value.endpoint)
    if (url.protocol !== 'https:' || value.endpoint.length > 2048) throw new Error()
    host = url.hostname
  } catch {
    throw new HttpError(400, 'Endereço de push inválido.')
  }
  if (!PUSH_HOSTS.some((re) => re.test(host))) throw new HttpError(400, 'Serviço de push não suportado.')

  const { p256dh, auth } = value.keys
  if (!shortString(p256dh, 200) || !shortString(auth, 100) || !BASE64URL_RE.test(p256dh) || !BASE64URL_RE.test(auth)) {
    throw new HttpError(400, 'Chaves de push inválidas.')
  }
  return { endpoint: value.endpoint, keys: { p256dh, auth } }
}

function parseItem(raw: unknown, now: number): PushItem | null {
  if (!isObject(raw)) return null
  const { id, at, title, body, url, tag } = raw
  if (!shortString(id, 120) || !shortString(tag, 120)) return null
  if (typeof at !== 'number' || !Number.isFinite(at) || at < now - 60_000 || at > now + LIMITS.horizonMs) return null
  if (typeof title !== 'string' || title.trim().length === 0 || title.length > 200) return null
  if (typeof body !== 'string' || body.length > 120) return null
  if (typeof url !== 'string' || !APP_PATH_RE.test(url)) return null
  return { id, at: Math.round(at), title: title.trim(), body, url, tag }
}

/** Validates the body of POST /api/push/schedule. Bad items are skipped; a bad device/subscription is a 400. */
export function parseSchedule(body: unknown, now: number): Schedule {
  const deviceId = parseDeviceId(body)
  const record = body as Record<string, unknown>
  const subscription = parseSubscription(record.subscription)
  if (!Array.isArray(record.items)) throw new HttpError(400, 'items deve ser uma lista.')
  if (record.items.length > LIMITS.items) throw new HttpError(413, `No máximo ${LIMITS.items} avisos.`)

  const items: PushItem[] = []
  const ids = new Set<string>()
  for (const raw of record.items) {
    const item = parseItem(raw, now)
    if (item && !ids.has(item.id)) {
      ids.add(item.id)
      items.push(item)
    }
  }
  return { deviceId, subscription, items, skipped: record.items.length - items.length }
}

/** Replaces everything stored for the device (its subscription and upcoming notifications). */
export async function saveSchedule(redis: RedisClient, schedule: Schedule): Promise<void> {
  const { deviceId, subscription, items } = schedule
  const [isMember, count] = await redis.pipeline([
    ['SISMEMBER', DEVICES_KEY, deviceId],
    ['SCARD', DEVICES_KEY],
  ])
  if (isMember !== 1 && Number(count) >= LIMITS.devices) {
    throw new HttpError(403, 'Limite de dispositivos atingido.')
  }

  const commands: Array<Array<string | number>> = [
    ['SET', subKey(deviceId), JSON.stringify(subscription)],
    ['DEL', queueKey(deviceId)],
  ]
  if (items.length > 0) {
    commands.push(['ZADD', queueKey(deviceId), ...items.flatMap((item) => [item.at, JSON.stringify(item)])])
  }
  commands.push(['SADD', DEVICES_KEY, deviceId])
  await redis.transaction(commands)
}

export async function clearDevice(redis: RedisClient, deviceId: string): Promise<void> {
  await redis.transaction([
    ['DEL', subKey(deviceId)],
    ['DEL', queueKey(deviceId)],
    ['SREM', DEVICES_KEY, deviceId],
  ])
}

export function payloadOf(item: Pick<PushItem, 'title' | 'body' | 'url' | 'tag'>): string {
  return JSON.stringify({ title: item.title, body: item.body, url: item.url, tag: item.tag })
}

function parseMember(member: string): PushItem | null {
  try {
    const item = JSON.parse(member) as PushItem
    return typeof item.at === 'number' && typeof item.title === 'string' ? item : null
  } catch {
    return null
  }
}

export interface TickStats {
  devices: number
  sent: number
  stale: number
  retried: number
  failed: number
  removedDevices: number
}

/**
 * Sends the notifications that are due. Called once a minute by the
 * external clock. Each item is claimed with ZREM before sending, so two
 * overlapping ticks never send it twice.
 */
export async function runTick(redis: RedisClient, send: Sender, now: number): Promise<TickStats> {
  const devices = ((await redis.cmd('SMEMBERS', DEVICES_KEY)) as string[] | null) ?? []
  const stats: TickStats = { devices: devices.length, sent: 0, stale: 0, retried: 0, failed: 0, removedDevices: 0 }

  for (const deviceId of devices) {
    const due = ((await redis.cmd('ZRANGEBYSCORE', queueKey(deviceId), '-inf', now + EARLY_MS)) as string[] | null) ?? []
    if (due.length === 0) continue

    const [subJson, ...claimed] = await redis.pipeline([
      ['GET', subKey(deviceId)],
      ...due.map((member) => ['ZREM', queueKey(deviceId), member]),
    ])
    if (typeof subJson !== 'string') {
      await clearDevice(redis, deviceId)
      stats.removedDevices++
      continue
    }
    const subscription = JSON.parse(subJson) as PushSubscriptionData

    for (const [i, member] of due.entries()) {
      if (claimed[i] !== 1) continue // another tick took it
      const item = parseMember(member)
      if (!item) continue
      if (item.at < now - STALE_MS) {
        stats.stale++
        continue
      }
      const result = await send(subscription, payloadOf(item))
      if (result === 'gone') {
        await clearDevice(redis, deviceId)
        stats.removedDevices++
        break
      }
      if (result === 'ok') {
        stats.sent++
      } else if (now - item.at < RETRY_MS) {
        await redis.cmd('ZADD', queueKey(deviceId), item.at, member)
        stats.retried++
      } else {
        stats.failed++
      }
    }
  }
  return stats
}

export const TEST_NOTIFICATION = {
  title: 'DayCheck',
  body: 'Tudo certo! As notificações estão funcionando.',
  url: '/ajustes',
  tag: 'daycheck-test',
}

/** Sends a test notification right away to the device. */
export async function sendTest(redis: RedisClient, send: Sender, deviceId: string): Promise<void> {
  const subJson = await redis.cmd('GET', subKey(deviceId))
  if (typeof subJson !== 'string') throw new HttpError(404, 'Dispositivo não encontrado. Ative as notificações de novo.')
  const result = await send(JSON.parse(subJson) as PushSubscriptionData, payloadOf(TEST_NOTIFICATION))
  if (result === 'gone') {
    await clearDevice(redis, deviceId)
    throw new HttpError(410, 'A inscrição deste aparelho expirou. Ative as notificações de novo.')
  }
  if (result === 'error') throw new HttpError(502, 'O serviço de push recusou o envio. Tente de novo.')
}
