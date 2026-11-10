import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { cn } from '@/lib/cn'
import { formatShortDate, parseDateKey } from '@/lib/dates'
import type { DayStat } from '@/lib/stats'
import { toPercent } from '@/lib/tasks'

const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

interface DailyBarChartProps {
  days: DayStat[]
  today: string
}

function describe(day: DayStat): { value: string; detail: string } {
  const date = `${WEEKDAYS_SHORT[parseDateKey(day.date).getDay()]}, ${formatShortDate(day.date)}`
  if (day.ratio === null) return { value: '—', detail: `${date} · sem tasks` }
  return { value: `${toPercent(day.ratio)}%`, detail: `${date} · ${day.done} de ${day.total}` }
}

/**
 * Completion % per day. One series → one color. Bars ≤ 24px with a 4px
 * rounded top and a 2px gap; hairline grid at 0/50/100%. Hover, touch or
 * arrow keys show a tooltip; a screen-reader table carries every value.
 */
export function DailyBarChart({ days, today }: DailyBarChartProps) {
  const [active, setActive] = useState<number | null>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const count = days.length
  // ≤ 7 days: weekday names · ≤ 14: every day number · more: every 5th day (counting back from today).
  const weekdayLabels = count <= 7
  const labelEvery = count <= 14 ? 1 : 5

  function indexAt(clientX: number) {
    const rect = plotRef.current?.getBoundingClientRect()
    if (!rect) return null
    const i = Math.floor(((clientX - rect.left) / rect.width) * count)
    return Math.min(count - 1, Math.max(0, i))
  }

  function onPointer(e: PointerEvent<HTMLDivElement>) {
    setActive(indexAt(e.clientX))
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const current = active ?? count - 1
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowUp'
        ? current + 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
          ? current - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? count - 1
              : null
    if (next === null) return
    e.preventDefault()
    e.stopPropagation()
    setActive(Math.min(count - 1, Math.max(0, next)))
  }

  const activeDay = active === null ? null : days[active]
  const tip = activeDay ? describe(activeDay) : null
  const tipLeft = active === null ? 0 : ((active + 0.5) / count) * 100
  const focusedDay = describe(days[active ?? count - 1])

  return (
    <div>
      {/* A slider over the days: arrow keys move, screen readers announce the day and its %. */}
      <div
        role="slider"
        aria-label="Conclusão por dia"
        aria-valuemin={0}
        aria-valuemax={count - 1}
        aria-valuenow={active ?? count - 1}
        aria-valuetext={`${focusedDay.detail}: ${focusedDay.value}`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onFocus={() => setActive((i) => i ?? count - 1)}
        onBlur={() => setActive(null)}
        className="relative rounded-lg pt-10 pl-10 focus-visible:outline-offset-4"
      >
        {/* Tooltip: value first, then the date. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 pl-10">
          {tip && (
            <div className="relative h-9">
              <div
                className={cn(
                  'absolute top-0 rounded-lg border border-border bg-surface px-2.5 py-1 whitespace-nowrap shadow-[0_2px_8px_rgb(59_47_37/0.08)]',
                  tipLeft < 15 ? 'translate-x-0' : tipLeft > 85 ? '-translate-x-full' : '-translate-x-1/2',
                )}
                style={{ left: `${tipLeft}%` }}
              >
                <span className="text-subhead font-semibold text-text">{tip.value}</span>
                <span className="ml-2 text-footnote text-text-secondary">{tip.detail}</span>
              </div>
            </div>
          )}
        </div>

        {/* Plot */}
        <div
          ref={plotRef}
          className="relative h-40 touch-pan-y"
          onPointerMove={onPointer}
          onPointerDown={onPointer}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
        >
          {[0, 50, 100].map((tick) => (
            <div key={tick} aria-hidden className="absolute inset-x-0 h-px bg-border" style={{ bottom: `${tick}%` }}>
              <span className="absolute -left-10 w-8 -translate-y-1/2 text-right text-caption text-text-muted tabular-nums">
                {tick}%
              </span>
            </div>
          ))}

          <div aria-hidden className="absolute inset-0 flex items-end">
            {days.map((day, i) => (
              <div
                key={day.date}
                className={cn(
                  'flex h-full flex-1 items-end justify-center px-px transition-colors duration-150',
                  active === i && 'bg-text/4',
                )}
              >
                {day.ratio !== null && (
                  <div
                    className={cn(
                      'w-full max-w-6 rounded-t-[4px] transition-[height,background-color] duration-300 ease-out-soft',
                      active === i ? 'bg-primary-strong' : 'bg-primary',
                    )}
                    // 0% days keep a 2px stub so they read differently from days without tasks.
                    style={{ height: day.ratio > 0 ? `${day.ratio * 100}%` : '2px' }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* X axis */}
        <div aria-hidden className="mt-2 flex h-4">
          {days.map((day, i) => {
            const date = parseDateKey(day.date)
            const show = (count - 1 - i) % labelEvery === 0
            return (
              <div key={day.date} className="relative flex-1">
                {show && (
                  <span
                    className={cn(
                      'absolute left-1/2 -translate-x-1/2 text-caption whitespace-nowrap tabular-nums',
                      day.date === today ? 'font-semibold text-text' : 'text-text-muted',
                    )}
                  >
                    {weekdayLabels ? WEEKDAYS_SHORT[date.getDay()] : date.getDate()}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Table view for screen readers. */}
      <table className="sr-only">
        <caption>Conclusão por dia</caption>
        <thead>
          <tr>
            <th scope="col">Dia</th>
            <th scope="col">Conclusão</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => {
            const { value, detail } = describe(day)
            return (
              <tr key={day.date}>
                <th scope="row">{detail}</th>
                <td>{value}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
