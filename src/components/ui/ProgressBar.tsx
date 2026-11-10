import { cn } from '@/lib/cn'

interface ProgressBarProps {
  /** 0 → 1 */
  value: number
  /** Accessible name. */
  label: string
  className?: string
}

/** Thin progress bar; turns olive green when complete. */
export function ProgressBar({ value, label, className }: ProgressBarProps) {
  const clamped = Math.min(1, Math.max(0, value))
  const percent = Math.round(clamped * 100)

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-border', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width,background-color] duration-300 ease-out-soft',
          clamped >= 1 ? 'bg-success' : 'bg-primary',
        )}
        style={{ width: `${clamped * 100}%` }}
      />
    </div>
  )
}
