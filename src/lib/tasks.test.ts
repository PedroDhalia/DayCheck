import { describe, expect, it } from 'vitest'
import { makeTask } from '@/test/factories'
import { compareTasks, groupByPeriod, progressOf, toPercent } from './tasks'

describe('compareTasks', () => {
  it('puts timed tasks first (ascending), then untimed by creation', () => {
    const untimedA = makeTask({ title: 'sem horário A' })
    const late = makeTask({ title: '10:00', time: '10:00' })
    const untimedB = makeTask({ title: 'sem horário B' })
    const early = makeTask({ title: '07:30', time: '07:30' })

    const sorted = [untimedA, late, untimedB, early].sort(compareTasks).map((t) => t.title)
    expect(sorted).toEqual(['07:30', '10:00', 'sem horário A', 'sem horário B'])
  })

  it('sorts after-midnight times at the end of the night', () => {
    const t22 = makeTask({ time: '22:00', period: 'evening' })
    const t01 = makeTask({ time: '01:00', period: 'evening' })
    const t18 = makeTask({ time: '18:30', period: 'evening' })
    expect([t01, t22, t18].sort(compareTasks).map((t) => t.time)).toEqual(['18:30', '22:00', '01:00'])
  })

  it('breaks time ties by creation order', () => {
    const first = makeTask({ title: 'first', time: '09:00' })
    const second = makeTask({ title: 'second', time: '09:00' })
    expect([second, first].sort(compareTasks).map((t) => t.title)).toEqual(['first', 'second'])
  })
})

describe('groupByPeriod', () => {
  it('splits tasks into sorted periods', () => {
    const groups = groupByPeriod([
      makeTask({ period: 'evening', time: '20:00' }),
      makeTask({ period: 'morning' }),
      makeTask({ period: 'morning', time: '06:00' }),
    ])
    expect(groups.morning.map((t) => t.time)).toEqual(['06:00', undefined])
    expect(groups.afternoon).toEqual([])
    expect(groups.evening).toHaveLength(1)
  })
})

describe('progressOf', () => {
  it('computes done / total', () => {
    const p = progressOf([makeTask({ completed: true }), makeTask(), makeTask({ completed: true }), makeTask()])
    expect(p).toEqual({ total: 4, done: 2, ratio: 0.5 })
  })

  it('has no ratio for a day without tasks (not 0%)', () => {
    expect(progressOf([]).ratio).toBeNull()
  })

  it('rounds percentages', () => {
    expect(toPercent(5 / 8)).toBe(63)
    expect(toPercent(2 / 3)).toBe(67)
  })
})
