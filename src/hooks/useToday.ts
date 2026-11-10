import { useEffect, useState } from 'react'
import { todayKey } from '@/lib/dates'

/**
 * Today's date key, kept fresh: updates at midnight and whenever the app
 * comes back to the foreground (an installed PWA can stay open for days).
 */
export function useToday(): string {
  const [today, setToday] = useState(todayKey)

  useEffect(() => {
    const refresh = () => setToday(todayKey())
    const now = new Date()
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const timer = setTimeout(refresh, nextMidnight.getTime() - now.getTime() + 1000)

    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [today])

  return today
}
