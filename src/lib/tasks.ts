import type { Period, Task } from '@/types'
import { PERIODS } from './periods'

/**
 * Minutes used for ordering. Times before 05:00 belong to the late night,
 * so they sort after 23:59 (a 01:00 task comes after a 22:00 one).
 */
function timeSortKey(time: string): number {
  const minutes = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
  return minutes < 5 * 60 ? minutes + 24 * 60 : minutes
}

type Sortable = Pick<Task, 'time' | 'createdAt'>

/** Tasks with a time first (ascending), then those without (by creation). Also sorts recurring tasks. */
export function compareTasks(a: Sortable, b: Sortable): number {
  if (a.time && b.time) {
    return timeSortKey(a.time) - timeSortKey(b.time) || a.createdAt.localeCompare(b.createdAt)
  }
  if (a.time) return -1
  if (b.time) return 1
  return a.createdAt.localeCompare(b.createdAt)
}

export function groupByPeriod(tasks: readonly Task[]): Record<Period, Task[]> {
  const groups: Record<Period, Task[]> = { morning: [], afternoon: [], evening: [] }
  for (const task of tasks) groups[task.period].push(task)
  for (const period of PERIODS) groups[period].sort(compareTasks)
  return groups
}

export interface Progress {
  total: number
  done: number
  /** done / total, or null when there are no tasks (not 0%). */
  ratio: number | null
}

export function progressOf(tasks: readonly Task[]): Progress {
  const total = tasks.length
  const done = tasks.filter((t) => t.completed).length
  return { total, done, ratio: total > 0 ? done / total : null }
}

export function toPercent(ratio: number): number {
  return Math.round(ratio * 100)
}
