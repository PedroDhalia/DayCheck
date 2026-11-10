import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

interface SectionHeaderProps {
  title: string
  icon?: LucideIcon
  /** Small counter next to the title, e.g. "2/5". */
  count?: ReactNode
  /** Optional element aligned to the right. */
  action?: ReactNode
  id?: string
}

/** Discreet section title (uppercase footnote, like iOS grouped lists). */
export function SectionHeader({ title, icon: Icon, count, action, id }: SectionHeaderProps) {
  return (
    <div className="flex min-h-8 items-center gap-2 px-1">
      {Icon && <Icon size={15} strokeWidth={2} className="text-text-muted" aria-hidden />}
      <h2 id={id} className="text-footnote font-semibold tracking-wider text-text-secondary uppercase">
        {title}
      </h2>
      {count != null && <span className="text-footnote text-text-muted tabular-nums">{count}</span>}
      {action && <div className="ml-auto">{action}</div>}
    </div>
  )
}
