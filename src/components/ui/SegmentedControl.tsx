import { useRef, type KeyboardEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  /** Accessible name for the group. */
  label: string
  className?: string
}

/** iOS-style segmented control with a sliding indicator. Arrow keys move the selection. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const index = options.findIndex((o) => o.value === value)

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!delta) return
    e.preventDefault()
    e.stopPropagation()
    const next = (i + delta + options.length) % options.length
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('relative flex h-11 rounded-xl bg-border/70 p-1', className)}
    >
      {index >= 0 && (
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 rounded-[9px] bg-surface shadow-[0_1px_3px_rgb(59_47_37/0.14)] transition-transform duration-200 ease-out-soft"
          style={{
            width: `calc((100% - 0.5rem) / ${options.length})`,
            transform: `translateX(${index * 100}%)`,
          }}
        />
      )}
      {options.map((option, i) => {
        const selected = option.value === value
        const Icon = option.icon
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected || (index < 0 && i === 0) ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => handleKeyDown(e, i)}
            className={cn(
              'relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-[9px] text-subhead font-medium transition-colors duration-150',
              selected ? 'text-text' : 'text-text-secondary hover:text-text',
            )}
          >
            {Icon && <Icon size={15} strokeWidth={2} aria-hidden />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
