import type { ReactNode } from 'react'
import { toPercent, type Progress } from '@/lib/tasks'

export interface MeterItem {
  key: string
  label: string
  /** Icon or color dot before the label (identity is never color-only: the label is always shown). */
  leading?: ReactNode
  progress: Progress
  /** Fill color (CSS); the track is a lighter step of the same color. */
  color: string
}

/** Rows of thin meters: label + % + "x de y", then the bar. */
export function MeterList({ items }: { items: MeterItem[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {items.map(({ key, label, leading, progress, color }) => {
        const percent = progress.ratio === null ? null : toPercent(progress.ratio)
        return (
          <li key={key} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 text-subhead text-text">
                {leading}
                <span className="truncate">{label}</span>
              </span>
              {percent === null ? (
                <span className="shrink-0 text-footnote text-text-muted">Sem tasks</span>
              ) : (
                <span className="shrink-0 text-subhead font-semibold">
                  {percent}%
                  <span className="ml-1.5 text-footnote font-normal text-text-muted">
                    {progress.done} de {progress.total}
                  </span>
                </span>
              )}
            </div>
            <div
              aria-hidden
              className="h-2 overflow-hidden rounded-full"
              style={{ backgroundColor: `color-mix(in srgb, ${color} 18%, var(--color-surface))` }}
            >
              <div
                className="h-full rounded-full transition-[width] duration-300 ease-out-soft"
                style={{ width: `${percent ?? 0}%`, backgroundColor: color }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
