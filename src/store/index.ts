/**
 * Public data API. Components read through these hooks and write through
 * `dataActions` — never touching storage directly.
 */
import { useShallow } from 'zustand/react/shallow'
import type { Task, TaskType } from '@/types'
import { useDataStore, type DataSnapshot, type TaskInput, type TypeInput } from './dataStore'

export type { DataSnapshot, TaskInput, TypeInput }

export function useTasksForDate(date: string): Task[] {
  return useDataStore(useShallow((s) => s.tasks.filter((t) => t.date === date)))
}

export function useAllTasks(): Task[] {
  return useDataStore((s) => s.tasks)
}

export function useTaskTypes(): TaskType[] {
  return useDataStore((s) => s.types)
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
  replaceAll: (data: DataSnapshot) => state().replaceAll(data),
  resetAll: () => state().resetAll(),
  /** Current data, e.g. for export. */
  snapshot: (): DataSnapshot => ({ tasks: state().tasks, types: state().types }),
}
