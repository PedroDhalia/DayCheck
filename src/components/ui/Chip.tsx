import type { ComponentProps, CSSProperties } from 'react'
import { cn } from '@/lib/cn'

interface ChipProps extends ComponentProps<'button'> {
  selected?: boolean
  /** Accent color (any CSS color). Shows a dot and tints the chip when selected. */
  color?: string
}

/** Toggleable pill. 34px visual, 44px touch area. */
export function Chip({ selected = false, color, className, children, style, type = 'button', ...props }: ChipProps) {
  const chipStyle = { '--chip': color ?? 'var(--color-primary)', ...style } as CSSProperties

  return (
    <button
      type={type}
      aria-pressed={selected}
      style={chipStyle}
      className={cn(
        'relative inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-subhead font-medium whitespace-nowrap transition-colors duration-150',
        'before:absolute before:inset-x-0 before:-inset-y-[5px]',
        selected
          ? 'border-[color-mix(in_srgb,var(--chip)_55%,transparent)] bg-[color-mix(in_srgb,var(--chip)_16%,var(--color-surface))] text-text'
          : 'border-border bg-surface text-text-secondary hover:border-[color-mix(in_srgb,var(--chip)_40%,var(--color-border))] hover:text-text',
        className,
      )}
      {...props}
    >
      {color && <span className="size-2.5 shrink-0 rounded-full bg-(--chip)" aria-hidden />}
      {children}
    </button>
  )
}
