import { describe, expect, it } from 'vitest'
import { makeRecurring, makeTask } from '@/test/factories'
import { buildPushItems, formatLead, hashString, MAX_PUSH_ITEMS, taskMoment } from './notifications'

// Monday 2026-11-09, 08:00 local time.
const NOW = new Date(2026, 10, 9, 8, 0)
const at = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo, d, h, mi).getTime()

describe('taskMoment', () => {
  it('uses the local date and time; late-night times fall on the next day', () => {
    expect(taskMoment('2026-11-09', '07:30').getTime()).toBe(at(2026, 10, 9, 7, 30))
    expect(taskMoment('2026-11-09', '23:00').getTime()).toBe(at(2026, 10, 9, 23, 0))
    expect(taskMoment('2026-11-09', '01:00').getTime()).toBe(at(2026, 10, 10, 1, 0))
    expect(taskMoment('2026-11-30', '04:59').getTime()).toBe(at(2026, 11, 1, 4, 59))
  })
})

describe('formatLead', () => {
  it('shows minutes or hours', () => {
    expect(formatLead(10)).toBe('10 min')
    expect(formatLead(60)).toBe('1 h')
  })
})

describe('buildPushItems', () => {
  it('notifies pending tasks with a time that are still to come', () => {
    const items = buildPushItems(
      [
        makeTask({ id: 'gym', title: 'Academia', date: '2026-11-09', time: '18:00' }),
        makeTask({ id: 'past', date: '2026-11-09', time: '07:00' }), // already happened
        makeTask({ id: 'done', date: '2026-11-09', time: '20:00', completed: true }),
        makeTask({ id: 'night', title: 'Dormir', date: '2026-11-08', time: '01:00' }), // was today at 01:00
        makeTask({ id: 'late', title: 'Ler', date: '2026-11-09', time: '00:30' }), // tonight, 00:30 of the 10th
      ],
      [],
      0,
      NOW,
    )
    expect(items).toEqual([
      { id: 'gym@2026-11-09:0', at: at(2026, 10, 9, 18, 0), title: 'Academia', body: 'Agora · 18:00', url: '/dia/2026-11-09', tag: 'gym@2026-11-09' },
      { id: 'late@2026-11-09:0', at: at(2026, 10, 10, 0, 30), title: 'Ler', body: 'Agora · 00:30', url: '/dia/2026-11-09', tag: 'late@2026-11-09' },
    ])
  })

  it('notifies tasks without a time at the start of their period', () => {
    const items = buildPushItems(
      [
        makeTask({ id: 'm', date: '2026-11-09', period: 'morning' }), // 07:00 already passed
        makeTask({ id: 'a', title: 'Estudar', date: '2026-11-09', period: 'afternoon' }),
        makeTask({ id: 'e', title: 'Ler', date: '2026-11-09', period: 'evening' }),
        makeTask({ id: 'done', date: '2026-11-09', period: 'evening', completed: true }),
        makeTask({ id: 'm2', title: 'Alongar', date: '2026-11-10', period: 'morning' }),
      ],
      [],
      0,
      NOW,
    )
    expect(items).toEqual([
      { id: 'a@2026-11-09:0', at: at(2026, 10, 9, 12, 0), title: 'Estudar', body: 'Para esta tarde', url: '/dia/2026-11-09', tag: 'a@2026-11-09' },
      { id: 'e@2026-11-09:0', at: at(2026, 10, 9, 19, 0), title: 'Ler', body: 'Para esta noite', url: '/dia/2026-11-09', tag: 'e@2026-11-09' },
      { id: 'm2@2026-11-10:0', at: at(2026, 10, 10, 7, 0), title: 'Alongar', body: 'Para esta manhã', url: '/dia/2026-11-10', tag: 'm2@2026-11-10' },
    ])
  })

  it('uses the time, not the period, when the task has both', () => {
    const items = buildPushItems([makeTask({ date: '2026-11-09', period: 'evening', time: '20:15' })], [], 0, NOW)
    expect(items.map((i) => [i.at, i.body])).toEqual([[at(2026, 10, 9, 20, 15), 'Agora · 20:15']])
  })

  it('gives no early warning to tasks without a time', () => {
    const items = buildPushItems([makeTask({ date: '2026-11-09', period: 'evening' })], [], 30, NOW)
    expect(items.map((i) => i.at)).toEqual([at(2026, 10, 9, 19, 0)])
  })

  it('covers recurring tasks without a time on future days', () => {
    const rule = makeRecurring({ id: 'r', period: 'morning', startDate: '2026-11-09' })
    const items = buildPushItems([], [rule], 0, NOW, 3)
    expect(items.map((i) => i.at)).toEqual([at(2026, 10, 10, 7, 0), at(2026, 10, 11, 7, 0)])
  })

  it('adds the early warning when chosen, with the same tag', () => {
    const items = buildPushItems([makeTask({ id: 'gym', date: '2026-11-09', time: '08:05' })], [], 10, NOW)
    // 07:55 already passed: only the on-time one is left.
    expect(items.map((i) => i.body)).toEqual(['Agora · 08:05'])

    const later = buildPushItems([makeTask({ id: 'gym', date: '2026-11-09', time: '09:00' })], [], 15, NOW)
    expect(later.map((i) => [i.body, i.tag])).toEqual([
      ['Em 15 min · 09:00', 'gym@2026-11-09'],
      ['Agora · 09:00', 'gym@2026-11-09'],
    ])
    expect(later[0].at).toBe(at(2026, 10, 9, 8, 45))
  })

  it('includes recurring tasks on future days (not stored yet), within the horizon', () => {
    const rule = makeRecurring({ id: 'r', title: 'Vitamina', time: '09:00', weekdays: [1, 3], startDate: '2026-11-09' })
    const todayInstance = makeTask({ id: 'inst', date: '2026-11-09', time: '09:00', recurringId: 'r', title: 'Vitamina' })
    const items = buildPushItems([todayInstance], [rule], 0, NOW, 10)
    expect(items.map((i) => [i.tag, i.url])).toEqual([
      ['r@2026-11-09', '/dia/2026-11-09'],
      ['r@2026-11-11', '/dia/2026-11-11'],
      ['r@2026-11-16', '/dia/2026-11-16'],
      ['r@2026-11-18', '/dia/2026-11-18'],
    ])
  })

  it('skips recurring days that were removed or already done', () => {
    const rule = makeRecurring({ id: 'r', time: '09:00', skipDates: ['2026-11-10'], startDate: '2026-11-09' })
    const done = makeTask({ date: '2026-11-11', time: '09:00', recurringId: 'r', completed: true })
    const items = buildPushItems([done], [rule], 0, NOW, 4)
    expect(items.map((i) => i.url)).toEqual(['/dia/2026-11-12'])
  })

  it('never sends more than the server accepts, keeping the soonest', () => {
    const rule = makeRecurring({ time: '09:00' })
    const many = Array.from({ length: 40 }, (_, i) => ({ ...rule, id: `r${i}` }))
    const items = buildPushItems([], many, 30, NOW, 21)
    expect(items).toHaveLength(MAX_PUSH_ITEMS)
    expect(items.every((item, i) => i === 0 || items[i - 1].at <= item.at)).toBe(true)
  })
})

describe('hashString', () => {
  it('is stable and changes with the input', () => {
    expect(hashString('abc')).toBe(hashString('abc'))
    expect(hashString('abc')).not.toBe(hashString('abd'))
  })
})
