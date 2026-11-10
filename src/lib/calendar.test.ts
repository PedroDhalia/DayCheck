import { describe, expect, it } from 'vitest'
import { makeTask } from '@/test/factories'
import { formatMonthTitle, heatLevel, monthGrid, parseMonthKey, shiftMonthKey } from './calendar'
import { dailyProgressMap } from './stats'

describe('monthGrid (weeks start on Sunday)', () => {
  it('Nov 2026 starts on a Sunday: no leading blanks, 5 weeks', () => {
    const grid = monthGrid('2026-11')
    expect(grid[0]).toEqual({ key: '2026-11-01', day: 1 })
    expect(grid).toHaveLength(35)
    expect(grid.filter(Boolean)).toHaveLength(30)
  })

  it('Aug 2026 starts on a Saturday: 6 leading blanks, 6 weeks', () => {
    const grid = monthGrid('2026-08')
    expect(grid.slice(0, 6)).toEqual([null, null, null, null, null, null])
    expect(grid[6]).toEqual({ key: '2026-08-01', day: 1 })
    expect(grid).toHaveLength(42)
  })

  it('Feb 2026 fits exactly in 4 weeks', () => {
    expect(monthGrid('2026-02')).toHaveLength(28)
  })
})

describe('month keys', () => {
  it('parses, shifts and formats', () => {
    expect(parseMonthKey('2026-13')).toBeNull()
    expect(parseMonthKey('abc')).toBeNull()
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01')
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12')
    expect(formatMonthTitle('2026-11')).toBe('Novembro 2026')
  })
})

describe('heatLevel', () => {
  it.each([
    [null, null],
    [0, 0],
    [0.1, 1],
    [0.25, 2],
    [0.5, 3],
    [0.74, 3],
    [0.75, 4],
    [0.99, 4],
    [1, 5],
  ])('%s → %s', (ratio, level) => {
    expect(heatLevel(ratio)).toBe(level)
  })
})

describe('dailyProgressMap', () => {
  it('computes progress per day and skips days without tasks', () => {
    const map = dailyProgressMap([
      makeTask({ date: '2026-11-09', completed: true }),
      makeTask({ date: '2026-11-09' }),
      makeTask({ date: '2026-11-10', completed: true }),
    ])
    expect(map.get('2026-11-09')).toEqual({ total: 2, done: 1, ratio: 0.5 })
    expect(map.get('2026-11-10')?.ratio).toBe(1)
    expect(map.has('2026-11-11')).toBe(false)
  })
})
