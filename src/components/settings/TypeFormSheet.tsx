import { useId, useRef, useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { Button, Sheet, TextField } from '@/components/ui'
import { pluralize } from '@/lib/format'
import { TYPE_COLORS } from '@/lib/typeColors'
import type { TypeInput } from '@/store'
import type { TaskType } from '@/types'
import { ColorSwatches } from './ColorSwatches'

interface TypeFormSheetProps {
  open: boolean
  onClose: () => void
  /** Type being edited; undefined creates a new one. */
  type?: TaskType
  /** Colors already used by other types (new types start with an unused one). */
  usedColors: string[]
  /** How many tasks use this type (shown before deleting). */
  taskCount: number
  onSubmit: (input: TypeInput, type?: TaskType) => void
  onDelete: (type: TaskType) => void
}

/** Create/edit a task type. Mount with a fresh `key` on each open. */
export function TypeFormSheet({ open, onClose, type, usedColors, taskCount, onSubmit, onDelete }: TypeFormSheetProps) {
  const formId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(type?.name ?? '')
  const [color, setColor] = useState(
    () => type?.color ?? TYPE_COLORS.find((c) => !usedColors.includes(c.key))?.key ?? TYPE_COLORS[0].key,
  )
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const canSave = name.trim().length > 0

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!canSave) {
      nameRef.current?.focus()
      return
    }
    onSubmit({ name, color }, type)
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={type ? 'Editar tipo' : 'Novo tipo'}
      initialFocusRef={type ? undefined : nameRef}
      headerAction={
        <Button type="submit" form={formId} variant="ghost" disabled={!canSave}>
          {type ? 'Salvar' : 'Criar'}
        </Button>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-6">
        <TextField
          ref={nameRef}
          label="Nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Academia"
          maxLength={30}
          autoComplete="off"
          autoCapitalize="sentences"
          enterKeyHint="done"
        />

        <div className="flex flex-col gap-2">
          <p className="px-1 text-footnote font-medium text-text-secondary">Cor</p>
          <ColorSwatches value={color} onChange={setColor} />
        </div>

        {type &&
          (confirmingDelete ? (
            <div className="rounded-xl border border-danger/30 bg-danger/5 p-4">
              <p className="text-subhead text-text">
                {taskCount > 0
                  ? `${pluralize(taskCount, 'task ficará', 'tasks ficarão')} sem tipo. Nenhuma task será apagada.`
                  : 'Nenhuma task usa este tipo.'}
              </p>
              <div className="mt-3 flex gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    onClose()
                    onDelete(type)
                  }}
                >
                  Excluir tipo
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
                  Manter
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="danger-ghost"
              icon={Trash2}
              className="-ml-2 self-start"
              onClick={() => setConfirmingDelete(true)}
            >
              Excluir tipo
            </Button>
          ))}
      </form>
    </Sheet>
  )
}
