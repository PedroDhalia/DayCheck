import { useId, useRef, useState, type FormEvent } from 'react'
import { Pause, Play, Trash2 } from 'lucide-react'
import {
  FieldGroup,
  PeriodField,
  TimeRow,
  TitleInput,
  TypeField,
} from '@/components/tasks/formFields'
import { Button, Sheet } from '@/components/ui'
import { isValidTime, periodFromTime } from '@/lib/periods'
import type { RecurringInput } from '@/store'
import type { Period, RecurringTask, TaskType } from '@/types'
import { RepeatRows } from './RepeatRows'
import { repeatDays, useRepeatState } from './repeatState'

export interface RecurringFormDefaults {
  period: Period
  typeId?: string
}

interface RecurringFormSheetProps {
  open: boolean
  onClose: () => void
  /** Rule being edited; undefined creates a new one. */
  rule?: RecurringTask
  defaults: RecurringFormDefaults
  types: TaskType[]
  onSubmit: (input: RecurringInput, rule?: RecurringTask) => void
  onTogglePaused: (rule: RecurringTask) => void
  onDelete: (rule: RecurringTask) => void
}

/** Create/edit a recurring task. Mount with a fresh `key` on each open. */
export function RecurringFormSheet({
  open,
  onClose,
  rule,
  defaults,
  types,
  onSubmit,
  onTogglePaused,
  onDelete,
}: RecurringFormSheetProps) {
  const formId = useId()
  const titleRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState(rule?.title ?? '')
  const [time, setTime] = useState(rule?.time ?? '')
  const [period, setPeriod] = useState<Period>(rule?.period ?? defaults.period)
  const [typeId, setTypeId] = useState<string | undefined>(rule ? rule.typeId : defaults.typeId)
  const [periodTouched, setPeriodTouched] = useState(
    Boolean(rule?.time && periodFromTime(rule.time) !== rule.period),
  )
  const [repeat, setRepeat] = useRepeatState(rule?.weekdays ?? [0, 1, 2, 3, 4, 5, 6], 1)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const days = repeatDays(repeat) ?? []
  const canSave = title.trim().length > 0 && days.length > 0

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
    onSubmit({ title, period, time: isValidTime(time) ? time : undefined, typeId, weekdays: days }, rule)
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={rule ? 'Editar recorrente' : 'Nova recorrente'}
      initialFocusRef={rule ? undefined : titleRef}
      headerAction={
        <Button type="submit" form={formId} variant="ghost" disabled={!canSave}>
          {rule ? 'Salvar' : 'Criar'}
        </Button>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-6">
        {rule?.paused && (
          <p className="rounded-xl bg-border/50 px-4 py-3 text-subhead text-text-secondary">
            Pausada: não está entrando na sua lista.
          </p>
        )}

        <TitleInput ref={titleRef} value={title} onChange={(e) => setTitle(e.target.value)} />

        <div className="flex flex-col gap-2">
          <FieldGroup>
            <TimeRow value={time} onChange={handleTimeChange} />
            <RepeatRows value={repeat} onChange={setRepeat} />
          </FieldGroup>
          <p className="px-1 text-footnote text-text-muted">
            {rule
              ? 'Mudanças valem de hoje em diante. Os dias anteriores ficam como estão.'
              : 'Entra sozinha na sua lista nos dias escolhidos, a partir de hoje.'}
          </p>
        </div>

        <PeriodField
          value={period}
          onChange={(p) => {
            setPeriod(p)
            setPeriodTouched(true)
          }}
        />

        <TypeField types={types} value={typeId} onChange={setTypeId} />

        {rule &&
          (confirmingDelete ? (
            <div className="rounded-xl border border-danger/30 bg-danger/5 p-4">
              <p className="text-subhead text-text">
                Ela deixa de aparecer a partir de hoje. As tasks de dias anteriores e as já concluídas continuam no
                histórico.
              </p>
              <div className="mt-3 flex gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    onClose()
                    onDelete(rule)
                  }}
                >
                  Excluir recorrente
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
                  Manter
                </Button>
              </div>
            </div>
          ) : (
            <div className="-ml-2 flex flex-wrap gap-1">
              <Button
                variant="ghost"
                icon={rule.paused ? Play : Pause}
                onClick={() => {
                  onClose()
                  onTogglePaused(rule)
                }}
              >
                {rule.paused ? 'Retomar' : 'Pausar'}
              </Button>
              <Button variant="danger-ghost" icon={Trash2} onClick={() => setConfirmingDelete(true)}>
                Excluir
              </Button>
            </div>
          ))}
      </form>
    </Sheet>
  )
}
