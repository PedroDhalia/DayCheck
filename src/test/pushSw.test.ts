import { describe, expect, it, vi } from 'vitest'
import source from '../../public/push-sw.js?raw'

type Handler = (event: Record<string, unknown>) => void

/** Runs public/push-sw.js against a fake service worker global. */
function loadServiceWorker(openWindows: Array<{ url: string }> = []) {
  const handlers: Record<string, Handler> = {}
  const clients = openWindows.map((w) => ({ ...w, focus: vi.fn(async () => {}), postMessage: vi.fn() }))
  const self = {
    location: { origin: 'https://daycheck.test' },
    addEventListener: (type: string, fn: Handler) => {
      handlers[type] = fn
    },
    registration: { showNotification: vi.fn(async () => {}) },
    clients: { matchAll: vi.fn(async () => clients), openWindow: vi.fn(async () => null) },
  }
  new Function('self', source)(self)

  async function dispatch(type: string, event: Record<string, unknown>) {
    let pending: unknown
    handlers[type]({ ...event, waitUntil: (p: unknown) => (pending = p) })
    await pending
  }
  return { self, clients, dispatch }
}

const pushEvent = (data: unknown) => ({
  data: { json: () => (typeof data === 'string' ? JSON.parse(data) : data), text: () => String(data) },
})

describe('push service worker', () => {
  it('shows the notification sent by the server', async () => {
    const { self, dispatch } = loadServiceWorker()
    await dispatch('push', pushEvent({ title: 'Academia', body: 'Agora · 07:00', url: '/dia/2026-12-21', tag: 'r1@2026-12-21' }))
    expect(self.registration.showNotification).toHaveBeenCalledWith('Academia', {
      body: 'Agora · 07:00',
      tag: 'r1@2026-12-21',
      data: { url: '/dia/2026-12-21' },
      icon: '/pwa-192x192.png',
      badge: '/pwa-64x64.png',
    })
  })

  it('always shows something, and never links outside the app', async () => {
    const { self, dispatch } = loadServiceWorker()
    await dispatch('push', pushEvent('not json'))
    await dispatch('push', pushEvent({ title: 'X', url: 'https://evil.example' }))
    const calls = self.registration.showNotification.mock.calls as unknown as Array<[string, { body: string; data: { url: string } }]>
    expect(calls[0][0]).toBe('DayCheck')
    expect(calls[0][1].body).toBe('not json')
    expect(calls[1][1].data.url).toBe('/')
  })

  it('a tap opens the day: in the open app, or by opening it', async () => {
    const notification = { close: vi.fn(), data: { url: '/dia/2026-12-21' } }

    const open = loadServiceWorker([{ url: 'https://daycheck.test/ajustes' }])
    await open.dispatch('notificationclick', { notification })
    expect(notification.close).toHaveBeenCalled()
    expect(open.clients[0].focus).toHaveBeenCalled()
    expect(open.clients[0].postMessage).toHaveBeenCalledWith({ type: 'daycheck:navigate', url: '/dia/2026-12-21' })
    expect(open.self.clients.openWindow).not.toHaveBeenCalled()

    const closed = loadServiceWorker()
    await closed.dispatch('notificationclick', { notification })
    expect(closed.self.clients.openWindow).toHaveBeenCalledWith('https://daycheck.test/dia/2026-12-21')
  })
})
