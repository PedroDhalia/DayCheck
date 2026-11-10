import { EmptyState, SectionHeader } from '@/components/ui'
import { PERIOD_LABELS } from '@/lib/periods'
import type { Period, Task, TaskType } from '@/types'
import { PERIOD_ICONS } from './periodIcons'
import { TaskItem } from './TaskItem'

const EMPTY_TEXT: Record<Period, string> = {
  morning: 'Nada para a manhã.',
  afternoon: 'Nada para a tarde.',
  evening: 'Nada para a noite.',
}

interface PeriodSectionProps {
  period: Period
  tasks: Task[]
  typeMap: Map<string, TaskType>
  onToggle: (task: Task, completed: boolean) => void
  onOpen: (task: Task) => void
  onDelete: (task: Task) => void
}

export function PeriodSection({ period, tasks, typeMap, onToggle, onOpen, onDelete }: PeriodSectionProps) {
  const headingId = `period-${period}`
  const done = tasks.filter((t) => t.completed).length

  return (
    <section aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={PERIOD_LABELS[period]}
        icon={PERIOD_ICONS[period]}
        count={tasks.length > 0 ? `${done}/${tasks.length}` : undefined}
      />
      {tasks.length === 0 ? (
        <EmptyState size="sm" title={EMPTY_TEXT[period]} />
      ) : (
        <ul>
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              type={task.typeId ? typeMap.get(task.typeId) : undefined}
              onToggle={onToggle}
              onOpen={onOpen}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
