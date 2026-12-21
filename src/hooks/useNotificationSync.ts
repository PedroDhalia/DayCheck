import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { syncNotifications } from '@/services/push'
import { useAllTasks, useRecurringTasks } from '@/store'
import { useNotificationStore } from '@/store/notificationStore'
import { useToday } from './useToday'

const DEBOUNCE_MS = 1500

/**
 * Keeps the push server's list of upcoming notifications in sync: after
 * changes to tasks or settings (debounced), on a new day and whenever the
 * app comes back to the foreground. Also opens the day of a tapped
 * notification when the app was already open.
 */
export function useNotificationSync() {
  const enabled = useNotificationStore((s) => s.enabled)
  const leadMinutes = useNotificationStore((s) => s.leadMinutes)
  const tasks = useAllTasks()
  const recurring = useRecurringTasks()
  const today = useToday()
  const [foregrounds, setForegrounds] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') setForegrounds((n) => n + 1)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  useEffect(() => {
    if (!enabled) return
    const timer = setTimeout(() => void syncNotifications().catch(() => {}), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [enabled, leadMinutes, tasks, recurring, today, foregrounds])

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; url?: string } | null
      if (data?.type === 'daycheck:navigate' && typeof data.url === 'string' && data.url.startsWith('/')) {
        navigate(data.url)
      }
    }
    navigator.serviceWorker.addEventListener('message', onMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [navigate])
}
