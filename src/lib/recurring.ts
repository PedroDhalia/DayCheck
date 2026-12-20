import type { RecurringTask, Task, Weekday } from '@/types'
import { isValidDateKey, parseDateKey, shiftDateKey } from './dates'

export const ALL_WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6]

/** Same order as the calendar (week starts on Sunday). */
export const WEEKDAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const
export const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const
export const WEEKDAY_NAMES = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
] as const

export type RepeatPreset = 'daily' | 'weekdays' | 'weekends' | 'custom'

export const PRESET_DAYS: Record<Exclude<RepeatPreset, 'custom'>, readonly Weekday[]> = {
  daily: ALL_WEEKDAYS,
  weekdays: [1, 2, 3, 4, 5],
  weekends: [0, 6],
}

export function isWeekday(value: unknown): value is Weekday {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6
}

/** Unique, valid and sorted. */
export function normalizeWeekdays(days: readonly unknown[]): Weekday[] {
  return [...new Set(days.filter(isWeekday))].sort((a, b) => a - b)
}

export function sameWeekdays(a: readonly Weekday[], b: readonly Weekday[]): boolean {
  const x = normalizeWeekdays(a)
  const y = normalizeWeekdays(b)
  return x.length === y.length && x.every((d, i) => d === y[i])
}

export function presetOf(days: readonly Weekday[]): RepeatPreset {
  for (const preset of ['daily', 'weekdays', 'weekends'] as const) {
    if (sameWeekdays(days, PRESET_DAYS[preset])) return preset
  }
  return 'custom'
}

/** "Todo dia", "Dias úteis", "Fins de semana", "Toda segunda", "Seg, Qua e Sex". */
export function describeRepeat(days: readonly Weekday[]): string {
  const list = normalizeWeekdays(days)
  const preset = presetOf(list)
  if (preset === 'daily') return 'Todo dia'
  if (preset === 'weekdays') return 'Dias úteis'
  if (preset === 'weekends') return 'Fins de semana'
  if (list.length === 0) return 'Nunca'
  if (list.length === 1) {
    const day = list[0]
    // sábado and domingo are masculine; the other days are feminine.
    return `${day === 0 || day === 6 ? 'Todo' : 'Toda'} ${WEEKDAY_NAMES[day].replace('-feira', '')}`
  }
  const names = list.map((d) => WEEKDAY_SHORT[d])
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
}

export function weekdayOf(dateKey: string): Weekday {
  return parseDateKey(dateKey).getDay() as Weekday
}

/** Whether the rule creates an instance on this day. */
export function occursOn(rule: RecurringTask, dateKey: string): boolean {
  return (
    !rule.paused &&
    dateKey >= rule.startDate &&
    rule.weekdays.includes(weekdayOf(dateKey)) &&
    !rule.skipDates.includes(dateKey)
  )
}

/** Date keys from `from` to `to`, both included (empty when from > to). */
export function datesBetween(from: string, to: string): string[] {
  if (!isValidDateKey(from) || !isValidDateKey(to)) return []
  const days: string[] = []
  for (let day = from; day <= to; day = shiftDateKey(day, 1)) days.push(day)
  return days
}

export function buildInstance(rule: RecurringTask, date: string, id: string, createdAt: string): Task {
  const task: Task = {
    id,
    title: rule.title,
    date,
    period: rule.period,
    completed: false,
    createdAt,
    recurringId: rule.id,
  }
  if (rule.time) task.time = rule.time
  if (rule.typeId) task.typeId = rule.typeId
  return task
}

/**
 * Instances that should exist on the given days but don't yet.
 * Order: by day, then in the rules' order (keeps untimed tasks stable).
 */
export function missingInstances(
  rules: readonly RecurringTask[],
  tasks: readonly Task[],
  dates: readonly string[],
  makeId: () => string,
  createdAt: string,
): Task[] {
  const existing = new Set(tasks.flatMap((t) => (t.recurringId ? [`${t.recurringId}|${t.date}`] : [])))
  const created: Task[] = []
  for (const date of dates) {
    for (const rule of rules) {
      if (occursOn(rule, date) && !existing.has(`${rule.id}|${date}`)) {
        created.push(buildInstance(rule, date, makeId(), createdAt))
      }
    }
  }
  return created
}

/** First day that may still be missing instances, up to today (null = nothing to do). */
export function catchUpStart(rules: readonly RecurringTask[], today: string): string | null {
  let start: string | null = null
  for (const rule of rules) {
    if (rule.paused || rule.startDate > today) continue
    if (start === null || rule.startDate < start) start = rule.startDate
  }
  return start
}

const PREVIEW_PREFIX = 'preview:'

/**
 * Future days are not stored ahead of time: their instances are shown as
 * previews and only saved when the user interacts with one.
 */
export function previewInstances(rules: readonly RecurringTask[], tasks: readonly Task[], date: string): Task[] {
  return rules.flatMap((rule) =>
    missingInstances([rule], tasks, [date], () => `${PREVIEW_PREFIX}${rule.id}:${date}`, rule.createdAt),
  )
}

export function isPreviewTask(task: Task): boolean {
  return task.id.startsWith(PREVIEW_PREFIX)
}
