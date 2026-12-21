import { sendNotification, WebPushError } from 'web-push'
import { DEFAULT_VAPID_SUBJECT, VAPID_PUBLIC_KEY } from './config.js'
import { requireEnv } from './http.js'
import type { Sender } from './push.js'

/** Web Push sender (VAPID + payload encryption by the web-push library). */
export function createSender(env: Record<string, string | undefined> = process.env): Sender {
  const vapidDetails = {
    subject: env.VAPID_SUBJECT || DEFAULT_VAPID_SUBJECT,
    publicKey: VAPID_PUBLIC_KEY,
    privateKey: requireEnv(env, 'VAPID_PRIVATE_KEY'),
  }

  return async (subscription, payload) => {
    try {
      // TTL: a reminder that arrives more than 10 minutes late is not useful.
      await sendNotification(subscription, payload, { vapidDetails, TTL: 600, urgency: 'high', timeout: 8000 })
      return 'ok'
    } catch (error) {
      const status = error instanceof WebPushError ? error.statusCode : undefined
      if (status === 404 || status === 410) return 'gone'
      console.error('push failed', status ?? (error instanceof Error ? error.message : error))
      return 'error'
    }
  }
}
