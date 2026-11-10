import type { Task } from '@/types'

let seq = 0

/** Builds a Task for tests; createdAt increases with each call. */
export function makeTask(partial: Partial<Task> = {}): Task {
  seq += 1
  return {
    id: `t${seq}`,
    title: `Task ${seq}`,
    date: '2026-11-09',
    period: 'morning',
    completed: false,
    createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, seq)).toISOString(),
    ...partial,
  }
}
