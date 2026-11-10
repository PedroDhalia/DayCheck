import { addDays, differenceInCalendarDays, format, isValid } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/** Dates are stored as local 'YYYY-MM-DD' keys (no time zone surprises). */
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/

export function toDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

/** Parses a 'YYYY-MM-DD' key as a local date at midnight. */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function isValidDateKey(key: string | undefined | null): key is string {
  if (!key || !DATE_KEY_RE.test(key)) return false
  const date = parseDateKey(key)
  return isValid(date) && toDateKey(date) === key
}

export function todayKey(now: Date = new Date()): string {
  return toDateKey(now)
}

export function shiftDateKey(key: string, days: number): string {
  return toDateKey(addDays(parseDateKey(key), days))
}

/** 'HH:mm' for the given moment. */
export function currentTime(now: Date = new Date()): string {
  return format(now, 'HH:mm')
}

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

/** "Segunda, 9 de novembro" (adds the year when it is not the current one). */
export function formatLongDate(key: string, now: Date = new Date()): string {
  const date = parseDateKey(key)
  const base = `${WEEKDAYS[date.getDay()]}, ${format(date, "d 'de' MMMM", { locale: ptBR })}`
  return date.getFullYear() === now.getFullYear() ? base : `${base} de ${date.getFullYear()}`
}

/** "12 de novembro" (adds the year when it is not the current one). */
export function formatShortDate(key: string, now: Date = new Date()): string {
  const date = parseDateKey(key)
  const base = format(date, "d 'de' MMMM", { locale: ptBR })
  return date.getFullYear() === now.getFullYear() ? base : `${base} de ${date.getFullYear()}`
}

/** "Hoje", "Amanhã", "Ontem", "Em 3 dias", "Há 5 dias". */
export function relativeDayLabel(key: string, now: Date = new Date()): string {
  const diff = differenceInCalendarDays(parseDateKey(key), now)
  if (diff === 0) return 'Hoje'
  if (diff === 1) return 'Amanhã'
  if (diff === -1) return 'Ontem'
  return diff > 0 ? `Em ${diff} dias` : `Há ${-diff} dias`
}
