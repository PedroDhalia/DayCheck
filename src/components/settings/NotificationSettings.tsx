import { useId, useRef, useState } from 'react'
import { BellOff, BellRing, ChevronsUpDown, Clock, Send } from 'lucide-react'
import { ListGroup, ListRow, showToast } from '@/components/ui'
import { formatLead, LEAD_OPTIONS, PERIOD_NOTIFY_TIMES } from '@/lib/notifications'
import {
  notificationPermission,
  pushSupport,
  sendTestNotification,
  subscribeToPush,
  syncNotifications,
  unsubscribeFromPush,
} from '@/services/push'
import { useNotificationStore } from '@/store/notificationStore'

const leadLabel = (minutes: number) => (minutes === 0 ? 'Só na hora' : `${formatLead(minutes)} antes`)

const periodTimes = `manhã ${PERIOD_NOTIFY_TIMES.morning}, tarde ${PERIOD_NOTIFY_TIMES.afternoon}, noite ${PERIOD_NOTIFY_TIMES.evening}`

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Algo deu errado.')

/** Ajustes → Notificações: turn on, early warning, test, turn off. */
export function NotificationSettings() {
  const [support] = useState(pushSupport)
  const enabled = useNotificationStore((s) => s.enabled)
  const leadMinutes = useNotificationStore((s) => s.leadMinutes)
  const lastSync = useNotificationStore((s) => s.lastSync)
  const syncError = useNotificationStore((s) => s.syncError)
  const setLeadMinutes = useNotificationStore((s) => s.setLeadMinutes)
  const busy = useRef(false)

  async function run(action: () => Promise<void>) {
    if (busy.current) return
    busy.current = true
    try {
      await action()
    } catch (error) {
      showToast({ message: errorMessage(error) })
    } finally {
      busy.current = false
    }
  }

  // subscribeToPush must be the first await: iOS only asks inside the tap.
  const enable = () =>
    run(async () => {
      await subscribeToPush()
      useNotificationStore.getState().setEnabled(true)
      await syncNotifications({ force: true })
      showToast({ message: 'Notificações ativadas' })
    })

  const test = () =>
    run(async () => {
      if (!lastSync) await syncNotifications({ force: true })
      await sendTestNotification()
      showToast({ message: 'Notificação de teste enviada' })
    })

  const disable = () =>
    run(async () => {
      await unsubscribeFromPush()
      showToast({ message: 'Notificações desativadas' })
    })

  if (support !== 'supported') {
    return (
      <ListGroup title="Notificações">
        <li className="px-4 py-3 text-subhead text-text-secondary">
          {support === 'needs-install'
            ? 'Para receber avisos no iPhone, adicione o DayCheck à Tela de Início (Compartilhar → Adicionar à Tela de Início) e abra o app por lá. Requer iOS 16.4 ou mais novo.'
            : 'Este navegador não oferece notificações.'}
        </li>
      </ListGroup>
    )
  }

  if (!enabled) {
    const denied = notificationPermission() === 'denied'
    return (
      <ListGroup
        title="Notificações"
        footer={
          syncError ??
          (denied
            ? 'As notificações estão bloqueadas para o DayCheck. Libere em Ajustes do iPhone → Notificações → DayCheck e toque em Ativar.'
            : 'Receba um aviso na hora de cada task, mesmo com o app fechado.')
        }
      >
        <ListRow icon={BellRing} tone="primary" label="Ativar notificações" onClick={enable} />
      </ListGroup>
    )
  }

  const status = syncError
    ? `Não foi possível atualizar os avisos: ${syncError}`
    : lastSync
      ? `Avisos atualizados às ${new Date(lastSync.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`
      : 'Atualizando os avisos…'

  return (
    <ListGroup
      title="Notificações"
      footer={
        <>
          Você recebe um aviso na hora de cada task. As sem horário avisam no turno: {periodTimes}. {status}
          <span className="mt-1 block">
            Para isso, o título e o horário das tasks das próximas 3 semanas ficam guardados no servidor do DayCheck.
          </span>
        </>
      }
    >
      <LeadRow value={leadMinutes} onChange={setLeadMinutes} />
      <ListRow icon={Send} label="Enviar notificação de teste" onClick={test} />
      <ListRow icon={BellOff} label="Desativar notificações" onClick={disable} />
    </ListGroup>
  )
}

/** "Avisar antes" with a native picker (the iOS wheel). */
function LeadRow({ value, onChange }: { value: number; onChange: (minutes: number) => void }) {
  const id = useId()
  return (
    <li className="relative flex min-h-12 items-center gap-3 px-4 py-2 transition-colors duration-150 focus-within:bg-background/70 hover:bg-background/70">
      <Clock size={19} strokeWidth={1.9} className="shrink-0 text-text-secondary" aria-hidden />
      <label htmlFor={id} className="min-w-0 flex-1 truncate text-body">
        Avisar antes
      </label>
      <span className="shrink-0 text-subhead text-text-muted" aria-hidden>
        {leadLabel(value)}
      </span>
      <ChevronsUpDown size={16} className="-mr-1 shrink-0 text-text-muted" aria-hidden />
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 size-full cursor-pointer appearance-none text-body opacity-0"
      >
        {LEAD_OPTIONS.map((minutes) => (
          <option key={minutes} value={minutes}>
            {leadLabel(minutes)}
          </option>
        ))}
      </select>
    </li>
  )
}
