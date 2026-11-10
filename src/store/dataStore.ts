import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { DEFAULT_TYPES } from '@/lib/defaults'
import { createId } from '@/lib/id'
import type { Period, Task, TaskType } from '@/types'

/** Editable fields of a task. */
export interface TaskInput {
  title: string
  date: string
  period: Period
  time?: string
  typeId?: string
}

export interface TypeInput {
  name: string
  color: string
}

/** Everything that is persisted (also the backup format's payload). */
export interface DataSnapshot {
  tasks: Task[]
  types: TaskType[]
}

interface DataState extends DataSnapshot {
  addTask: (input: TaskInput) => Task
  updateTask: (id: string, input: TaskInput) => void
  setTaskCompleted: (id: string, completed: boolean) => void
  deleteTask: (id: string) => Task | undefined
  restoreTask: (task: Task) => void
  addType: (input: TypeInput) => TaskType
  updateType: (id: string, input: TypeInput) => void
  /** Removes the type; its tasks stay, without a type. */
  deleteType: (id: string) => void
  replaceAll: (data: DataSnapshot) => void
  resetAll: () => void
}

export const STORAGE_KEY = 'daycheck:data'

function cleanTaskInput(input: TaskInput) {
  return {
    title: input.title.trim(),
    date: input.date,
    period: input.period,
    time: input.time || undefined,
    typeId: input.typeId || undefined,
  }
}

/**
 * Internal store. UI code should use the hooks/actions from '@/store'
 * so persistence can later be swapped for a backend.
 */
export const useDataStore = create<DataState>()(
  persist(
    (set, get) => ({
      tasks: [],
      types: [...DEFAULT_TYPES],

      addTask: (input) => {
        const task: Task = {
          id: createId(),
          ...cleanTaskInput(input),
          completed: false,
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ tasks: [...s.tasks, task] }))
        return task
      },

      updateTask: (id, input) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...cleanTaskInput(input) } : t)),
        })),

      setTaskCompleted: (id, completed) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id
              ? { ...t, completed, completedAt: completed ? new Date().toISOString() : undefined }
              : t,
          ),
        })),

      deleteTask: (id) => {
        const task = get().tasks.find((t) => t.id === id)
        if (task) set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }))
        return task
      },

      restoreTask: (task) =>
        set((s) => (s.tasks.some((t) => t.id === task.id) ? s : { tasks: [...s.tasks, task] })),

      addType: (input) => {
        const type: TaskType = { id: createId(), name: input.name.trim(), color: input.color }
        set((s) => ({ types: [...s.types, type] }))
        return type
      },

      updateType: (id, input) =>
        set((s) => ({
          types: s.types.map((t) => (t.id === id ? { ...t, name: input.name.trim(), color: input.color } : t)),
        })),

      deleteType: (id) =>
        set((s) => ({
          types: s.types.filter((t) => t.id !== id),
          tasks: s.tasks.map((t) => (t.typeId === id ? { ...t, typeId: undefined } : t)),
        })),

      replaceAll: (data) => set({ tasks: data.tasks, types: data.types }),

      resetAll: () => set({ tasks: [], types: [...DEFAULT_TYPES] }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s): DataSnapshot => ({ tasks: s.tasks, types: s.types }),
    },
  ),
)
