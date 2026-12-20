import { Repeat, Trash2 } from 'lucide-react'
import { Checkbox, IconButton } from '@/components/ui'
import { useSwipeToDelete } from '@/hooks/useSwipeToDelete'
import { cn } from '@/lib/cn'
import { typeColorValue } from '@/lib/typeColors'
import type { Task, TaskType } from '@/types'

interface TaskItemProps {
  task: Task
  type?: TaskType
  onToggle: (task: Task, completed: boolean) => void
  onOpen: (task: Task) => void
  onDelete: (task: Task) => void
}

/**
 * One task row: circular checkbox, title, time and type.
 * Tap opens the editor; swipe left (touch) or the hover trash icon deletes.
 */
export function TaskItem({ task, type, onToggle, onOpen, onDelete }: TaskItemProps) {
  const { offset, dragging, handlers, consumeSwipeClick } = useSwipeToDelete(() => onDelete(task))
  const recurring = Boolean(task.recurringId)
  const hasMeta = Boolean(task.time || type || recurring)

  return (
    <li className="group/item relative">
      {/* Revealed behind the row while swiping. */}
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
        // select-none + no callout: long-press/swipe on iOS must not select text.
        className="relative flex touch-pan-y items-start gap-3 bg-background pl-1 select-none [-webkit-touch-callout:none]"
        style={{
          transform: offset ? `translateX(${offset}px)` : undefined,
          transition: dragging ? 'none' : 'transform 200ms var(--ease-out-soft)',
        }}
      >
        {/* mt-0.5 = -10px (touch-target offset) + 12px (title padding): circle aligns with first line. */}
        <Checkbox
          className="mt-0.5"
          checked={task.completed}
          label={task.title}
          onChange={(completed) => onToggle(task, completed)}
        />

        <div className="flex min-w-0 flex-1 items-start border-b border-border group-last/item:border-b-0">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              if (consumeSwipeClick()) return
              onOpen(task)
            }}
            className="min-w-0 flex-1 py-3 pr-2 text-left"
          >
            <span
              className={cn(
                'block text-body break-words transition-[color,opacity] duration-200',
                task.completed && 'text-text-secondary line-through decoration-text-muted/70 opacity-60',
              )}
            >
              {task.title}
            </span>
            {hasMeta && (
              <span
                className={cn(
                  'mt-0.5 flex flex-wrap items-center gap-x-2 text-footnote text-text-secondary transition-opacity duration-200',
                  task.completed && 'opacity-60',
                )}
              >
                {task.time && <span className="tabular-nums">{task.time}</span>}
                {task.time && type && <span aria-hidden>·</span>}
                {type && (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: typeColorValue(type.color) }}
                      aria-hidden
                    />
                    {type.name}
                  </span>
                )}
                {recurring && (
                  <span className="inline-flex items-center" title="Recorrente">
                    <Repeat size={12} strokeWidth={2.2} className="text-text-muted" aria-hidden />
                    <span className="sr-only">Recorrente</span>
                  </span>
                )}
              </span>
            )}
          </button>

          {/* Desktop (fine pointer): delete on hover / keyboard focus. */}
          <div className="hidden self-center pointer-fine:block">
            <IconButton
              icon={Trash2}
              label={`Excluir "${task.title}"`}
              variant="muted"
              onClick={() => onDelete(task)}
              className="opacity-0 group-hover/item:opacity-100 focus-visible:opacity-100"
            />
          </div>
        </div>
      </div>
    </li>
  )
}
