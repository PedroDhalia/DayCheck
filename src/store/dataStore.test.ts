import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_TYPES } from '@/lib/defaults'
import { makeTask } from '@/test/factories'
import { dataActions } from './index'
import { migrateData, useDataStore } from './dataStore'

beforeEach(() => {
  dataActions.resetAll()
})

describe('data store', () => {
  it('starts with the default types', () => {
    expect(useDataStore.getState().types.map((t) => t.name)).toEqual(DEFAULT_TYPES.map((t) => t.name))
  })

  it('adds, completes and un-completes a task', () => {
    const task = dataActions.addTask({ title: '  Academia ', date: '2026-11-09', period: 'morning', time: '07:00' })
    expect(task.title).toBe('Academia')

    dataActions.setTaskCompleted(task.id, true)
    let stored = useDataStore.getState().tasks[0]
    expect(stored.completed).toBe(true)
    expect(stored.completedAt).toBeTypeOf('string')

    dataActions.setTaskCompleted(task.id, false)
    stored = useDataStore.getState().tasks[0]
    expect(stored.completed).toBe(false)
    expect(stored.completedAt).toBeUndefined()
  })

  it('clears an optional field on update', () => {
    const task = dataActions.addTask({ title: 'Ler', date: '2026-11-09', period: 'evening', time: '21:00' })
    dataActions.updateTask(task.id, { title: 'Ler', date: '2026-11-09', period: 'evening', time: '' })
    expect(useDataStore.getState().tasks[0].time).toBeUndefined()
  })

  it('deletes and restores a task (undo)', () => {
    const task = dataActions.addTask({ title: 'X', date: '2026-11-09', period: 'morning' })
    const removed = dataActions.deleteTask(task.id)
    expect(useDataStore.getState().tasks).toHaveLength(0)
    dataActions.restoreTask(removed!)
    dataActions.restoreTask(removed!) // idempotent
    expect(useDataStore.getState().tasks).toHaveLength(1)
  })

  it('keeps tasks when their type is deleted', () => {
    const type = dataActions.addType({ name: 'Academia', color: 'oliva' })
    dataActions.addTask({ title: 'Treino', date: '2026-11-09', period: 'morning', typeId: type.id })
    dataActions.deleteType(type.id)

    const { tasks, types } = useDataStore.getState()
    expect(types.some((t) => t.id === type.id)).toBe(false)
    expect(tasks).toHaveLength(1)
    expect(tasks[0].typeId).toBeUndefined()
  })
})

// 2026-11-09 is a Monday.
const MON = '2026-11-09'
const TUE = '2026-11-10'
const WED = '2026-11-11'
const THU = '2026-11-12'
const SAT = '2026-11-14'

const academia = { title: ' Academia ', period: 'morning' as const, time: '07:00', weekdays: [1, 2, 3, 4, 5] as const }

const tasksOf = (ruleId: string) =>
  useDataStore
    .getState()
    .tasks.filter((t) => t.recurringId === ruleId)
    .sort((a, b) => a.date.localeCompare(b.date))
const ruleOf = (id: string) => useDataStore.getState().recurring.find((r) => r.id === id)

