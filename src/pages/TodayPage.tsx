import { useMemo, useState } from 'react'
import { CalendarCheck, Plus } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { Page } from '@/components/layout/Page'
import { RecurringFormSheet } from '@/components/recurring/RecurringFormSheet'
import {
  deleteRecurringWithUndo,
  saveRecurring,
  toastRecurringCreated,
  toggleRecurringPaused,
} from '@/components/recurring/recurringActions'
import { DayHeader } from '@/components/tasks/DayHeader'
import { PeriodSection } from '@/components/tasks/PeriodSection'
import { TaskFormSheet, type TaskFormDefaults } from '@/components/tasks/TaskFormSheet'
import { Button, Chip, EmptyState, IconButton, ProgressBar, showToast } from '@/components/ui'
import { useHotkeys } from '@/hooks/useHotkeys'
import { useToday } from '@/hooks/useToday'
import { currentTime, formatShortDate, isValidDateKey, shiftDateKey } from '@/lib/dates'
import { PERIODS, periodFromTime } from '@/lib/periods'
import { previewInstances } from '@/lib/recurring'
import { groupByPeriod, progressOf, toPercent } from '@/lib/tasks'
import { typeColorValue } from '@/lib/typeColors'
import { dataActions, useRecurringTasks, useTasksForDate, useTaskTypes, type TaskInput } from '@/store'
import { useUiStore } from '@/store/uiStore'
import type { RecurringTask, Task, Weekday } from '@/types'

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

interface RuleFormState {
  key: number
  open: boolean
  rule?: RecurringTask
}

/** Time for one sheet to slide away before the next one opens. */
const SHEET_SWAP_MS = 250

function DayView({ date, today }: { date: string; today: string }) {
  const navigate = useNavigate()
  const stored = useTasksForDate(date)
  const rules = useRecurringTasks()
  const types = useTaskTypes()

  // Future days: recurring tasks show as previews, saved only when touched.
  const previews = useMemo(
    () => (date > today ? previewInstances(rules, stored, date) : []),
    [rules, stored, date, today],
  )
  const tasks = useMemo(() => (previews.length > 0 ? [...stored, ...previews] : stored), [stored, previews])
  const ruleMap = useMemo(() => new Map(rules.map((r) => [r.id, r])), [rules])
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

  const [ruleForm, setRuleForm] = useState<RuleFormState>({ key: 0, open: false })
  const closeRuleForm = () => setRuleForm((f) => ({ ...f, open: false }))
  function editRecurringFromTask(rule: RecurringTask) {
    closeForm()
    // After the task sheet slides away, so focus goes back to the list first.
    setTimeout(() => setRuleForm((f) => ({ key: f.key + 1, open: true, rule })), SHEET_SWAP_MS)
  }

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

  /** A previewed (future) instance is saved before it can be changed. */
  function realize(task: Task): Task {
    if (!task.recurringId || !previews.some((p) => p.id === task.id)) return task
    return dataActions.materializeInstance(task.recurringId, task.date, task.id) ?? task
  }

  const manageRecurring = { label: 'Gerenciar', onClick: () => navigate('/ajustes/recorrentes') }

  function handleToggle(task: Task, completed: boolean) {
    dataActions.setTaskCompleted(realize(task).id, completed)
  }

  function handleDelete(task: Task) {
    const removed = dataActions.deleteTask(realize(task).id)
    if (!removed) return
    showToast({
      // A recurring task's instance leaves this day only.
      message: removed.recurringId ? 'Task removida deste dia' : 'Task excluída',
      action: { label: 'Desfazer', onClick: () => dataActions.restoreTask(removed) },
    })
  }

  function handleSubmit(input: TaskInput, task: Task | undefined, repeat: Weekday[] | null) {
    if (repeat) {
      if (task) {
        const real = realize(task)
        dataActions.updateTask(real.id, input)
        dataActions.makeTaskRecurring(real.id, repeat)
      } else {
        dataActions.addRecurring({ ...input, weekdays: repeat }, input.date)
      }
      toastRecurringCreated(repeat, manageRecurring)
      return
    }

    if (task) dataActions.updateTask(realize(task).id, input)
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
        recurring={form.task?.recurringId ? ruleMap.get(form.task.recurringId) : undefined}
        defaults={formDefaults}
        types={types}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
        onEditRecurring={editRecurringFromTask}
      />

      <RecurringFormSheet
        key={`rule-${ruleForm.key}`}
        open={ruleForm.open}
        onClose={closeRuleForm}
        rule={ruleForm.rule}
        defaults={formDefaults}
        types={types}
        onSubmit={(input, rule) => saveRecurring(input, rule, manageRecurring)}
        onTogglePaused={toggleRecurringPaused}
        onDelete={deleteRecurringWithUndo}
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
