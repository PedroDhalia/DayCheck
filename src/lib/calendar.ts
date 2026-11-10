import { addMonths, format, getDaysInMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toDateKey } from './dates'

export interface CalendarDay {
  key: string
  day: number
}

/** 'YYYY-MM' */
const MONTH_KEY_RE = /^(\d{4})-(0[1-9]|1[0-2])$/

export function toMonthKey(date: Date): string {
  return format(date, 'yyyy-MM')
}

export function parseMonthKey(key: string | null | undefined): Date | null {
  const match = key ? MONTH_KEY_RE.exec(key) : null
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, 1) : null
}

export function shiftMonthKey(key: string, months: number): string {
  const date = parseMonthKey(key)
  if (!date) throw new Error(`Invalid month key: ${key}`)
  return toMonthKey(addMonths(date, months))
}

/** "Novembro 2026" */
export function formatMonthTitle(key: string): string {
  const date = parseMonthKey(key)
  if (!date) return ''
  const text = format(date, 'MMMM yyyy', { locale: ptBR })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * Month grid, weeks starting on Sunday. `null` cells pad the first and
 * last weeks so the length is a multiple of 7.
 */
export function monthGrid(monthKey: string): Array<CalendarDay | null> {
  const first = parseMonthKey(monthKey)
  if (!first) return []
  const year = first.getFullYear()
  const month = first.getMonth()

  const cells: Array<CalendarDay | null> = Array.from({ length: first.getDay() }, () => null)
  const days = getDaysInMonth(first)
  for (let day = 1; day <= days; day++) {
    cells.push({ key: toDateKey(new Date(year, month, day)), day })
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export type HeatLevel = 0 | 1 | 2 | 3 | 4 | 5

/**
 * Heatmap intensity for a day's completion ratio.
 * null = no tasks (neutral) · 0 = 0% · 1 <25% · 2 <50% · 3 <75% · 4 <100% · 5 = 100%
 */
export function heatLevel(ratio: number | null): HeatLevel | null {
  if (ratio === null) return null
  if (ratio <= 0) return 0
  if (ratio >= 1) return 5
  if (ratio < 0.25) return 1
  if (ratio < 0.5) return 2
  if (ratio < 0.75) return 3
  return 4
}
