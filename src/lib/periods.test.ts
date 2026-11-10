import { describe, expect, it } from 'vitest'
import { isValidTime, periodFromTime } from './periods'

describe('periodFromTime', () => {
  it.each([
    ['05:00', 'morning'],
    ['11:59', 'morning'],
    ['12:00', 'afternoon'],
    ['17:59', 'afternoon'],
    ['18:00', 'evening'],
    ['23:59', 'evening'],
    ['00:00', 'evening'],
    ['04:59', 'evening'],
  ])('%s → %s', (time, period) => {
    expect(periodFromTime(time)).toBe(period)
  })
})

describe('isValidTime', () => {
  it('accepts HH:mm only', () => {
    expect(isValidTime('07:30')).toBe(true)
    expect(isValidTime('23:59')).toBe(true)
    expect(isValidTime('24:00')).toBe(false)
    expect(isValidTime('7:30')).toBe(false)
    expect(isValidTime(730)).toBe(false)
  })
})
