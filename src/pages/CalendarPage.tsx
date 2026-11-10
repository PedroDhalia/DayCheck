import { useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'
import { DayCell } from '@/components/calendar/DayCell'
import { HeatLegend } from '@/components/calendar/HeatLegend'
import { Page } from '@/components/layout/Page'
import { Button, IconButton } from '@/components/ui'
import { useHotkeys } from '@/hooks/useHotkeys'
import { useToday } from '@/hooks/useToday'
import { formatMonthTitle, monthGrid, parseMonthKey, shiftMonthKey } from '@/lib/calendar'
import { dailyProgressMap } from '@/lib/stats'
import { useAllTasks } from '@/store'

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

export function CalendarPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const today = useToday()
  const currentMonth = today.slice(0, 7)
  const monthParam = params.get('mes')
  // Month lives in the URL so "back" from a day returns to the same month.
  const month = monthParam && parseMonthKey(monthParam) ? monthParam : currentMonth

  const tasks = useAllTasks()
  const progressByDay = useMemo(() => dailyProgressMap(tasks), [tasks])
  const cells = useMemo(() => monthGrid(month), [month])

  const goMonth = (key: string) => setParams(key === currentMonth ? {} : { mes: key }, { replace: true })
  const goPrev = () => goMonth(shiftMonthKey(month, -1))
  const goNext = () => goMonth(shiftMonthKey(month, 1))

  useHotkeys({ ArrowLeft: goPrev, ArrowRight: goNext, t: () => goMonth(currentMonth) })

  function openDay(key: string) {
    navigate(key === today ? '/' : `/dia/${key}`)
  }

  return (
    <Page title="Calendário">
      <div className="mb-4 flex min-h-11 items-center justify-between gap-2">
        <h2 className="text-title font-semibold" aria-live="polite">
          {formatMonthTitle(month)}
        </h2>
        <div className="-mr-2 flex items-center">
          {month !== currentMonth && (
            <Button variant="ghost" size="sm" onClick={() => goMonth(currentMonth)} title="Mês atual (T)">
              Hoje
            </Button>
          )}
          <IconButton icon={ChevronLeft} label="Mês anterior" onClick={goPrev} />
          <IconButton icon={ChevronRight} label="Próximo mês" onClick={goNext} />
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 md:gap-2" aria-hidden>
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="py-1 text-center text-caption font-semibold text-text-muted">
            {d}
          </span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1.5 md:gap-2">
        {cells.map((cell, i) =>
          cell ? (
            <DayCell
              key={cell.key}
              day={cell}
              progress={progressByDay.get(cell.key)}
              isToday={cell.key === today}
              onSelect={openDay}
            />
          ) : (
            <div key={`pad-${i}`} aria-hidden />
          ),
        )}
      </div>

      <HeatLegend className="mt-6" />
    </Page>
  )
}
