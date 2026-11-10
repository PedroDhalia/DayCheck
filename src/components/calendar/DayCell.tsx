import { heatLevel, type CalendarDay } from '@/lib/calendar'
import { cn } from '@/lib/cn'
import { formatLongDate } from '@/lib/dates'
import { toPercent, type Progress } from '@/lib/tasks'
import { HEAT_CLASSES, NEUTRAL_CLASSES } from './heat'

interface DayCellProps {
  day: CalendarDay
  progress?: Progress
  isToday: boolean
  onSelect: (key: string) => void
}

export function DayCell({ day, progress, isToday, onSelect }: DayCellProps) {
  const ratio = progress?.ratio ?? null
  const level = heatLevel(ratio)
  const percent = ratio === null ? null : toPercent(ratio)

  const label =
    progress && percent !== null
      ? `${formatLongDate(day.key)}: ${percent}% concluído, ${progress.done} de ${progress.total}`
      : `${formatLongDate(day.key)}: sem tasks`

  return (
    <button
      type="button"
      onClick={() => onSelect(day.key)}
      aria-label={label}
      aria-current={isToday ? 'date' : undefined}
      className={cn(
        'flex aspect-square flex-col items-center justify-center rounded-xl transition-[transform,filter] duration-150 hover:brightness-95 active:scale-95 md:aspect-[1/0.85]',
        level === null ? NEUTRAL_CLASSES : HEAT_CLASSES[level],
        isToday && 'shadow-[0_0_0_2px_var(--color-background),0_0_0_4px_var(--color-text)]',
      )}
    >
      <span className={cn('text-callout leading-none tabular-nums', isToday ? 'font-bold' : 'font-medium')}>
        {day.day}
      </span>
      {percent !== null && (
        <span className="mt-1 text-caption leading-none font-medium tabular-nums opacity-85">{percent}%</span>
      )}
    </button>
  )
}
