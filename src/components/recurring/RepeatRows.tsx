import { useId } from 'react'
import { ChevronsUpDown, Repeat } from 'lucide-react'
import { fieldRowClass } from '@/components/tasks/formFields'
import { cn } from '@/lib/cn'
import { ALL_WEEKDAYS, describeRepeat, WEEKDAY_LETTERS, WEEKDAY_NAMES } from '@/lib/recurring'
import type { Weekday } from '@/types'
import { repeatDays, type RepeatMode, type RepeatState } from './repeatState'

const MODE_LABELS: Record<RepeatMode, string> = {
  never: 'Nunca',
  daily: 'Todo dia',
  weekdays: 'Dias úteis',
  weekends: 'Fins de semana',
  custom: 'Escolher dias…',
}

interface RepeatRowsProps {
  value: RepeatState
  onChange: (value: RepeatState) => void
  /** Offer "Nunca" (task form) or not (recurring-task form). */
  allowNever?: boolean
}

/**
 * "Repetir" row (native picker, so it is the iOS wheel on the iPhone)
 * plus the weekday toggles when "Escolher dias" is chosen.
 * Rendered inside a FieldGroup.
 */
export function RepeatRows({ value, onChange, allowNever = false }: RepeatRowsProps) {
  const id = useId()
  const modes: RepeatMode[] = allowNever
    ? ['never', 'daily', 'weekdays', 'weekends', 'custom']
    : ['daily', 'weekdays', 'weekends', 'custom']

  const summary =
    value.mode === 'custom'
      ? value.custom.length > 0
        ? describeRepeat(value.custom)
        : 'Escolha os dias'
      : MODE_LABELS[value.mode]

  function changeMode(mode: RepeatMode) {
    // Going to "custom" starts from the days that were showing, to adjust them.
    const shown = repeatDays(value)
    onChange({ mode, custom: mode === 'custom' && shown ? shown : value.custom })
  }

  return (
    <>
      <div className={cn(fieldRowClass, 'relative pr-3')}>
        <Repeat size={18} strokeWidth={1.9} className="shrink-0 text-text-muted" aria-hidden />
        <label htmlFor={id} className="flex-1 text-body">
          Repetir
        </label>
        <span className="truncate text-body text-text-secondary" aria-hidden>
          {summary}
        </span>
        <ChevronsUpDown size={16} className="-mr-0.5 shrink-0 text-text-muted" aria-hidden />
        {/* Invisible native select over the row: 16px+ font so iOS doesn't zoom. */}
        <select
          id={id}
          value={value.mode}
          onChange={(e) => changeMode(e.target.value as RepeatMode)}
          className="absolute inset-0 size-full cursor-pointer appearance-none text-body opacity-0"
        >
          {modes.map((mode) => (
            <option key={mode} value={mode}>
              {MODE_LABELS[mode]}
            </option>
          ))}
        </select>
      </div>

      {value.mode === 'custom' && (
        <WeekdayPicker value={value.custom} onChange={(custom) => onChange({ ...value, custom })} />
      )}
    </>
  )
}

function WeekdayPicker({ value, onChange }: { value: Weekday[]; onChange: (days: Weekday[]) => void }) {
  function toggle(day: Weekday) {
    onChange(value.includes(day) ? value.filter((d) => d !== day) : [...value, day].sort((a, b) => a - b))
  }

  return (
    <div className="bg-background/50 px-3 py-3">
      <div role="group" aria-label="Dias da semana" className="flex justify-between gap-1">
        {ALL_WEEKDAYS.map((day) => {
          const selected = value.includes(day)
          const name = WEEKDAY_NAMES[day]
          return (
            <button
              key={day}
              type="button"
              aria-pressed={selected}
              aria-label={name.charAt(0).toUpperCase() + name.slice(1)}
              onClick={() => toggle(day)}
              className={cn(
                'flex size-10 items-center justify-center rounded-full text-subhead font-semibold transition-colors duration-150',
                selected
                  ? 'bg-primary text-white hover:bg-primary-strong'
                  : 'border border-border bg-surface text-text-secondary hover:text-text',
              )}
            >
              {WEEKDAY_LETTERS[day]}
            </button>
          )
        })}
      </div>
      {value.length === 0 && <p className="mt-2 text-footnote text-text-muted">Escolha pelo menos um dia.</p>}
    </div>
  )
}
