import { describe, expect, it } from 'vitest'
import { makeTask } from '@/test/factories'
import { computeDashboard, computeStreaks, rangeDays } from './stats'

const TODAY = '2026-11-09'

describe('rangeDays', () => {
  it('7 and 30 days end today', () => {
    const week = rangeDays('7d', TODAY)
    expect(week).toHaveLength(7)
    expect(week[0]).toBe('2026-11-03')
    expect(week.at(-1)).toBe(TODAY)
    expect(rangeDays('30d', TODAY)[0]).toBe('2026-10-11')
  })

  it('current month goes from day 1 to today', () => {
    const month = rangeDays('month', TODAY)
    expect(month[0]).toBe('2026-11-01')
    expect(month).toHaveLength(9)
  })
})

describe('computeDashboard', () => {
  const days = rangeDays('7d', TODAY)

  it('averages daily percentages, ignoring days without tasks', () => {
    const stats = computeDashboard(
      [
        // Day A: 1/1 = 100%
        makeTask({ date: '2026-11-08', completed: true }),
        // Day B: 1/4 = 25%
        makeTask({ date: '2026-11-09', completed: true }),
        makeTask({ date: '2026-11-09' }),
        makeTask({ date: '2026-11-09' }),
        makeTask({ date: '2026-11-09' }),
        // Outside the range
        makeTask({ date: '2026-10-01', completed: true }),
      ],
      days,
      [],
    )
    expect(stats.averageRatio).toBeCloseTo(0.625) // (100% + 25%) / 2, not 2/5
    expect(stats.daysWithTasks).toBe(2)
    expect(stats.total).toBe(5)
    expect(stats.done).toBe(2)
    expect(stats.days).toHaveLength(7)
    expect(stats.days[0]).toEqual({ date: '2026-11-03', total: 0, done: 0, ratio: null })
  })

  it('has no average when the range is empty', () => {
    expect(computeDashboard([], days, []).averageRatio).toBeNull()
  })

  it('groups by type in the user order, untyped last', () => {
    const stats = computeDashboard(
      [
        makeTask({ typeId: 'b', completed: true }),
        makeTask({ typeId: 'a' }),
        makeTask({ typeId: 'a', completed: true }),
        makeTask({}),
        makeTask({ typeId: 'deleted' }),
      ],
      days,
      ['a', 'b', 'c'],
    )
    expect(stats.byType.map((t) => [t.typeId, t.done, t.total])).toEqual([
      ['a', 1, 2],
      ['b', 1, 1],
      [null, 0, 2],
    ])
  })

  it('groups by period and finds the best one', () => {
    const stats = computeDashboard(
      [
        makeTask({ period: 'morning', completed: true }),
        makeTask({ period: 'morning', completed: true }),
        makeTask({ period: 'evening', completed: true }),
        makeTask({ period: 'evening' }),
      ],
      days,
      [],
    )
    expect(stats.byPeriod.morning.ratio).toBe(1)
    expect(stats.byPeriod.afternoon.ratio).toBeNull()
    expect(stats.byPeriod.evening.ratio).toBe(0.5)
    expect(stats.bestPeriod).toBe('morning')
  })

  it('does not pick a best period with only one period in use', () => {
    expect(computeDashboard([makeTask({ period: 'evening' })], days, []).bestPeriod).toBeNull()
  })
})

describe('computeStreaks', () => {
  const full = (date: string) => makeTask({ date, completed: true })
  const partial = (date: string) => [makeTask({ date, completed: true }), makeTask({ date })]

  it('counts consecutive 100% days, skipping days without tasks', () => {
    const tasks = [full('2026-11-05'), full('2026-11-06'), /* 07: no tasks */ full('2026-11-08'), full(TODAY)]
    expect(computeStreaks(tasks, TODAY)).toEqual({ current: 4, best: 4 })
  })

  it('an incomplete day breaks the streak, but not today', () => {
    const tasks = [full('2026-11-01'), full('2026-11-02'), full('2026-11-03'), ...partial('2026-11-04'), full('2026-11-08'), ...partial(TODAY)]
    expect(computeStreaks(tasks, TODAY)).toEqual({ current: 1, best: 3 })
  })

  it('ignores future days', () => {
    expect(computeStreaks([full('2026-11-10'), full('2026-11-11')], TODAY)).toEqual({ current: 0, best: 0 })
  })
})
