import type { Period, RecurringTask, Task } from '@/types'
import { parseDateKey, shiftDateKey, todayKey } from './dates'
import { datesBetween, previewInstances } from './recurring'

/** One notification for the push server (same shape as api/_lib/push.ts). */
export interface PushItem {
  id: string
  /** epoch ms */
  at: number
  title: string
  body: string
  url: string
  /** Same tag = the "agora" notification replaces the early one. */
  tag: string
}

/** How far ahead notifications are sent to the server (renewed whenever the app opens). */
export const PUSH_HORIZON_DAYS = 21
/** The server accepts at most this many. */
export const MAX_PUSH_ITEMS = 600

/** "Avisar antes" options, in minutes (0 = only at the time). */
export const LEAD_OPTIONS = [0, 5, 10, 15, 30, 60] as const

/** Tasks without a time are notified once, at the start of their period. */
export const PERIOD_NOTIFY_TIMES: Record<Period, string> = {
  morning: '07:00',
  afternoon: '12:00',
  evening: '19:00',
}

const PERIOD_BODIES: Record<Period, string> = {
  morning: 'Para esta manhã',
  afternoon: 'Para esta tarde',
  evening: 'Para esta noite',
}

/** "5 min", "1 h" */
export function formatLead(minutes: number): string {
  return minutes % 60 === 0 ? `${minutes / 60} h` : `${minutes} min`
}

/**
 * The moment a task happens. Times before 05:00 belong to the night of
 * its day (as in the list order and the "Noite" period), so they fall on
 * the next calendar day.
 */
export function taskMoment(date: string, time: string): Date {
  const day = parseDateKey(date)
  const hours = Number(time.slice(0, 2))
  const minutes = Number(time.slice(3, 5))
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + (hours < 5 ? 1 : 0), hours, minutes)
}

/**
 * Notifications still to come for tasks that are not done: stored tasks,
 * plus recurring tasks on future days (not stored yet). The early warning
 * only applies to tasks with a time.
 */
export function buildPushItems(
  tasks: readonly Task[],
  rules: readonly RecurringTask[],
  leadMinutes: number,
  now: Date = new Date(),
  horizonDays: number = PUSH_HORIZON_DAYS,
): PushItem[] {
  const today = todayKey(now)
  const nowMs = now.getTime()

  const byDate = new Map<string, Task[]>()
  for (const task of tasks) {
    const list = byDate.get(task.date)
    if (list) list.push(task)
    else byDate.set(task.date, [task])
  }

  const items: PushItem[] = []
  // From yesterday: its late-night tasks (before 05:00) happen today.
  for (const date of datesBetween(shiftDateKey(today, -1), shiftDateKey(today, horizonDays - 1))) {
    const stored = byDate.get(date) ?? []
    const dayTasks = date > today ? [...stored, ...previewInstances(rules, stored, date)] : stored

    for (const task of dayTasks) {
      if (task.completed) continue
      const at = taskMoment(date, task.time || PERIOD_NOTIFY_TIMES[task.period]).getTime()
      const tag = `${task.recurringId ?? task.id}@${date}`
      const base = { title: task.title, url: `/dia/${date}`, tag }

      const body = task.time ? `Agora · ${task.time}` : PERIOD_BODIES[task.period]
      if (at > nowMs) items.push({ ...base, id: `${tag}:0`, at, body })
      if (!task.time) continue

      const early = at - leadMinutes * 60_000
      if (leadMinutes > 0 && early > nowMs) {
        items.push({ ...base, id: `${tag}:${leadMinutes}`, at: early, body: `Em ${formatLead(leadMinutes)} · ${task.time}` })
      }
    }
  }
  return items.sort((a, b) => a.at - b.at).slice(0, MAX_PUSH_ITEMS)
}

/** Short fingerprint to skip syncing when nothing changed (FNV-1a). */
export function hashString(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(36)
}
