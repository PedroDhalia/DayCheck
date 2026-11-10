import { describe, expect, it } from 'vitest'
import {
  formatLongDate,
  isValidDateKey,
  parseDateKey,
  relativeDayLabel,
  shiftDateKey,
  toDateKey,
} from './dates'

const now = new Date(2026, 10, 9, 15, 30) // Mon, 9 Nov 2026

describe('date keys', () => {
  it('round-trips local dates', () => {
    expect(toDateKey(parseDateKey('2026-11-09'))).toBe('2026-11-09')
    expect(parseDateKey('2026-11-09').getDate()).toBe(9)
  })

  it('validates keys', () => {
    expect(isValidDateKey('2026-11-09')).toBe(true)
    expect(isValidDateKey('2026-02-30')).toBe(false)
    expect(isValidDateKey('2026-1-9')).toBe(false)
    expect(isValidDateKey('abc')).toBe(false)
    expect(isValidDateKey(undefined)).toBe(false)
  })

  it('shifts across month and year boundaries', () => {
    expect(shiftDateKey('2026-11-30', 1)).toBe('2026-12-01')
    expect(shiftDateKey('2026-01-01', -1)).toBe('2025-12-31')
  })
})

describe('formatLongDate', () => {
  it('formats as "Segunda, 9 de novembro"', () => {
    expect(formatLongDate('2026-11-09', now)).toBe('Segunda, 9 de novembro')
    expect(formatLongDate('2026-11-15', now)).toBe('Domingo, 15 de novembro')
  })

  it('adds the year when different from the current one', () => {
    expect(formatLongDate('2027-01-01', now)).toBe('Sexta, 1 de janeiro de 2027')
  })
})

describe('relativeDayLabel', () => {
  it('describes days relative to today', () => {
    expect(relativeDayLabel('2026-11-09', now)).toBe('Hoje')
    expect(relativeDayLabel('2026-11-10', now)).toBe('Amanhã')
    expect(relativeDayLabel('2026-11-08', now)).toBe('Ontem')
    expect(relativeDayLabel('2026-11-12', now)).toBe('Em 3 dias')
    expect(relativeDayLabel('2026-11-04', now)).toBe('Há 5 dias')
  })
})
