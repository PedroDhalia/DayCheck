import type { DataSnapshot, Period, RecurringTask, Task, TaskType } from '@/types'
import { isValidDateKey, toDateKey } from './dates'
import { isValidTime, PERIODS } from './periods'
import { normalizeWeekdays } from './recurring'

export const BACKUP_APP = 'daycheck'
/** v2 added `data.recurring` (v1 files are still accepted). */
export const BACKUP_VERSION = 2

export interface BackupFile {
  app: typeof BACKUP_APP
  version: number
  exportedAt: string
  data: DataSnapshot
}

export function createBackup(data: DataSnapshot, now: Date = new Date()): BackupFile {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    data: { tasks: data.tasks, types: data.types, recurring: data.recurring },
  }
}

export function backupFileName(now: Date = new Date()): string {
  return `daycheck-backup-${toDateKey(now)}.json`
}

export type ParseBackupResult =
  | { ok: true; data: DataSnapshot; /** invalid or duplicate entries ignored */ skipped: number }
  | { ok: false; error: string }

/** Validates a backup file's text. Invalid entries are skipped, not fatal. */
export function parseBackup(text: string): ParseBackupResult {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, error: 'O arquivo não é um JSON válido.' }
  }

  if (!isObject(json) || json.app !== BACKUP_APP || !isObject(json.data)) {
    return { ok: false, error: 'Este arquivo não é um backup do DayCheck.' }
  }
  if (typeof json.version !== 'number' || json.version > BACKUP_VERSION) {
    return { ok: false, error: 'Este backup é de uma versão mais nova do DayCheck.' }
  }
  const { tasks: rawTasks, types: rawTypes, recurring: rawRecurring = [] } = json.data
  if (!Array.isArray(rawTasks) || !Array.isArray(rawTypes) || !Array.isArray(rawRecurring)) {
    return { ok: false, error: 'O backup está incompleto.' }
  }

  let skipped = 0

  const types: TaskType[] = []
  const typeIds = new Set<string>()
  for (const raw of rawTypes) {
    const type = parseType(raw)
    if (!type || typeIds.has(type.id)) {
      skipped++
      continue
    }
    typeIds.add(type.id)
    types.push(type)
  }

  const recurring: RecurringTask[] = []
  const recurringIds = new Set<string>()
  for (const raw of rawRecurring) {
    const rule = parseRecurring(raw, typeIds)
    if (!rule || recurringIds.has(rule.id)) {
      skipped++
      continue
    }
    recurringIds.add(rule.id)
    recurring.push(rule)
  }

  const tasks: Task[] = []
  const taskIds = new Set<string>()
  for (const raw of rawTasks) {
    const task = parseTask(raw, typeIds, recurringIds)
    if (!task || taskIds.has(task.id)) {
      skipped++
      continue
    }
    taskIds.add(task.id)
    tasks.push(task)
  }

  return { ok: true, data: { tasks, types, recurring }, skipped }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

function parseType(raw: unknown): TaskType | null {
  if (!isObject(raw) || !isNonEmptyString(raw.id) || !isNonEmptyString(raw.name) || !isNonEmptyString(raw.color)) {
    return null
  }
  return { id: raw.id, name: raw.name.trim().slice(0, 30), color: raw.color.trim().slice(0, 40) }
}

function parseTask(raw: unknown, typeIds: Set<string>, recurringIds: Set<string>): Task | null {
  if (!isObject(raw) || !isNonEmptyString(raw.id) || !isNonEmptyString(raw.title)) return null
  if (typeof raw.date !== 'string' || !isValidDateKey(raw.date)) return null
  if (!PERIODS.includes(raw.period as Period)) return null

  const task: Task = {
    id: raw.id,
    title: raw.title.trim().slice(0, 200),
    date: raw.date,
    period: raw.period as Period,
    completed: raw.completed === true,
    createdAt: isIsoDate(raw.createdAt) ? raw.createdAt : new Date(0).toISOString(),
  }
  if (isValidTime(raw.time)) task.time = raw.time
  // A task pointing to a type that is not in the file simply has no type.
  if (typeof raw.typeId === 'string' && typeIds.has(raw.typeId)) task.typeId = raw.typeId
  if (task.completed && isIsoDate(raw.completedAt)) task.completedAt = raw.completedAt
  // Same for a recurring task that is not in the file: it stays as a one-off task.
  if (typeof raw.recurringId === 'string' && recurringIds.has(raw.recurringId)) task.recurringId = raw.recurringId
  return task
}

function parseRecurring(raw: unknown, typeIds: Set<string>): RecurringTask | null {
  if (!isObject(raw) || !isNonEmptyString(raw.id) || !isNonEmptyString(raw.title)) return null
  if (!PERIODS.includes(raw.period as Period)) return null
  if (typeof raw.startDate !== 'string' || !isValidDateKey(raw.startDate)) return null
  const weekdays = Array.isArray(raw.weekdays) ? normalizeWeekdays(raw.weekdays) : []
  if (weekdays.length === 0) return null

  const skipDates = Array.isArray(raw.skipDates)
    ? [...new Set(raw.skipDates.filter((d): d is string => typeof d === 'string' && isValidDateKey(d)))].sort()
    : []
  const rule: RecurringTask = {
    id: raw.id,
    title: raw.title.trim().slice(0, 200),
    period: raw.period as Period,
    weekdays,
    startDate: raw.startDate,
    paused: raw.paused === true,
    skipDates,
    createdAt: isIsoDate(raw.createdAt) ? raw.createdAt : new Date(0).toISOString(),
  }
  if (isValidTime(raw.time)) rule.time = raw.time
  if (typeof raw.typeId === 'string' && typeIds.has(raw.typeId)) rule.typeId = raw.typeId
  return rule
}
