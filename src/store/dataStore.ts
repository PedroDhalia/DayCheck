import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { todayKey } from '@/lib/dates'
import { DEFAULT_TYPES } from '@/lib/defaults'
import { createId } from '@/lib/id'
import {
  buildInstance,
  catchUpStart,
  datesBetween,
  missingInstances,
  normalizeWeekdays,
  occursOn,
  sameWeekdays,
  weekdayOf,
} from '@/lib/recurring'
import type { DataSnapshot, Period, RecurringTask, Task, TaskType, Weekday } from '@/types'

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

/** Editable fields of a recurring task. */
export interface RecurringInput {
  title: string
  period: Period
  time?: string
  typeId?: string
  weekdays: Weekday[]
}

/** What deleting a recurring task changed, so it can be undone. */
export interface RecurringRemoval {
  rule: RecurringTask
  /** Original versions of every instance that was removed or detached. */
  tasks: Task[]
}

interface DataState extends DataSnapshot {
  addTask: (input: TaskInput) => Task
  /** Moving an instance to another day turns it into a one-off task. */
  updateTask: (id: string, input: TaskInput) => void
  setTaskCompleted: (id: string, completed: boolean) => void
  /** Removing an instance skips that day only; the recurrence goes on. */
  deleteTask: (id: string) => Task | undefined
  restoreTask: (task: Task) => void
  addType: (input: TypeInput) => TaskType
  updateType: (id: string, input: TypeInput) => void
  /** Removes the type; its tasks stay, without a type. */
  deleteType: (id: string) => void

  /** Creates a rule starting on `startDate` and fills in its days up to today. */
  addRecurring: (input: RecurringInput, startDate?: string, today?: string) => RecurringTask
  /** Changes apply to instances from today on; past days stay as they were. */
  updateRecurring: (id: string, input: RecurringInput, today?: string) => void
  /** Pausing removes pending instances from today on; resuming starts again today. */
  setRecurringPaused: (id: string, paused: boolean, today?: string) => void
  /** Removes pending instances from today on; the rest stays as history. */
  deleteRecurring: (id: string, today?: string) => RecurringRemoval | undefined
  restoreRecurring: (removal: RecurringRemoval) => void
  /** Turns an existing task into the first instance of a new rule. */
  makeTaskRecurring: (taskId: string, weekdays: Weekday[], today?: string) => RecurringTask | undefined
  /** Creates the instances that are due up to today (idempotent). */
  syncRecurring: (today?: string) => void
  /** Saves the instance of a rule on a day (used when a preview is touched). */
  materializeInstance: (ruleId: string, date: string, id?: string) => Task | undefined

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

function cleanRecurringInput(input: RecurringInput) {
  return {
    title: input.title.trim(),
    period: input.period,
    time: input.time || undefined,
    typeId: input.typeId || undefined,
    weekdays: normalizeWeekdays(input.weekdays),
  }
}

/** The rule's fields that its instances copy. */
function instanceFields(rule: RecurringTask) {
  return { title: rule.title, period: rule.period, time: rule.time, typeId: rule.typeId }
}

/** Moves the start forward (never back) and drops skip dates that no longer matter. */
function restartFrom(rule: RecurringTask, today: string): Pick<RecurringTask, 'startDate' | 'skipDates'> {
  const startDate = rule.startDate < today ? today : rule.startDate
  return { startDate, skipDates: rule.skipDates.filter((d) => d >= startDate) }
}

function withSkip(rules: RecurringTask[], ruleId: string, date: string): RecurringTask[] {
  return rules.map((r) =>
    r.id === ruleId && !r.skipDates.includes(date) ? { ...r, skipDates: [...r.skipDates, date].sort() } : r,
  )
}

/** Upgrades data saved by older versions. v1 → v2: recurring tasks did not exist. */
export function migrateData(persisted: unknown, version: number): DataSnapshot {
  const data = (persisted ?? {}) as DataSnapshot
  return version < 2 ? { ...data, recurring: [] } : data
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
      recurring: [],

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
        set((s) => {
          const current = s.tasks.find((t) => t.id === id)
          if (!current) return s
          const fields = cleanTaskInput(input)
          const moved = Boolean(current.recurringId) && fields.date !== current.date
          return {
            tasks: s.tasks.map((t) =>
              t.id === id ? { ...t, ...fields, ...(moved ? { recurringId: undefined } : null) } : t,
            ),
            // The original day must not get a new instance.
            recurring: moved ? withSkip(s.recurring, current.recurringId!, current.date) : s.recurring,
          }
        }),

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
        if (task) {
          set((s) => ({
            tasks: s.tasks.filter((t) => t.id !== id),
            recurring: task.recurringId ? withSkip(s.recurring, task.recurringId, task.date) : s.recurring,
          }))
        }
        return task
      },

