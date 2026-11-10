import { useRef, useState, type ReactNode } from 'react'
import { Inbox, Moon, Plus, Sun, Sunset, Trash2 } from 'lucide-react'
import { Page } from '@/components/layout/Page'
import {
  Button,
  Card,
  Checkbox,
  Chip,
  EmptyState,
  IconButton,
  ProgressBar,
  SectionHeader,
  SegmentedControl,
  Sheet,
  TextField,
  showToast,
} from '@/components/ui'

/** Dev-only showcase of the design system components (route /ui). */
export default function UiPlayground() {
  const [items, setItems] = useState([
    { id: 1, title: 'Academia', done: true },
    { id: 2, title: 'Ler 20 páginas', done: false },
    { id: 3, title: 'Responder e-mails', done: false },
  ])
  const done = items.filter((i) => i.done).length
  const [type, setType] = useState('todos')
  const [period, setPeriod] = useState<'morning' | 'afternoon' | 'evening'>('morning')
  const [range, setRange] = useState<'7d' | '30d' | 'month'>('7d')
  const [sheetOpen, setSheetOpen] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)

  const types = [
    { id: 'pessoal', name: 'Pessoal', color: 'var(--color-type-salvia)' },
    { id: 'faculdade', name: 'Faculdade', color: 'var(--color-type-azul)' },
    { id: 'trabalho', name: 'Trabalho', color: 'var(--color-type-terracota)' },
  ]

  return (
    <Page title="Componentes">
      <div className="flex flex-col gap-10">
        <Section title="Botões">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primário</Button>
            <Button variant="secondary">Secundário</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger" icon={Trash2}>
              Excluir
            </Button>
            <Button variant="secondary" size="sm">
              Hoje
            </Button>
            <Button variant="primary" disabled>
              Desabilitado
            </Button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <IconButton icon={Sun} label="Ghost" />
            <IconButton icon={Trash2} label="Muted" variant="muted" />
            <IconButton icon={Moon} label="Secundário" variant="secondary" />
            <IconButton icon={Plus} label="Nova task" variant="primary" size="lg" />
          </div>
        </Section>

        <Section title="Lista com checkbox">
          <ProgressBar value={done / items.length} label="Progresso do dia" />
          <p className="mt-2 mb-4 text-footnote text-text-secondary">
            {done} de {items.length} · {Math.round((done / items.length) * 100)}%
          </p>
          <SectionHeader title="Manhã" icon={Sun} count={`${done}/${items.length}`} />
          <ul className="mt-1">
            {items.map((item) => (
              <li key={item.id} className="flex min-h-12 items-center gap-3 border-b border-border px-1 last:border-b-0">
                <Checkbox
                  checked={item.done}
                  label={item.title}
                  onChange={(checked) =>
                    setItems((all) => all.map((i) => (i.id === item.id ? { ...i, done: checked } : i)))
                  }
                />
                <span
                  className={
                    item.done
                      ? 'text-body text-text line-through decoration-text-muted opacity-50 transition-opacity duration-200'
                      : 'text-body transition-opacity duration-200'
                  }
                >
                  {item.title}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <SectionHeader title="Tarde" icon={Sunset} count="0" />
            <EmptyState size="sm" title="Nada planejado para a tarde." />
          </div>
        </Section>

        <Section title="Chips">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1">
            <Chip selected={type === 'todos'} onClick={() => setType('todos')}>
              Todos
            </Chip>
            {types.map((t) => (
              <Chip key={t.id} color={t.color} selected={type === t.id} onClick={() => setType(t.id)}>
                {t.name}
              </Chip>
            ))}
          </div>
        </Section>

        <Section title="Controle segmentado">
          <div className="flex flex-col gap-3">
            <SegmentedControl
              label="Período"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'morning', label: 'Manhã', icon: Sun },
                { value: 'afternoon', label: 'Tarde', icon: Sunset },
                { value: 'evening', label: 'Noite', icon: Moon },
              ]}
            />
            <SegmentedControl
              label="Intervalo"
              value={range}
              onChange={setRange}
              options={[
                { value: '7d', label: '7 dias' },
                { value: '30d', label: '30 dias' },
                { value: 'month', label: 'Mês atual' },
              ]}
            />
          </div>
        </Section>

        <Section title="Cards">
          <div className="grid grid-cols-2 gap-3">
            <Card>
              <p className="text-footnote text-text-secondary">Média</p>
              <p className="mt-1 text-stat font-bold tabular-nums">72%</p>
            </Card>
            <Card>
              <p className="text-footnote text-text-secondary">Sequência</p>
              <p className="mt-1 text-stat font-bold tabular-nums">
                4 <span className="text-callout font-medium text-text-secondary">dias</span>
              </p>
            </Card>
          </div>
        </Section>

        <Section title="Campos">
          <div className="flex flex-col gap-4">
            <TextField label="Título" placeholder="O que você vai fazer?" />
            <TextField label="Horário" type="time" hint="Opcional" />
          </div>
        </Section>

        <Section title="Estado vazio">
          <Card padding="none">
            <EmptyState
              icon={Inbox}
              title="Nenhuma task hoje"
              description="Toque em + para planejar o seu dia."
              action={<Button variant="primary" icon={Plus}>Nova task</Button>}
            />
          </Card>
        </Section>

        <Section title="Sheet e Toast">
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => setSheetOpen(true)}>
              Abrir sheet
            </Button>
            <Button
              onClick={() =>
                showToast({
                  message: 'Task excluída',
                  action: { label: 'Desfazer', onClick: () => showToast({ message: 'Restaurada' }) },
                })
              }
            >
              Mostrar toast
            </Button>
          </div>
        </Section>
      </div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Nova task"
        initialFocusRef={titleRef}
        headerAction={
          <Button variant="ghost" onClick={() => setSheetOpen(false)}>
            Salvar
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <TextField ref={titleRef} label="Título" placeholder="O que você vai fazer?" />
          <SegmentedControl
            label="Período"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'morning', label: 'Manhã' },
              { value: 'afternoon', label: 'Tarde' },
              { value: 'evening', label: 'Noite' },
            ]}
          />
        </div>
      </Sheet>
    </Page>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-title font-semibold">{title}</h2>
      {children}
    </section>
  )
}
