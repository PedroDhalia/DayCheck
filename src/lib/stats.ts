import type { Period, Task } from '@/types'
import { shiftDateKey } from './dates'
import { PERIODS } from './periods'
import { progressOf, type Progress } from './tasks'

/** Progress per date key, only for days that have tasks. */
export function dailyProgressMap(tasks: readonly Task[]): Map<string, Progress> {
  const byDate = new Map<string, Task[]>()
  for (const task of tasks) {
    const list = byDate.get(task.date)
    if (list) list.push(task)
    else byDate.set(task.date, [task])
  }
  const result = new Map<string, Progress>()
  for (const [date, list] of byDate) result.set(date, progressOf(list))
  return result
}

export type RangeKind = '7d' | '30d' | 'month'

/** Date keys of a range, oldest first, always ending today. */
export function rangeDays(kind: RangeKind, today: string): string[] {
  const start =
    kind === '7d' ? shiftDateKey(today, -6) : kind === '30d' ? shiftDateKey(today, -29) : `${today.slice(0, 8)}01`
  const days: string[] = []
  for (let day = start; day <= today; day = shiftDateKey(day, 1)) days.push(day)
  return days
}

export interface DayStat extends Progress {
  date: string
}

export interface TypeStat extends Progress {
  /** null = tasks without a type */
  typeId: string | null
}

export interface DashboardStats {
  days: DayStat[]
  /** Mean of the daily % over days that have tasks (not weighted by task count). */
  averageRatio: number | null
  daysWithTasks: number
  /** Tasks planned for days in the range. */
  total: number
  done: number
  byType: TypeStat[]
  byPeriod: Record<Period, Progress>
  /** Period with the highest completion, when at least two periods have tasks. */
  bestPeriod: Period | null
}

/**
 * Stats for the given days. `typeOrder` keeps type rows in the user's order;
 * tasks without a type come last.
 */
export function computeDashboard(tasks: readonly Task[], days: string[], typeOrder: string[]): DashboardStats {
  const daySet = new Set(days)
  const inRange = tasks.filter((t) => daySet.has(t.date))

  const perDay = dailyProgressMap(inRange)
  const dayStats: DayStat[] = days.map((date) => ({
    date,
    ...(perDay.get(date) ?? { total: 0, done: 0, ratio: null }),
  }))
  const ratios = dayStats.flatMap((d) => (d.ratio === null ? [] : [d.ratio]))
  const averageRatio = ratios.length > 0 ? ratios.reduce((a, b) => a + b, 0) / ratios.length : null

  // By type (in the user's order; unknown/absent type → "Sem tipo").
  const known = new Set(typeOrder)
  const byTypeId = new Map<string | null, Task[]>()
  for (const task of inRange) {
    const id = task.typeId && known.has(task.typeId) ? task.typeId : null
    const list = byTypeId.get(id)
    if (list) list.push(task)
    else byTypeId.set(id, [task])
  }
  const byType: TypeStat[] = [...typeOrder, null].flatMap((typeId) => {
    const list = byTypeId.get(typeId)
    return list ? [{ typeId, ...progressOf(list) }] : []
  })

  const byPeriod = Object.fromEntries(
    PERIODS.map((p) => [p, progressOf(inRange.filter((t) => t.period === p))]),
  ) as Record<Period, Progress>

  const withTasks = PERIODS.filter((p) => byPeriod[p].ratio !== null)
  const bestPeriod =
    withTasks.length >= 2
      ? withTasks.reduce((best, p) => {
          const a = byPeriod[p]
          const b = byPeriod[best]
          return a.ratio! > b.ratio! || (a.ratio === b.ratio && a.done > b.done) ? p : best
        })
      : null

  return {
    days: dayStats,
    averageRatio,
    daysWithTasks: ratios.length,
    total: inRange.length,
    done: inRange.filter((t) => t.completed).length,
    byType,
    byPeriod,
    bestPeriod,
  }
}

/**
 * Streaks of 100% days over the whole history.
 * - Days without tasks are ignored (neither count nor break).
 * - Today, while not complete, does not break the current streak.
 * - Future days are ignored.
 */
export function computeStreaks(tasks: readonly Task[], today: string): { current: number; best: number } {
  const perDay = dailyProgressMap(tasks)
  const days = [...perDay.keys()].filter((d) => d <= today).sort()
  let run = 0
  let best = 0
  for (const day of days) {
    if (perDay.get(day)!.ratio === 1) {
      run++
      best = Math.max(best, run)
    } else if (day !== today) {
      run = 0
    }
  }
  return { current: run, best }
}
