import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_TYPES } from '@/lib/defaults'
import { dataActions } from './index'
import { useDataStore } from './dataStore'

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
