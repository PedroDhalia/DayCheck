import type { ReactNode } from 'react'
import { Card } from '@/components/ui'
import { cn } from '@/lib/cn'

interface StatTileProps {
  label: string
  value: ReactNode
  /** Small unit after the value, e.g. "dias". */
  unit?: string
  detail?: ReactNode
  className?: string
}

/** KPI tile: label, big number (proportional figures), short detail. */
export function StatTile({ label, value, unit, detail, className }: StatTileProps) {
  return (
    <Card className={cn('flex flex-col', className)}>
      <p className="text-footnote text-text-secondary">{label}</p>
      <p className="mt-1 text-stat font-bold tracking-tight">
        {value}
        {unit && <span className="ml-1.5 text-callout font-medium tracking-normal text-text-secondary">{unit}</span>}
      </p>
      {detail && <p className="mt-0.5 text-footnote text-text-muted">{detail}</p>}
    </Card>
  )
}
