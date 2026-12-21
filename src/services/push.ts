import { useDataStore } from '@/store/dataStore'
import { useNotificationStore } from '@/store/notificationStore'
import { buildPushItems, hashString, type PushItem } from '@/lib/notifications'
import { VAPID_PUBLIC_KEY } from '@/lib/pushConfig'

/**
 * Browser side of the notifications: permission, push subscription and
 * keeping the server's list of upcoming notifications up to date.
 */

export type PushSupport = 'supported' | 'needs-install' | 'unsupported'

export function pushSupport(): PushSupport {
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'supported'
  // iOS only offers push to apps added to the Home Screen (iOS 16.4+).
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  return ios ? 'needs-install' : 'unsupported'
}

export function notificationPermission(): NotificationPermission {
  return 'Notification' in window ? Notification.permission : 'default'
}

export class PushError extends Error {}

async function serviceWorker(): Promise<ServiceWorkerRegistration> {
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 10_000))
  const registration = await Promise.race([navigator.serviceWorker.ready, timeout])
  if (!registration) throw new PushError('O app ainda está terminando de instalar. Tente de novo em instantes.')
  return registration
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = (value + '='.repeat((4 - (value.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

/**
 * Asks for permission and subscribes. Call it straight from a tap: iOS
 * only shows the permission prompt for a user gesture.
 */
export async function subscribeToPush(): Promise<PushSubscription> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new PushError(
      permission === 'denied'
        ? 'As notificações estão bloqueadas. Libere em Ajustes do iPhone → Notificações → DayCheck.'
        : 'Permissão não concedida.',
    )
  }
  const registration = await serviceWorker()
  return (
    (await registration.pushManager.getSubscription()) ??
    registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(VAPID_PUBLIC_KEY) })
  )
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  return (await serviceWorker()).pushManager.getSubscription()
}

async function api(path: string, method: 'POST' | 'DELETE', body: unknown): Promise<void> {
  let response: Response
  try {
    response = await fetch(`/api/push/${path}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new PushError('Sem conexão com o servidor.')
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null
    throw new PushError(data?.error ?? `Erro ${response.status} no servidor.`)
  }
}

export function sendTestNotification(): Promise<void> {
  return api('test', 'POST', { deviceId: useNotificationStore.getState().deviceId })
}

/** Turns notifications off on this device and forgets it on the server. */
export async function unsubscribeFromPush(): Promise<void> {
  const { deviceId, setEnabled } = useNotificationStore.getState()
  setEnabled(false)
  await Promise.allSettled([
    currentSubscription().then((sub) => sub?.unsubscribe()),
    api('schedule', 'DELETE', { deviceId }),
  ])
}

/** Resync even if nothing changed after this long (keeps the server's list fresh). */
const RESYNC_MS = 6 * 60 * 60 * 1000
let running: Promise<void> | null = null

/**
 * Sends the upcoming notifications to the server when they changed.
 * Called after every data change (debounced) and when the app opens.
 */
export function syncNotifications({ force = false } = {}): Promise<void> {
  // One at a time; a call during a sync waits for it and then runs.
  const run = async () => {
    const store = useNotificationStore.getState()
    if (!store.enabled) return
    try {
      const subscription = await currentSubscription()
      if (!subscription) {
        store.setEnabled(false)
        store.setSyncError('A permissão foi removida neste aparelho. Ative as notificações de novo.')
        return
      }
      const { tasks, recurring } = useDataStore.getState()
      const items: PushItem[] = buildPushItems(tasks, recurring, store.leadMinutes)
      const json = subscription.toJSON()
      const hash = hashString(JSON.stringify([json.endpoint, items]))
      const fresh = store.lastSync && store.lastSync.hash === hash && Date.now() - store.lastSync.at < RESYNC_MS
      if (fresh && !force) return

      await api('schedule', 'POST', { deviceId: store.deviceId, subscription: json, items })
      useNotificationStore.getState().setSynced(hash)
    } catch (error) {
      useNotificationStore.getState().setSyncError(error instanceof Error ? error.message : String(error))
      if (force) throw error
    }
  }
  const next = (running ?? Promise.resolve()).catch(() => {}).then(run)
  running = next
  next
    .finally(() => {
      if (running === next) running = null
    })
    .catch(() => {})
  return next
}
