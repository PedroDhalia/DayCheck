import type { Task } from '@/types'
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
