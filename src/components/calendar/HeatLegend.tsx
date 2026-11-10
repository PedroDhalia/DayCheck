import { cn } from '@/lib/cn'
import { HEAT_CLASSES, HEAT_LEVELS, NEUTRAL_CLASSES } from './heat'

export function HeatLegend({ className }: { className?: string }) {
  return (
    <div
      className={cn('flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-caption text-text-muted', className)}
    >
      <div className="flex items-center gap-1.5">
        <span>0%</span>
        {HEAT_LEVELS.map((level) => (
          <span key={level} className={cn('size-3.5 rounded-[4px]', HEAT_CLASSES[level])} aria-hidden />
        ))}
        <span>100%</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className={cn('size-3.5 rounded-[4px] border border-border', NEUTRAL_CLASSES)} aria-hidden />
        <span>Sem tasks</span>
      </div>
    </div>
  )
}
