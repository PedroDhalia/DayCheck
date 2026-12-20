import { useMemo, useState } from 'react'
import { Plus, Repeat } from 'lucide-react'
import { Page } from '@/components/layout/Page'
import { RecurringFormSheet } from '@/components/recurring/RecurringFormSheet'
import { RecurringRow } from '@/components/recurring/RecurringRow'
import {
  deleteRecurringWithUndo,
  saveRecurring,
  toggleRecurringPaused,
} from '@/components/recurring/recurringActions'
import { PERIOD_ICONS } from '@/components/tasks/periodIcons'
import { Button, EmptyState, IconButton, SectionHeader } from '@/components/ui'
import { useHotkeys } from '@/hooks/useHotkeys'
import { currentTime } from '@/lib/dates'
import { PERIOD_LABELS, PERIODS, periodFromTime } from '@/lib/periods'
import { compareTasks } from '@/lib/tasks'
import { useRecurringTasks, useTaskTypes } from '@/store'
import type { RecurringTask } from '@/types'

interface FormState {
  key: number
  open: boolean
  rule?: RecurringTask
}

/** Ajustes → Tasks recorrentes: everything that repeats, in one place. */
export function RecurringPage() {
  const rules = useRecurringTasks()
  const types = useTaskTypes()
  const typeMap = useMemo(() => new Map(types.map((t) => [t.id, t])), [types])

  // Active ones by period (same order as the day list); paused ones at the end.
  const sections = useMemo(() => {
    const sorted = [...rules].sort(compareTasks)
    const active = sorted.filter((r) => !r.paused)
    return [
      ...PERIODS.map((p) => ({
        key: p,
        title: PERIOD_LABELS[p],
        icon: PERIOD_ICONS[p],
        rules: active.filter((r) => r.period === p),
      })),
      { key: 'paused', title: 'Pausadas', icon: undefined, rules: sorted.filter((r) => r.paused) },
    ].filter((s) => s.rules.length > 0)
  }, [rules])

  const [form, setForm] = useState<FormState>({ key: 0, open: false })
  const openNew = () => setForm((f) => ({ key: f.key + 1, open: true }))
  const openEdit = (rule: RecurringTask) => setForm((f) => ({ key: f.key + 1, open: true, rule }))

  useHotkeys({ n: openNew })

  const newButton = (
    <>
      <div className="md:hidden">
        <IconButton icon={Plus} label="Nova recorrente" variant="primary" onClick={openNew} />
      </div>
      <div className="hidden md:block">
        <Button variant="primary" size="sm" icon={Plus} onClick={openNew} title="Nova recorrente (N)">
          Nova recorrente
        </Button>
      </div>
    </>
  )

  return (
    <Page title="Recorrentes" back={{ to: '/ajustes', label: 'Ajustes' }} actions={rules.length > 0 && newButton}>
      {rules.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="Nenhuma task recorrente"
          description="Crie tasks que se repetem todo dia ou em alguns dias da semana. Elas entram sozinhas na sua lista."
          action={
            <Button variant="primary" icon={Plus} onClick={openNew}>
              Nova recorrente
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          <p className="-mt-3 px-1 text-subhead text-text-secondary">
            Entram sozinhas na sua lista nos dias escolhidos. Excluir uma delas na lista do dia tira só daquele dia.
          </p>
          {sections.map((section) => (
            <section key={section.key} aria-labelledby={`recurring-${section.key}`}>
              <SectionHeader
                id={`recurring-${section.key}`}
                title={section.title}
                icon={section.icon}
                count={section.rules.length}
              />
              <ul className="mt-1 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                {section.rules.map((rule) => (
                  <RecurringRow
                    key={rule.id}
                    rule={rule}
                    type={rule.typeId ? typeMap.get(rule.typeId) : undefined}
                    onOpen={openEdit}
                    onTogglePaused={toggleRecurringPaused}
                    onDelete={deleteRecurringWithUndo}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <RecurringFormSheet
        key={form.key}
        open={form.open}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        rule={form.rule}
        defaults={{ period: periodFromTime(currentTime()) }}
        types={types}
        onSubmit={(input, rule) => saveRecurring(input, rule)}
        onTogglePaused={toggleRecurringPaused}
        onDelete={deleteRecurringWithUndo}
      />
    </Page>
  )
}
