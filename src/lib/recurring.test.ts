import { describe, expect, it } from 'vitest'
import { makeRecurring, makeTask } from '@/test/factories'
import {
  catchUpStart,
  datesBetween,
  describeRepeat,
  missingInstances,
  normalizeWeekdays,
  occursOn,
  presetOf,
  previewInstances,
  weekdayOf,
} from './recurring'

// 2026-11-09 is a Monday.
const MON = '2026-11-09'
const SAT = '2026-11-14'
const SUN = '2026-11-15'

let n = 0
const nextId = () => `new${++n}`

describe('weekdays', () => {
  it('reads the weekday of a date key', () => {
    expect(weekdayOf(MON)).toBe(1)
    expect(weekdayOf(SAT)).toBe(6)
    expect(weekdayOf(SUN)).toBe(0)
  })

  it('normalizes: unique, sorted, only 0–6', () => {
    expect(normalizeWeekdays([5, 1, 1, 7, -1, 2.5, '3', 0])).toEqual([0, 1, 5])
  })

  it('recognizes presets in any order', () => {
    expect(presetOf([6, 5, 4, 3, 2, 1, 0])).toBe('daily')
    expect(presetOf([5, 4, 3, 2, 1])).toBe('weekdays')
    expect(presetOf([6, 0])).toBe('weekends')
    expect(presetOf([1, 3])).toBe('custom')
  })

  it('describes the repetition in Portuguese', () => {
    expect(describeRepeat([0, 1, 2, 3, 4, 5, 6])).toBe('Todo dia')
    expect(describeRepeat([1, 2, 3, 4, 5])).toBe('Dias úteis')
    expect(describeRepeat([0, 6])).toBe('Fins de semana')
    expect(describeRepeat([1])).toBe('Toda segunda')
    expect(describeRepeat([6])).toBe('Todo sábado')
    expect(describeRepeat([0])).toBe('Todo domingo')
    expect(describeRepeat([5, 1, 3])).toBe('Seg, Qua e Sex')
    expect(describeRepeat([2, 4])).toBe('Ter e Qui')
  })
})

describe('occursOn', () => {
  const weekdays = makeRecurring({ weekdays: [1, 2, 3, 4, 5], startDate: MON })

  it('matches the chosen weekdays from the start date on', () => {
    expect(occursOn(weekdays, MON)).toBe(true)
    expect(occursOn(weekdays, SAT)).toBe(false)
    expect(occursOn(weekdays, '2026-11-06')).toBe(false) // Friday before the start
    expect(occursOn(weekdays, '2026-11-16')).toBe(true)
  })

  it('never occurs while paused or on a skipped day', () => {
    expect(occursOn({ ...weekdays, paused: true }, MON)).toBe(false)
    expect(occursOn({ ...weekdays, skipDates: [MON] }, MON)).toBe(false)
  })
})

describe('datesBetween', () => {
  it('includes both ends and crosses months', () => {
    expect(datesBetween('2026-11-29', '2026-12-02')).toEqual(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'])
    expect(datesBetween(MON, MON)).toEqual([MON])
    expect(datesBetween(SAT, MON)).toEqual([])
  })
})

describe('missingInstances', () => {
  it('creates one instance per rule and matching day, copying the fields', () => {
    const rule = makeRecurring({ title: 'Academia', time: '07:00', typeId: 'type-a', weekdays: [1, 3] })
    const created = missingInstances([rule], [], datesBetween(MON, SUN), nextId, '2026-11-09T00:00:00.000Z')
    expect(created.map((t) => t.date)).toEqual([MON, '2026-11-11'])
    expect(created[0]).toMatchObject({
      title: 'Academia',
      time: '07:00',
      typeId: 'type-a',
      period: 'morning',
      completed: false,
      recurringId: rule.id,
    })
  })

  it('skips days that already have the instance (idempotent)', () => {
    const rule = makeRecurring()
    const existing = makeTask({ date: MON, recurringId: rule.id })
    const created = missingInstances([rule], [existing], [MON, '2026-11-10'], nextId, '')
    expect(created.map((t) => t.date)).toEqual(['2026-11-10'])
  })

  it('a regular task with the same title does not count as the instance', () => {
    const rule = makeRecurring({ title: 'Ler' })
    const created = missingInstances([rule], [makeTask({ title: 'Ler', date: MON })], [MON], nextId, '')
    expect(created).toHaveLength(1)
  })
})

describe('catchUpStart', () => {
  it('is the earliest start of the active rules that already began', () => {
    const rules = [
      makeRecurring({ startDate: '2026-11-05' }),
      makeRecurring({ startDate: '2026-11-01', paused: true }),
      makeRecurring({ startDate: '2026-12-01' }),
    ]
    expect(catchUpStart(rules, MON)).toBe('2026-11-05')
    expect(catchUpStart([rules[1], rules[2]], MON)).toBeNull()
  })
})

describe('previewInstances', () => {
  it('shows the missing instances of a day with stable ids', () => {
    const shown = makeRecurring()
    const done = makeRecurring()
    const previews = previewInstances([shown, done], [makeTask({ date: SAT, recurringId: done.id })], SAT)
    expect(previews).toHaveLength(1)
    expect(previews[0]).toMatchObject({ id: `${shown.id}@${SAT}`, recurringId: shown.id, date: SAT })
    expect(previewInstances([shown, done], [], SAT).map((t) => t.id)).toEqual([`${shown.id}@${SAT}`, `${done.id}@${SAT}`])
  })
})
