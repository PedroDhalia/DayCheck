import { cn } from '@/lib/cn'

interface CheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Accessible name, e.g. the task title. */
  label: string
  className?: string
}

/**
 * Circular checkbox in the style of iOS Notes.
 * 24px circle inside a 44px touch target (negative margin keeps layout tight).
 */
export function Checkbox({ checked, onChange, label, className }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'group relative -m-2.5 flex size-11 shrink-0 items-center justify-center rounded-full',
        className,
      )}
    >
      <span
        className={cn(
          'flex size-6 items-center justify-center rounded-full border-[1.5px] transition-[background-color,border-color,transform] duration-200 ease-out-soft group-active:scale-90',
          checked
            ? 'border-primary bg-primary'
            : 'border-text-muted/80 bg-transparent group-hover:border-primary',
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-4 text-surface"
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path
            d="M5.5 12.5l4 4L18.5 7.5"
            pathLength={1}
            className={cn(
              'transition-[stroke-dashoffset] duration-200 ease-out-soft [stroke-dasharray:1]',
              checked ? 'delay-75 [stroke-dashoffset:0]' : '[stroke-dashoffset:1]',
            )}
          />
        </svg>
      </span>
    </button>
  )
}
