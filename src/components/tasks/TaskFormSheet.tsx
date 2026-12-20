import { useId, useRef, useState, type FormEvent } from 'react'
import { CalendarDays, Repeat, Trash2 } from 'lucide-react'
import { RepeatRows } from '@/components/recurring/RepeatRows'
import { repeatDays, useRepeatState } from '@/components/recurring/repeatState'
import { Button, Sheet } from '@/components/ui'
import { isValidDateKey } from '@/lib/dates'
import { isValidTime, periodFromTime } from '@/lib/periods'
import { describeRepeat, weekdayOf } from '@/lib/recurring'
import type { TaskInput } from '@/store'
import type { Period, RecurringTask, Task, TaskType, Weekday } from '@/types'
import {
  FieldGroup,
  FieldLinkRow,
  FieldRow,
  nativeInputClass,
  PeriodField,
  TimeRow,
  TitleInput,
  TypeField,
} from './formFields'

export interface TaskFormDefaults {
  date: string
  period: Period
  typeId?: string
}

interface TaskFormSheetProps {
  open: boolean
  onClose: () => void
  /** Task being edited; undefined creates a new one. */
  task?: Task
  /** Rule that generated `task`, when it is a recurring task's instance. */
  recurring?: RecurringTask
  defaults: TaskFormDefaults
  types: TaskType[]
  /** `repeat` = chosen weekdays when the task should become recurring, else null. */
  onSubmit: (input: TaskInput, task: Task | undefined, repeat: Weekday[] | null) => void
  onDelete: (task: Task) => void
  onEditRecurring?: (rule: RecurringTask) => void
}

/**
 * Add/edit task. Mount with a fresh `key` each time it opens so the
 * fields start from the task (or defaults).
 */
export function TaskFormSheet({
  open,
  onClose,
  task,
  recurring,
  defaults,
  types,
  onSubmit,
  onDelete,
  onEditRecurring,
}: TaskFormSheetProps) {
  const formId = useId()
  const dateId = useId()
  const titleRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState(task?.title ?? '')
  const [time, setTime] = useState(task?.time ?? '')
  const [date, setDate] = useState(task?.date ?? defaults.date)
  const [period, setPeriod] = useState<Period>(task?.period ?? defaults.period)
  const [typeId, setTypeId] = useState<string | undefined>(task ? task.typeId : defaults.typeId)
  // Period follows the time until the user picks one explicitly.
  const [periodTouched, setPeriodTouched] = useState(
    Boolean(task?.time && periodFromTime(task.time) !== task.period),
  )
  const [repeat, setRepeat] = useRepeatState(null, weekdayOf(task?.date ?? defaults.date))

  const days = recurring ? null : repeatDays(repeat)
  const canSave = title.trim().length > 0 && isValidDateKey(date) && (days === null || days.length > 0)

  function handleTimeChange(value: string) {
    setTime(value)
    if (isValidTime(value) && !periodTouched) setPeriod(periodFromTime(value))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!canSave) {
      titleRef.current?.focus()
      return
    }
    onSubmit({ title, date, period, time: isValidTime(time) ? time : undefined, typeId }, task, days)
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={task ? 'Editar task' : 'Nova task'}
      // Auto-focus only when creating; when editing it would pop the iOS keyboard over the form.
      initialFocusRef={task ? undefined : titleRef}
      headerAction={
        <Button type="submit" form={formId} variant="ghost" disabled={!canSave}>
          {task ? 'Salvar' : 'Adicionar'}
        </Button>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-6">
        <TitleInput ref={titleRef} value={title} onChange={(e) => setTitle(e.target.value)} />

        <div className="flex flex-col gap-2">
          <FieldGroup>
            <TimeRow value={time} onChange={handleTimeChange} />
            <FieldRow icon={CalendarDays} label={days ? 'Começa em' : 'Data'} htmlFor={dateId}>
              <input
                id={dateId}
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={nativeInputClass}
              />
            </FieldRow>
            {recurring ? (
              <FieldLinkRow
                icon={Repeat}
                label="Repete"
                value={recurring.paused ? 'Pausada' : describeRepeat(recurring.weekdays)}
                onClick={() => onEditRecurring?.(recurring)}
              />
            ) : (
              <RepeatRows value={repeat} onChange={setRepeat} allowNever />
            )}
          </FieldGroup>
          {recurring && (
            <p className="px-1 text-footnote text-text-muted">
              Mudanças aqui valem só para este dia. Para mudar todos os dias, toque em Repete.
            </p>
          )}
        </div>

        <PeriodField
          value={period}
          onChange={(p) => {
            setPeriod(p)
            setPeriodTouched(true)
          }}
        />

        <TypeField types={types} value={typeId} onChange={setTypeId} />

        {task && (
          <Button
            variant="danger-ghost"
            icon={Trash2}
            className="-ml-2 self-start"
            onClick={() => {
              onClose()
              onDelete(task)
            }}
          >
            {recurring ? 'Excluir só deste dia' : 'Excluir task'}
          </Button>
        )}
      </form>
    </Sheet>
  )
}
