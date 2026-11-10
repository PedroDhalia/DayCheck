import { useId, type ComponentProps } from 'react'
import { cn } from '@/lib/cn'

interface TextFieldProps extends ComponentProps<'input'> {
  label?: string
  hint?: string
}

/** Labeled input. Font is ≥16px so iOS does not zoom on focus. */
export function TextField({ label, hint, id, className, ...props }: TextFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const hintId = hint ? `${inputId}-hint` : undefined

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="px-1 text-footnote font-medium text-text-secondary">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-describedby={hintId}
        className={cn(
          'h-11 w-full min-w-0 appearance-none rounded-xl border border-border bg-surface px-3 text-body text-text',
          'transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-3 focus:ring-primary/15 focus:outline-none',
          className,
        )}
        {...props}
      />
      {hint && (
        <p id={hintId} className="px-1 text-footnote text-text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
