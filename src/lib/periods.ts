import type { Period } from '@/types'

export const PERIODS: readonly Period[] = ['morning', 'afternoon', 'evening']

export const PERIOD_LABELS: Record<Period, string> = {
  morning: 'Manhã',
  afternoon: 'Tarde',
  evening: 'Noite',
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

export function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_RE.test(value)
}

/**
 * Suggested period for a time:
 * Manhã 05:00–11:59 · Tarde 12:00–17:59 · Noite 18:00–04:59
 */
export function periodFromTime(time: string): Period {
  const hour = Number(time.slice(0, 2))
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 18) return 'afternoon'
  return 'evening'
}
