import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { CalendarDays, Clock, Trash2, X, type LucideIcon } from 'lucide-react'
import { Button, Chip, IconButton, SegmentedControl, Sheet } from '@/components/ui'
import { isValidDateKey } from '@/lib/dates'
import { isValidTime, PERIOD_LABELS, PERIODS, periodFromTime } from '@/lib/periods'
import { typeColorValue } from '@/lib/typeColors'
import type { TaskInput } from '@/store'
import type { Period, Task, TaskType } from '@/types'
import { PERIOD_ICONS } from './periodIcons'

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
  defaults: TaskFormDefaults
  types: TaskType[]
  onSubmit: (input: TaskInput, task?: Task) => void
  onDelete: (task: Task) => void
}

const PERIOD_OPTIONS = PERIODS.map((p) => ({ value: p, label: PERIOD_LABELS[p], icon: PERIOD_ICONS[p] }))

const nativeInputClass =
  'min-h-11 min-w-[6.5rem] appearance-none bg-transparent text-right text-body text-text focus:outline-none [&::-webkit-calendar-picker-indicator]:opacity-50 [&::-webkit-date-and-time-value]:text-right'

/**
 * Add/edit task. Mount with a fresh `key` each time it opens so the
 * fields start from the task (or defaults).
 */
export function TaskFormSheet({ open, onClose, task, defaults, types, onSubmit, onDelete }: TaskFormSheetProps) {
  const formId = useId()
  const timeId = useId()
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

  const canSave = title.trim().length > 0 && isValidDateKey(date)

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
    onSubmit({ title, date, period, time: isValidTime(time) ? time : undefined, typeId }, task)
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
        <input
          ref={titleRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="O que você vai fazer?"
          aria-label="Título"
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="done"
          maxLength={200}
          className="w-full border-b border-border bg-transparent pb-3 text-title font-medium text-text transition-colors duration-150 placeholder:font-normal focus:border-primary focus:outline-none"
        />

        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          <FieldRow icon={Clock} label="Horário" htmlFor={timeId}>
            {time && (
              <IconButton
                icon={X}
                label="Remover horário"
                variant="muted"
                className="-my-1 size-9"
                onClick={() => setTime('')}
              />
            )}
            <input
              id={timeId}
              type="time"
              value={time}
              onChange={(e) => handleTimeChange(e.target.value)}
              className={nativeInputClass}
            />
          </FieldRow>
          <FieldRow icon={CalendarDays} label="Data" htmlFor={dateId}>
            <input
              id={dateId}
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={nativeInputClass}
            />
          </FieldRow>
        </div>

        <Field label="Período">
          <SegmentedControl
            label="Período"
            value={period}
            options={PERIOD_OPTIONS}
            onChange={(p) => {
              setPeriod(p)
              setPeriodTouched(true)
            }}
          />
        </Field>

        <Field label="Tipo">
          {types.length > 0 ? (
            <div role="group" aria-label="Tipo" className="flex flex-wrap gap-2">
              {types.map((t) => (
                <Chip
                  key={t.id}
                  color={typeColorValue(t.color)}
                  selected={typeId === t.id}
                  onClick={() => setTypeId(typeId === t.id ? undefined : t.id)}
                >
                  {t.name}
                </Chip>
              ))}
            </div>
          ) : (
            <p className="px-1 text-subhead text-text-muted">Crie tipos em Ajustes.</p>
          )}
        </Field>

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
            Excluir task
          </Button>
        )}
      </form>
    </Sheet>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-footnote font-medium text-text-secondary">{label}</p>
      {children}
    </div>
  )
}

interface FieldRowProps {
  icon: LucideIcon
  label: string
  htmlFor: string
  children: ReactNode
}

function FieldRow({ icon: Icon, label, htmlFor, children }: FieldRowProps) {
  return (
    <div className="flex min-h-12 items-center gap-3 bg-background/50 pr-2 pl-3 transition-colors duration-150 focus-within:bg-primary/5">
      <Icon size={18} strokeWidth={1.9} className="shrink-0 text-text-muted" aria-hidden />
      <label htmlFor={htmlFor} className="flex-1 text-body">
        {label}
      </label>
      {children}
    </div>
  )
}
