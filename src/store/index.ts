/**
 * Public data API. Components read through these hooks and write through
 * `dataActions` — never touching storage directly.
 */
import { useShallow } from 'zustand/react/shallow'
import type { DataSnapshot, RecurringTask, Task, TaskType, Weekday } from '@/types'
import {
  useDataStore,
  type RecurringInput,
  type RecurringRemoval,
  type TaskInput,
  type TypeInput,
} from './dataStore'

export type { RecurringInput, RecurringRemoval, TaskInput, TypeInput }

export function useTasksForDate(date: string): Task[] {
  return useDataStore(useShallow((s) => s.tasks.filter((t) => t.date === date)))
}

export function useAllTasks(): Task[] {
  return useDataStore((s) => s.tasks)
}

export function useTaskTypes(): TaskType[] {
  return useDataStore((s) => s.types)
}

export function useRecurringTasks(): RecurringTask[] {
  return useDataStore((s) => s.recurring)
}

const state = () => useDataStore.getState()

export const dataActions = {
  addTask: (input: TaskInput) => state().addTask(input),
  updateTask: (id: string, input: TaskInput) => state().updateTask(id, input),
  setTaskCompleted: (id: string, completed: boolean) => state().setTaskCompleted(id, completed),
  deleteTask: (id: string) => state().deleteTask(id),
  restoreTask: (task: Task) => state().restoreTask(task),
  addType: (input: TypeInput) => state().addType(input),
  updateType: (id: string, input: TypeInput) => state().updateType(id, input),
  deleteType: (id: string) => state().deleteType(id),
  addRecurring: (input: RecurringInput, startDate?: string, today?: string) =>
    state().addRecurring(input, startDate, today),
  updateRecurring: (id: string, input: RecurringInput, today?: string) => state().updateRecurring(id, input, today),
  setRecurringPaused: (id: string, paused: boolean, today?: string) => state().setRecurringPaused(id, paused, today),
  deleteRecurring: (id: string, today?: string) => state().deleteRecurring(id, today),
  restoreRecurring: (removal: RecurringRemoval) => state().restoreRecurring(removal),
  makeTaskRecurring: (taskId: string, weekdays: Weekday[], today?: string) =>
    state().makeTaskRecurring(taskId, weekdays, today),
  syncRecurring: (today?: string) => state().syncRecurring(today),
  materializeInstance: (ruleId: string, date: string, id?: string) => state().materializeInstance(ruleId, date, id),
  replaceAll: (data: DataSnapshot) => state().replaceAll(data),
  resetAll: () => state().resetAll(),
  /** Current data, e.g. for export. */
  snapshot: (): DataSnapshot => ({ tasks: state().tasks, types: state().types, recurring: state().recurring }),
}