describe('recurring tasks', () => {
  it('creates the instances from the start date up to today', () => {
    const rule = dataActions.addRecurring({ ...academia, weekdays: [...academia.weekdays] }, MON, WED)
    expect(rule.title).toBe('Academia')
    expect(tasksOf(rule.id).map((t) => t.date)).toEqual([MON, TUE, WED])
    expect(tasksOf(rule.id)[0]).toMatchObject({ title: 'Academia', time: '07:00', completed: false })

    // Idempotent; a new day brings its instance; weekends are skipped.
    dataActions.syncRecurring(WED)
    dataActions.syncRecurring(SAT)
    expect(tasksOf(rule.id).map((t) => t.date)).toEqual([MON, TUE, WED, THU, '2026-11-13'])
  })

  it('does not create anything before the start date', () => {
    const rule = dataActions.addRecurring({ ...academia, weekdays: [1] }, '2026-11-16', MON)
    expect(tasksOf(rule.id)).toHaveLength(0)
  })

  it('removing an instance skips only that day, and undo brings it back', () => {
    const rule = dataActions.addRecurring({ ...academia, weekdays: [0, 1, 2, 3, 4, 5, 6] }, MON, TUE)
    const [monday] = tasksOf(rule.id)
    const removed = dataActions.deleteTask(monday.id)!

    dataActions.syncRecurring(WED)
    expect(tasksOf(rule.id).map((t) => t.date)).toEqual([TUE, WED])
    expect(ruleOf(rule.id)!.skipDates).toEqual([MON])

    dataActions.restoreTask(removed)
    expect(ruleOf(rule.id)!.skipDates).toEqual([])
    expect(tasksOf(rule.id).map((t) => t.date)).toEqual([MON, TUE, WED])
  })

  it('moving an instance to another day makes it a one-off task', () => {
    const rule = dataActions.addRecurring({ ...academia, weekdays: [1, 2] }, MON, MON)
    const [monday] = tasksOf(rule.id)
    dataActions.updateTask(monday.id, { title: 'Academia', date: WED, period: 'morning' })

    const moved = useDataStore.getState().tasks.find((t) => t.id === monday.id)!
    expect(moved.recurringId).toBeUndefined()
    expect(ruleOf(rule.id)!.skipDates).toEqual([MON])
    dataActions.syncRecurring(MON)
    expect(tasksOf(rule.id)).toHaveLength(0)
  })

  it('edits apply from today on, keeping the past as it was', () => {
    const rule = dataActions.addRecurring({ ...academia, weekdays: [0, 1, 2, 3, 4, 5, 6] }, MON, TUE)
    dataActions.materializeInstance(rule.id, WED) // e.g. a future day the user touched

    dataActions.updateRecurring(rule.id, { title: 'Treino', period: 'evening', weekdays: [0, 1, 2, 3, 4, 5, 6] }, TUE)
    expect(tasksOf(rule.id).map((t) => [t.date, t.title, t.period, t.time])).toEqual([
      [MON, 'Academia', 'morning', '07:00'],
      [TUE, 'Treino', 'evening', undefined],
      [WED, 'Treino', 'evening', undefined],
    ])
  })

  it('changing the days removes pending instances that no longer fit, without backfilling', () => {
    const rule = dataActions.addRecurring({ ...academia, weekdays: [1, 3] }, MON, TUE)
    const wed = dataActions.materializeInstance(rule.id, WED)!
    expect(tasksOf(rule.id).map((t) => t.date)).toEqual([MON, WED])

    // Tuesday is added, Wednesday removed: no instance appears for the past Monday-only week.
    dataActions.updateRecurring(rule.id, { ...academia, weekdays: [1, 2] }, TUE)
    expect(tasksOf(rule.id).map((t) => t.date)).toEqual([MON, TUE])
    expect(useDataStore.getState().tasks.some((t) => t.id === wed.id)).toBe(false)
    expect(ruleOf(rule.id)!.startDate).toBe(TUE)
  })

  it('keeps completed instances when their day is removed', () => {
    const rule = dataActions.addRecurring({ ...academia, weekdays: [1] }, MON, MON)
    dataActions.setTaskCompleted(tasksOf(rule.id)[0].id, true)
    dataActions.updateRecurring(rule.id, { ...academia, weekdays: [2] }, MON)
    expect(tasksOf(rule.id)).toHaveLength(1)
  })

  it('pausing removes pending instances from today on; resuming starts again today', () => {
    const rule = dataActions.addRecurring({ ...academia, weekdays: [0, 1, 2, 3, 4, 5, 6] }, MON, TUE)
    dataActions.setRecurringPaused(rule.id, true, TUE)
    expect(tasksOf(rule.id).map((t) => t.date)).toEqual([MON])

    dataActions.syncRecurring(THU)
    expect(tasksOf(rule.id).map((t) => t.date)).toEqual([MON])

    dataActions.setRecurringPaused(rule.id, false, THU)
    expect(ruleOf(rule.id)!.startDate).toBe(THU)
    expect(tasksOf(rule.id).map((t) => t.date)).toEqual([MON, THU])
  })

  it('deleting keeps the history as one-off tasks, and undo restores everything', () => {
    const rule = dataActions.addRecurring({ ...academia, weekdays: [0, 1, 2, 3, 4, 5, 6] }, MON, WED)
    const [, tue, wed] = tasksOf(rule.id)
    dataActions.setTaskCompleted(wed.id, true)
    const before = useDataStore.getState().tasks

    const removal = dataActions.deleteRecurring(rule.id, TUE)!
    const { tasks, recurring } = useDataStore.getState()
    expect(recurring).toHaveLength(0)
    // Monday (past) and Wednesday (done) stay, detached; Tuesday (today, pending) goes.
    expect(tasks.map((t) => t.date).sort()).toEqual([MON, WED])
    expect(tasks.every((t) => t.recurringId === undefined)).toBe(true)
    expect(tasks.some((t) => t.id === tue.id)).toBe(false)

    dataActions.restoreRecurring(removal)
    expect(useDataStore.getState().recurring).toEqual([removal.rule])
    expect([...useDataStore.getState().tasks].sort((a, b) => a.id.localeCompare(b.id))).toEqual(
      [...before].sort((a, b) => a.id.localeCompare(b.id)),
    )
  })

  it('turns an existing task into a recurring one', () => {
    const task = dataActions.addTask({ title: 'Ler', date: MON, period: 'evening', time: '22:00' })
    const rule = dataActions.makeTaskRecurring(task.id, [1, 2], TUE)!
    expect(rule).toMatchObject({ title: 'Ler', period: 'evening', time: '22:00', startDate: MON })
    expect(tasksOf(rule.id).map((t) => [t.date, t.id === task.id])).toEqual([
      [MON, true],
      [TUE, false],
    ])
  })

  it('materializes a previewed day only once', () => {
    const rule = dataActions.addRecurring({ ...academia, weekdays: [6] }, MON, MON)
    const first = dataActions.materializeInstance(rule.id, SAT, 'preview-id')
    const second = dataActions.materializeInstance(rule.id, SAT)
    expect(first?.id).toBe('preview-id')
    expect(second).toBe(first)
    expect(tasksOf(rule.id)).toHaveLength(1)
  })

  it('migrates data saved before recurring tasks existed (v1)', () => {
    const v1 = { tasks: [makeTask({ id: 'old' })], types: [] }
    expect(migrateData(v1, 1)).toEqual({ ...v1, recurring: [] })

    const v2 = { ...v1, recurring: [] }
    expect(migrateData(v2, 2)).toBe(v2)
  })

  it('removes a deleted type from recurring tasks too', () => {
    const type = dataActions.addType({ name: 'Academia', color: 'oliva' })
    const rule = dataActions.addRecurring({ ...academia, weekdays: [1], typeId: type.id }, MON, MON)
    dataActions.deleteType(type.id)
    expect(ruleOf(rule.id)!.typeId).toBeUndefined()
  })
})
