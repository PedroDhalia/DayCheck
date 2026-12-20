import { useId, type ComponentProps, type ReactNode } from 'react'
import { ChevronRight, Clock, X, type LucideIcon } from 'lucide-react'
import { Chip, IconButton, SegmentedControl } from '@/components/ui'
import { cn } from '@/lib/cn'
import { PERIOD_LABELS, PERIODS } from '@/lib/periods'
import { typeColorValue } from '@/lib/typeColors'
import type { Period, TaskType } from '@/types'
import { PERIOD_ICONS } from './periodIcons'

/** Shared pieces of the task and recurring-task forms. */

export const nativeInputClass =
  'min-h-11 min-w-[6.5rem] appearance-none bg-transparent text-right text-body text-text focus:outline-none [&::-webkit-calendar-picker-indicator]:opacity-50 [&::-webkit-date-and-time-value]:text-right'

/** Rows of a bordered group (Horário, Data, Repetir…). */
export function FieldGroup({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">{children}</div>
}

export const fieldRowClass =
  'flex min-h-12 items-center gap-3 bg-background/50 pr-2 pl-3 transition-colors duration-150 focus-within:bg-primary/5'

interface FieldRowProps {
  icon: LucideIcon
  label: string
  htmlFor: string
  children: ReactNode
}

export function FieldRow({ icon: Icon, label, htmlFor, children }: FieldRowProps) {
  return (
    <div className={fieldRowClass}>
      <Icon size={18} strokeWidth={1.9} className="shrink-0 text-text-muted" aria-hidden />
      <label htmlFor={htmlFor} className="flex-1 text-body">
        {label}
      </label>
      {children}
    </div>
  )
}

interface FieldLinkRowProps {
  icon: LucideIcon
  label: string
  value: ReactNode
  onClick: () => void
}

/** Row that opens something else (value + chevron on the right). */
export function FieldLinkRow({ icon: Icon, label, value, onClick }: FieldLinkRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(fieldRowClass, 'w-full pr-3 text-left hover:bg-background active:bg-border/40')}
    >
      <Icon size={18} strokeWidth={1.9} className="shrink-0 text-text-muted" aria-hidden />
      <span className="flex-1 text-body">{label}</span>
      <span className="text-body text-text-secondary">{value}</span>
      <ChevronRight size={18} className="-mr-1 shrink-0 text-text-muted" aria-hidden />
    </button>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-footnote font-medium text-text-secondary">{label}</p>
      {children}
    </div>
  )
}

export function TitleInput({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      placeholder="O que você vai fazer?"
      aria-label="Título"
      autoComplete="off"
      autoCapitalize="sentences"
      enterKeyHint="done"
      maxLength={200}
      className={cn(
        'w-full border-b border-border bg-transparent pb-3 text-title font-medium text-text transition-colors duration-150 placeholder:font-normal focus:border-primary focus:outline-none',
        className,
      )}
      {...props}
    />
  )
}

export function TimeRow({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId()
  return (
    <FieldRow icon={Clock} label="Horário" htmlFor={id}>
      {value && (
        <IconButton icon={X} label="Remover horário" variant="muted" className="-my-1 size-9" onClick={() => onChange('')} />
      )}
      <input
        id={id}
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={nativeInputClass}
      />
    </FieldRow>
  )
}

const PERIOD_OPTIONS = PERIODS.map((p) => ({ value: p, label: PERIOD_LABELS[p], icon: PERIOD_ICONS[p] }))

export function PeriodField({ value, onChange }: { value: Period; onChange: (period: Period) => void }) {
  return (
    <Field label="Período">
      <SegmentedControl label="Período" value={value} options={PERIOD_OPTIONS} onChange={onChange} />
    </Field>
  )
}

interface TypeFieldProps {
  types: TaskType[]
  value: string | undefined
  onChange: (typeId: string | undefined) => void
}

export function TypeField({ types, value, onChange }: TypeFieldProps) {
  return (
    <Field label="Tipo">
      {types.length > 0 ? (
        <div role="group" aria-label="Tipo" className="flex flex-wrap gap-2">
          {types.map((t) => (
            <Chip
              key={t.id}
              color={typeColorValue(t.color)}
              selected={value === t.id}
              onClick={() => onChange(value === t.id ? undefined : t.id)}
            >
              {t.name}
            </Chip>
          ))}
        </div>
      ) : (
        <p className="px-1 text-subhead text-text-muted">Crie tipos em Ajustes.</p>
      )}
    </Field>
  )
}