      restoreTask: (task) =>
        set((s) => {
          if (s.tasks.some((t) => t.id === task.id)) return s
          if (!task.recurringId) return { tasks: [...s.tasks, task] }
          const rule = s.recurring.find((r) => r.id === task.recurringId)
          // Its rule was deleted meanwhile: comes back as a one-off task.
          if (!rule) return { tasks: [...s.tasks, { ...task, recurringId: undefined }] }
          return {
            tasks: [...s.tasks, task],
            recurring: s.recurring.map((r) =>
              r.id === rule.id ? { ...r, skipDates: r.skipDates.filter((d) => d !== task.date) } : r,
            ),
          }
        }),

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
          recurring: s.recurring.map((r) => (r.typeId === id ? { ...r, typeId: undefined } : r)),
        })),

      addRecurring: (input, startDate = todayKey(), today = todayKey()) => {
        const rule: RecurringTask = {
          id: createId(),
          ...cleanRecurringInput(input),
          startDate,
          paused: false,
          skipDates: [],
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ recurring: [...s.recurring, rule] }))
        get().syncRecurring(today)
        return rule
      },

      updateRecurring: (id, input, today = todayKey()) => {
        set((s) => {
          const rule = s.recurring.find((r) => r.id === id)
          if (!rule) return s
          const fields = cleanRecurringInput(input)
          const next: RecurringTask = {
            ...rule,
            ...fields,
            // New days only take effect from today: no backfilling the past.
            ...(sameWeekdays(rule.weekdays, fields.weekdays) ? null : restartFrom(rule, today)),
          }
          const tasks = s.tasks.flatMap((t) => {
            if (t.recurringId !== id || t.date < today) return [t]
            // Pending instances on days that are no longer chosen go away.
            if (!t.completed && !next.weekdays.includes(weekdayOf(t.date))) return []
            return [{ ...t, ...instanceFields(next) }]
          })
          return { recurring: s.recurring.map((r) => (r.id === id ? next : r)), tasks }
        })
        get().syncRecurring(today)
      },

      setRecurringPaused: (id, paused, today = todayKey()) => {
        set((s) => {
          const rule = s.recurring.find((r) => r.id === id)
          if (!rule || rule.paused === paused) return s
          const next: RecurringTask = paused ? { ...rule, paused } : { ...rule, paused, ...restartFrom(rule, today) }
          return {
            recurring: s.recurring.map((r) => (r.id === id ? next : r)),
            tasks: paused
              ? s.tasks.filter((t) => !(t.recurringId === id && t.date >= today && !t.completed))
              : s.tasks,
          }
        })
        get().syncRecurring(today)
      },

      deleteRecurring: (id, today = todayKey()) => {
        const { recurring, tasks } = get()
        const rule = recurring.find((r) => r.id === id)
        if (!rule) return undefined
        const touched = tasks.filter((t) => t.recurringId === id)
        set({
          recurring: recurring.filter((r) => r.id !== id),
          tasks: tasks.flatMap((t) => {
            if (t.recurringId !== id) return [t]
            if (t.date >= today && !t.completed) return []
            return [{ ...t, recurringId: undefined }]
          }),
        })
        return { rule, tasks: touched }
      },

      restoreRecurring: ({ rule, tasks: originals }) =>
        set((s) => {
          if (s.recurring.some((r) => r.id === rule.id)) return s
          const byId = new Map(originals.map((t) => [t.id, t]))
          const kept = s.tasks.map((t) => byId.get(t.id) ?? t)
          const present = new Set(kept.map((t) => t.id))
          return {
            recurring: [...s.recurring, rule],
            tasks: [...kept, ...originals.filter((t) => !present.has(t.id))],
          }
        }),

      makeTaskRecurring: (taskId, weekdays, today = todayKey()) => {
        const task = get().tasks.find((t) => t.id === taskId)
        if (!task || task.recurringId) return undefined
        const rule: RecurringTask = {
          id: createId(),
          ...cleanRecurringInput({ ...task, weekdays }),
          startDate: task.date,
          paused: false,
          skipDates: [],
          createdAt: new Date().toISOString(),
        }
        set((s) => ({
          recurring: [...s.recurring, rule],
          // The task becomes that day's instance (when the day is one of the chosen ones).
          tasks: occursOn(rule, task.date)
            ? s.tasks.map((t) => (t.id === taskId ? { ...t, recurringId: rule.id } : t))
            : s.tasks,
        }))
        get().syncRecurring(today)
        return rule
      },

      syncRecurring: (today = todayKey()) => {
        const { recurring, tasks } = get()
        const start = catchUpStart(recurring, today)
        if (!start) return
        const created = missingInstances(
          recurring,
          tasks,
          datesBetween(start, today),
          createId,
          new Date().toISOString(),
        )
        if (created.length > 0) set((s) => ({ tasks: [...s.tasks, ...created] }))
      },

      materializeInstance: (ruleId, date, id = createId()) => {
        const { recurring, tasks } = get()
        const existing = tasks.find((t) => t.recurringId === ruleId && t.date === date)
        if (existing) return existing
        const rule = recurring.find((r) => r.id === ruleId)
        if (!rule) return undefined
        const task = buildInstance(rule, date, id, new Date().toISOString())
        set((s) => ({ tasks: [...s.tasks, task] }))
        return task
      },

      replaceAll: (data) => {
        set({ tasks: data.tasks, types: data.types, recurring: data.recurring })
        get().syncRecurring()
      },

      resetAll: () => set({ tasks: [], types: [...DEFAULT_TYPES], recurring: [] }),
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (s): DataSnapshot => ({ tasks: s.tasks, types: s.types, recurring: s.recurring }),
      migrate: migrateData,
    },
  ),
)
