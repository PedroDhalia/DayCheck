import { showToast, type ToastAction } from '@/components/ui'
import { describeRepeat } from '@/lib/recurring'
import { dataActions, type RecurringInput } from '@/store'
import type { RecurringTask, Weekday } from '@/types'

/** Recurring-task actions with their feedback (toasts, undo), shared by the screens. */

export function toastRecurringCreated(weekdays: Weekday[], action?: ToastAction) {
  showToast({ message: `Recorrente criada: ${describeRepeat(weekdays).toLowerCase()}`, action })
}

export function saveRecurring(input: RecurringInput, rule?: RecurringTask, onCreatedAction?: ToastAction) {
  if (rule) {
    dataActions.updateRecurring(rule.id, input)
    return
  }
  dataActions.addRecurring(input)
  toastRecurringCreated(input.weekdays, onCreatedAction)
}

export function toggleRecurringPaused(rule: RecurringTask) {
  const paused = !rule.paused
  dataActions.setRecurringPaused(rule.id, paused)
  showToast({
    message: paused ? `"${rule.title}" pausada` : `"${rule.title}" retomada`,
    action: { label: 'Desfazer', onClick: () => dataActions.setRecurringPaused(rule.id, !paused) },
  })
}

export function deleteRecurringWithUndo(rule: RecurringTask) {
  const removal = dataActions.deleteRecurring(rule.id)
  if (!removal) return
  showToast({
    message: 'Recorrente excluída',
    action: { label: 'Desfazer', onClick: () => dataActions.restoreRecurring(removal) },
  })
}
