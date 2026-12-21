import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Download, Plus, Repeat, Trash2, Upload } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Page } from '@/components/layout/Page'
import { NotificationSettings } from '@/components/settings/NotificationSettings'
import { TypeFormSheet } from '@/components/settings/TypeFormSheet'
import { ConfirmSheet, ListGroup, ListRow, showToast } from '@/components/ui'
import { backupFileName, createBackup, parseBackup } from '@/lib/backup'
import { saveJsonFile } from '@/lib/files'
import { pluralize } from '@/lib/format'
import { typeColorValue } from '@/lib/typeColors'
import { dataActions, useAllTasks, useRecurringTasks, useTaskTypes, type TypeInput } from '@/store'
import type { DataSnapshot, TaskType } from '@/types'

interface TypeFormState {
  key: number
  open: boolean
  type?: TaskType
}

interface ImportState {
  open: boolean
  data?: DataSnapshot
  skipped: number
}

/** "10 tasks e 3 tipos" / "10 tasks, 3 tipos e 2 recorrentes" */
function describeData(data: DataSnapshot): string {
  const parts = [pluralize(data.tasks.length, 'task', 'tasks'), pluralize(data.types.length, 'tipo', 'tipos')]
  if (data.recurring.length > 0) parts.push(pluralize(data.recurring.length, 'recorrente', 'recorrentes'))
  return `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`
}

export function SettingsPage() {
  const navigate = useNavigate()
  const types = useTaskTypes()
  const tasks = useAllTasks()
  const recurring = useRecurringTasks()
  const countByType = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of tasks) if (t.typeId) counts.set(t.typeId, (counts.get(t.typeId) ?? 0) + 1)
    return counts
  }, [tasks])

  const [typeForm, setTypeForm] = useState<TypeFormState>({ key: 0, open: false })
  const [importState, setImportState] = useState<ImportState>({ open: false, skipped: 0 })
  const [resetOpen, setResetOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const editingType = typeForm.type

  function handleTypeSubmit(input: TypeInput, type?: TaskType) {
    if (type) dataActions.updateType(type.id, input)
    else dataActions.addType(input)
  }

  function handleTypeDelete(type: TaskType) {
    dataActions.deleteType(type.id)
    showToast({ message: `Tipo "${type.name}" excluído` })
  }

  async function handleExport() {
    const result = await saveJsonFile(backupFileName(), createBackup(dataActions.snapshot()))
    if (result === 'downloaded') showToast({ message: 'Backup exportado' })
  }

  async function handleFileChosen(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow choosing the same file again
    if (!file) return
    const result = parseBackup(await file.text())
    if (!result.ok) {
      showToast({ message: result.error })
      return
    }
    setImportState({ open: true, data: result.data, skipped: result.skipped })
  }

  function confirmImport() {
    if (importState.data) dataActions.replaceAll(importState.data)
    setImportState((s) => ({ ...s, open: false }))
    showToast({ message: 'Backup importado' })
  }

  function confirmReset() {
    dataActions.resetAll()
    setResetOpen(false)
    showToast({ message: 'Todos os dados foram apagados' })
  }

  return (
    <Page title="Ajustes">
      <div className="flex flex-col gap-8">
        <ListGroup title="Rotina" footer="Tasks que entram sozinhas na sua lista todo dia ou em alguns dias da semana.">
          <ListRow
            icon={Repeat}
            label="Tasks recorrentes"
            detail={recurring.length > 0 ? recurring.length : undefined}
            chevron
            onClick={() => navigate('/ajustes/recorrentes')}
          />
        </ListGroup>

        <NotificationSettings />

        <ListGroup title="Tipos de task">
          {types.map((type) => (
            <ListRow
              key={type.id}
              leading={
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: typeColorValue(type.color) }}
                  aria-hidden
                />
              }
              label={type.name}
              detail={pluralize(countByType.get(type.id) ?? 0, 'task', 'tasks')}
              chevron
              onClick={() => setTypeForm((f) => ({ key: f.key + 1, open: true, type }))}
            />
          ))}
          <ListRow
            icon={Plus}
            tone="primary"
            label="Novo tipo"
            onClick={() => setTypeForm((f) => ({ key: f.key + 1, open: true }))}
          />
        </ListGroup>

        <ListGroup
          title="Backup"
          footer="Seus dados ficam salvos só neste dispositivo. Exporte um backup de vez em quando."
        >
          <ListRow icon={Download} label="Exportar dados" detail="JSON" onClick={handleExport} />
          <ListRow icon={Upload} label="Importar backup" onClick={() => fileInputRef.current?.click()} />
        </ListGroup>

        <ListGroup>
          <ListRow icon={Trash2} tone="danger" label="Apagar todos os dados" onClick={() => setResetOpen(true)} />
        </ListGroup>

        <p className="text-center text-caption text-text-muted">DayCheck {__APP_VERSION__}</p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={handleFileChosen}
      />

      <TypeFormSheet
        key={typeForm.key}
        open={typeForm.open}
        onClose={() => setTypeForm((f) => ({ ...f, open: false }))}
        type={editingType}
        usedColors={types.filter((t) => t.id !== editingType?.id).map((t) => t.color)}
        taskCount={editingType ? (countByType.get(editingType.id) ?? 0) : 0}
        onSubmit={handleTypeSubmit}
        onDelete={handleTypeDelete}
      />

      <ConfirmSheet
        open={importState.open}
        title="Importar backup"
        confirmLabel="Substituir meus dados"
        destructive
        onCancel={() => setImportState((s) => ({ ...s, open: false }))}
        onConfirm={confirmImport}
        message={
          importState.data && (
            <>
              <p>O backup tem {describeData(importState.data)}.</p>
              <p className="mt-2">
                Isso vai substituir todos os dados atuais deste dispositivo (
                {pluralize(tasks.length, 'task', 'tasks')}).
              </p>
              {importState.skipped > 0 && (
                <p className="mt-2 text-subhead text-text-muted">
                  {pluralize(importState.skipped, 'item inválido será ignorado', 'itens inválidos serão ignorados')}.
                </p>
              )}
            </>
          )
        }
      />

      <ConfirmSheet
        open={resetOpen}
        title="Apagar tudo"
        confirmLabel="Apagar todos os dados"
        destructive
        onCancel={() => setResetOpen(false)}
        onConfirm={confirmReset}
        message={
          <p>
            {recurring.length > 0
              ? `Todas as ${pluralize(tasks.length, 'task', 'tasks')} e ${pluralize(recurring.length, 'recorrente', 'recorrentes')} serão apagadas`
              : `Todas as ${pluralize(tasks.length, 'task', 'tasks')} serão apagadas`}{' '}
            e os tipos voltarão ao padrão. Essa ação não pode ser desfeita.
          </p>
        }
      />
    </Page>
  )
}
