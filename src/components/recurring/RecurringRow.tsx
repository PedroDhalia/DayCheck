import { ChevronRight, Pause, Play, Trash2 } from 'lucide-react'
import { IconButton } from '@/components/ui'
import { useSwipeToDelete } from '@/hooks/useSwipeToDelete'
import { cn } from '@/lib/cn'
import { describeRepeat } from '@/lib/recurring'
import { typeColorValue } from '@/lib/typeColors'
import type { RecurringTask, TaskType } from '@/types'

interface RecurringRowProps {
  rule: RecurringTask
  type?: TaskType
  onOpen: (rule: RecurringTask) => void
  onTogglePaused: (rule: RecurringTask) => void
  onDelete: (rule: RecurringTask) => void
}

/**
 * One recurring task in a grouped list. Tap opens the editor; swipe left
 * (touch) deletes; on desktop, pause and delete appear on hover.
 */
export function RecurringRow({ rule, type, onOpen, onTogglePaused, onDelete }: RecurringRowProps) {
  const { offset, dragging, handlers, consumeSwipeClick } = useSwipeToDelete(() => onDelete(rule))

  return (
    <li className="group/item relative">
      <div
        aria-hidden
        className={cn(
          'absolute inset-0 flex items-center justify-end bg-danger pr-5 text-white transition-opacity duration-150',
          offset < 0 ? 'opacity-100' : 'opacity-0',
        )}
      >
        <Trash2 size={20} />
      </div>

      <div
        {...handlers}
        className="relative flex touch-pan-y items-center bg-surface transition-colors duration-150 select-none [-webkit-touch-callout:none] pointer-fine:hover:bg-background"
        style={{
          transform: offset ? `translateX(${offset}px)` : undefined,
          transition: dragging ? 'none' : 'transform 200ms var(--ease-out-soft)',
        }}
      >
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            if (consumeSwipeClick()) return
            onOpen(rule)
          }}
          className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-3 pl-4 text-left transition-colors duration-150 active:bg-border/40"
        >
          <span className={cn('min-w-0 flex-1', rule.paused && 'opacity-60')}>
            <span className="block text-body break-words">{rule.title}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-footnote text-text-secondary">
              {rule.time && (
                <>
                  <span className="tabular-nums">{rule.time}</span>
                  <span aria-hidden>·</span>
                </>
              )}
              <span>{describeRepeat(rule.weekdays)}</span>
              {type && (
                <>
                  <span aria-hidden>·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: typeColorValue(type.color) }}
                      aria-hidden
                    />
                    {type.name}
                  </span>
                </>
              )}
            </span>
          </span>
          {/* Touch: chevron. Desktop: the hover actions take its place. */}
          <ChevronRight size={18} className="shrink-0 text-text-muted pointer-fine:hidden" aria-hidden />
        </button>

        {/* Desktop (fine pointer): quick actions on hover / keyboard focus. */}
        <div className="hidden items-center pr-2 opacity-0 group-hover/item:opacity-100 focus-within:opacity-100 pointer-fine:flex">
          <IconButton
            icon={rule.paused ? Play : Pause}
            label={`${rule.paused ? 'Retomar' : 'Pausar'} "${rule.title}"`}
            variant="muted"
            onClick={() => onTogglePaused(rule)}
          />
          <IconButton
            icon={Trash2}
            label={`Excluir "${rule.title}"`}
            variant="muted"
            onClick={() => onDelete(rule)}
          />
        </div>
      </div>
    </li>
  )
}
