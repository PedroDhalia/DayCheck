import { useLayoutEffect } from 'react'
import { dataActions } from '@/store'
import { useToday } from './useToday'

/**
 * Creates the recurring tasks' instances that are due up to today: on
 * start, at midnight and when the app comes back to the foreground.
 * Layout effect: runs before the first paint, so today's list never
 * flashes empty. (Changes to the rules sync by themselves in the store.)
 */
export function useRecurringSync() {
  const today = useToday()
  useLayoutEffect(() => {
    dataActions.syncRecurring(today)
  }, [today])
}
