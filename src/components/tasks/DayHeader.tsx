import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button, IconButton } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatLongDate, relativeDayLabel } from '@/lib/dates'

interface DayHeaderProps {
  date: string
  isToday: boolean
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  onNew: () => void
}

export function DayHeader({ date, isToday, onPrev, onNext, onToday, onNew }: DayHeaderProps) {
  return (
    <header className="mb-5">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <p
          className={cn(
            'text-footnote font-semibold tracking-wider uppercase',
            isToday ? 'text-primary' : 'text-text-secondary',
          )}
        >
          {relativeDayLabel(date)}
        </p>
        <div className="-mr-2 flex items-center">
          {!isToday && (
            <Button variant="ghost" size="sm" onClick={onToday} title="Voltar para hoje (T)">
              Hoje
            </Button>
          )}
          <IconButton icon={ChevronLeft} label="Dia anterior" onClick={onPrev} />
          <IconButton icon={ChevronRight} label="Próximo dia" onClick={onNext} />
          <div className="ml-2 hidden md:block">
            <Button variant="primary" size="sm" icon={Plus} onClick={onNew} title="Nova task (N)">
              Nova task
            </Button>
          </div>
        </div>
      </div>
      <h1 className="text-headline font-bold tracking-tight md:text-large-title">{formatLongDate(date)}</h1>
    </header>
  )
}
