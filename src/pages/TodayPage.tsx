import { useMemo, useState } from 'react'
import { CalendarCheck, Plus } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { Page } from '@/components/layout/Page'
import { DayHeader } from '@/components/tasks/DayHeader'
import { PeriodSection } from '@/components/tasks/PeriodSection'
import { TaskFormSheet, type TaskFormDefaults } from '@/components/tasks/TaskFormSheet'
import { Button, Chip, EmptyState, IconButton, ProgressBar, showToast } from '@/components/ui'
import { useHotkeys } from '@/hooks/useHotkeys'
import { useToday } from '@/hooks/useToday'
import { currentTime, formatShortDate, isValidDateKey, shiftDateKey } from '@/lib/dates'
import { PERIODS, periodFromTime } from '@/lib/periods'
import { groupByPeriod, progressOf, toPercent } from '@/lib/tasks'
import { typeColorValue } from '@/lib/typeColors'
import { dataActions, useTasksForDate, useTaskTypes, type TaskInput } from '@/store'
import { useUiStore } from '@/store/uiStore'
import type { Task } from '@/types'

export function TodayPage() {
  const { date: param } = useParams()
  const today = useToday()
  if (param !== undefined && !isValidDateKey(param)) return <Navigate to="/" replace />
  return <DayView date={param ?? today} today={today} />
}

interface FormState {
  /** Incremented on every open → fresh form state. */
  key: number
  open: boolean
  task?: Task
}

function DayView({ date, today }: { date: string; today: string }) {
  const navigate = useNavigate()
  const tasks = useTasksForDate(date)
  const types = useTaskTypes()
  const typeFilter = useUiStore((s) => s.typeFilter)
  const setTypeFilter = useUiStore((s) => s.setTypeFilter)

  const typeMap = useMemo(() => new Map(types.map((t) => [t.id, t])), [types])
  const activeType = typeFilter ? typeMap.get(typeFilter) : undefined
  const visible = useMemo(
    () => (activeType ? tasks.filter((t) => t.typeId === activeType.id) : tasks),
    [tasks, activeType],
  )
  const groups = useMemo(() => groupByPeriod(visible), [visible])
  const progress = progressOf(visible)
  const isToday = date === today

  const [form, setForm] = useState<FormState>({ key: 0, open: false })
  const openNew = () => setForm((f) => ({ key: f.key + 1, open: true }))
  const openEdit = (task: Task) => setForm((f) => ({ key: f.key + 1, open: true, task }))
  const closeForm = () => setForm((f) => ({ ...f, open: false }))

  const formDefaults: TaskFormDefaults = {
    date,
    period: isToday ? periodFromTime(currentTime()) : 'morning',
    typeId: activeType?.id,
  }

  const goTo = (key: string) => navigate(key === today ? '/' : `/dia/${key}`, { replace: true })
  const goPrev = () => goTo(shiftDateKey(date, -1))
  const goNext = () => goTo(shiftDateKey(date, 1))
  const goToday = () => goTo(today)

  useHotkeys({ n: openNew, ArrowLeft: goPrev, ArrowRight: goNext, t: goToday })

  function handleToggle(task: Task, completed: boolean) {
    dataActions.setTaskCompleted(task.id, completed)
  }

  function handleDelete(task: Task) {
    const removed = dataActions.deleteTask(task.id)
    if (!removed) return
    showToast({
      message: 'Task excluída',
      action: { label: 'Desfazer', onClick: () => dataActions.restoreTask(removed) },
    })
  }

  function handleSubmit(input: TaskInput, task?: Task) {
    if (task) dataActions.updateTask(task.id, input)
    else dataActions.addTask(input)

    // Saved to another day: tell the user where it went.
    if (input.date !== date) {
      showToast({
        message: `Task ${task ? 'movida' : 'adicionada'} para ${formatShortDate(input.date)}`,
        action: { label: 'Ver', onClick: () => goTo(input.date) },
      })
    }
  }

  return (
    <Page>
      <DayHeader
        date={date}
        isToday={isToday}
        onPrev={goPrev}
        onNext={goNext}
        onToday={goToday}
        onNew={openNew}
      />

      {/* Keyed by date: a short fade when switching days. */}
      <div key={date} className="animate-fade-in">
        {tasks.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title={isToday ? 'Seu dia está livre' : 'Nada planejado'}
            description={isToday ? 'Adicione o que você quer fazer hoje.' : 'Nenhuma task para este dia.'}
            action={
              <Button variant="primary" icon={Plus} onClick={openNew}>
                Nova task
              </Button>
            }
          />
        ) : (
          <>
            {progress.ratio !== null && (
              <div className="mb-5">
                <ProgressBar value={progress.ratio} label="Progresso do dia" />
                <p className="mt-2 text-footnote text-text-secondary tabular-nums">
                  {activeType && `${activeType.name} · `}
                  {progress.done} de {progress.total} · {toPercent(progress.ratio)}%
                </p>
              </div>
            )}

            {types.length > 0 && (
              <div
                role="group"
                aria-label="Filtrar por tipo"
                className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden"
              >
                <Chip selected={!activeType} onClick={() => setTypeFilter(null)}>
                  Todos
                </Chip>
                {types.map((t) => (
                  <Chip
                    key={t.id}
                    color={typeColorValue(t.color)}
                    selected={activeType?.id === t.id}
                    onClick={() => setTypeFilter(activeType?.id === t.id ? null : t.id)}
                  >
                    {t.name}
                  </Chip>
                ))}
              </div>
            )}

            {visible.length === 0 && activeType ? (
              <EmptyState size="sm" title={`Nenhuma task de ${activeType.name} neste dia.`} />
            ) : (
              <div className="flex flex-col gap-6">
                {PERIODS.map((period) => (
                  <PeriodSection
                    key={period}
                    period={period}
                    tasks={groups[period]}
                    typeMap={typeMap}
                    onToggle={handleToggle}
                    onOpen={openEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <p className="mt-12 hidden text-caption text-text-muted pointer-fine:md:block">
        Atalhos: <Kbd>N</Kbd> nova task · <Kbd>←</Kbd> <Kbd>→</Kbd> trocar de dia · <Kbd>T</Kbd> hoje
      </p>

      {/* Room for the floating button on mobile. */}
      <div className="h-20 md:hidden" aria-hidden />

      <div className="fixed right-[calc(1rem+var(--safe-right))] bottom-[calc(var(--tabbar-height)+var(--safe-bottom)+1rem)] z-20 md:hidden">
        <IconButton
          icon={Plus}
          label="Nova task"
          variant="primary"
          size="lg"
          className="shadow-[0_6px_20px_rgb(107_79_54/0.35)]"
          onClick={openNew}
        />
      </div>

      <TaskFormSheet
        key={form.key}
        open={form.open}
        onClose={closeForm}
        task={form.task}
        defaults={formDefaults}
        types={types}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Page>
  )
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded-md border border-border bg-surface px-1.5 py-0.5 font-sans text-caption text-text-secondary">
      {children}
    </kbd>
  )
}
