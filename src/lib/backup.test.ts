import { describe, expect, it } from 'vitest'
import { makeRecurring, makeTask } from '@/test/factories'
import type { TaskType } from '@/types'
import { backupFileName, createBackup, parseBackup } from './backup'

const types: TaskType[] = [{ id: 'type-a', name: 'Trabalho', color: 'terracota' }]

function fileWith(data: unknown, extra: Record<string, unknown> = {}) {
  return JSON.stringify({ app: 'daycheck', version: 1, exportedAt: '2026-11-09T12:00:00Z', data, ...extra })
}

describe('backup', () => {
  it('round-trips an export', () => {
    const tasks = [
      makeTask({ typeId: 'type-a', time: '08:00' }),
      makeTask({ completed: true, completedAt: '2026-11-09T10:00:00.000Z' }),
    ]
    const recurring = [makeRecurring({ typeId: 'type-a', time: '07:00', weekdays: [1, 3], skipDates: ['2026-11-11'] })]
    tasks.push(makeTask({ recurringId: recurring[0].id }))
    const result = parseBackup(JSON.stringify(createBackup({ tasks, types, recurring })))
    expect(result).toEqual({ ok: true, data: { tasks, types, recurring }, skipped: 0 })
  })

  it('accepts v1 files, which have no recurring tasks', () => {
    const task = makeTask()
    const result = parseBackup(fileWith({ tasks: [task], types }))
    expect(result).toEqual({ ok: true, data: { tasks: [task], types, recurring: [] }, skipped: 0 })
  })

  it('validates recurring tasks and drops broken references to them', () => {
    const valid = makeRecurring({ typeId: 'missing' })
    const result = parseBackup(
      fileWith({
        types,
        recurring: [
          valid,
          { ...makeRecurring(), weekdays: [] },
          { ...makeRecurring(), weekdays: [9] },
          { ...makeRecurring(), startDate: 'ontem' },
          { ...makeRecurring(), period: 'night' },
        ],
        tasks: [makeTask({ recurringId: valid.id }), makeTask({ recurringId: 'gone' })],
      }),
    )
    if (!result.ok) throw new Error(result.error)
    expect(result.skipped).toBe(4)
    expect(result.data.recurring).toEqual([{ ...valid, typeId: undefined }])
    expect(result.data.tasks.map((t) => t.recurringId)).toEqual([valid.id, undefined])
  })

  it('names the file with the date', () => {
    expect(backupFileName(new Date(2026, 10, 9))).toBe('daycheck-backup-2026-11-09.json')
  })

  it('rejects invalid JSON, other files and newer versions', () => {
    expect(parseBackup('not json')).toMatchObject({ ok: false })
    expect(parseBackup(JSON.stringify({ hello: 'world' }))).toMatchObject({ ok: false })
    expect(parseBackup(fileWith({ tasks: [], types: [] }, { version: 99 }))).toMatchObject({ ok: false })
    expect(parseBackup(fileWith({ tasks: 'x', types: [] }))).toMatchObject({ ok: false })
  })

  it('skips invalid and duplicate entries', () => {
    const valid = makeTask()
    const result = parseBackup(
      fileWith({
        types: [...types, { id: 'type-a', name: 'Dup', color: 'azul' }, { id: '', name: 'x', color: 'y' }],
        tasks: [
          valid,
          valid, // duplicate id
          { ...makeTask(), date: '2026-02-30' },
          { ...makeTask(), period: 'night' },
          { ...makeTask(), title: '   ' },
          null,
        ],
      }),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.types).toHaveLength(1)
    expect(result.data.tasks).toEqual([valid])
    expect(result.skipped).toBe(7)
  })

  it('drops unknown type references and invalid optional fields', () => {
    const result = parseBackup(
      fileWith({
        types,
        tasks: [{ ...makeTask(), typeId: 'missing', time: '25:00', completed: 'yes' }],
      }),
    )
    if (!result.ok) throw new Error(result.error)
    const [task] = result.data.tasks
    expect(task.typeId).toBeUndefined()
    expect(task.time).toBeUndefined()
    expect(task.completed).toBe(false)
  })
})
