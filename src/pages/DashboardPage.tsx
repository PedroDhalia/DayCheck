import { useMemo, type ReactNode } from 'react'
import { ChartColumn } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { DailyBarChart } from '@/components/dashboard/DailyBarChart'
import { MeterList, type MeterItem } from '@/components/dashboard/MeterList'
import { StatTile } from '@/components/dashboard/StatTile'
import { Page } from '@/components/layout/Page'
import { PERIOD_ICONS } from '@/components/tasks/periodIcons'
import { Card, EmptyState, SegmentedControl } from '@/components/ui'
import { useToday } from '@/hooks/useToday'
import { pluralize } from '@/lib/format'
import { PERIOD_LABELS, PERIODS } from '@/lib/periods'
import { computeDashboard, computeStreaks, rangeDays, type RangeKind } from '@/lib/stats'
import { toPercent } from '@/lib/tasks'
import { typeColorValue } from '@/lib/typeColors'
import { useAllTasks, useTaskTypes } from '@/store'
import type { Period } from '@/types'

const RANGE_OPTIONS: { value: RangeKind; label: string }[] = [
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: 'month', label: 'Mês atual' },
]

const BEST_PERIOD_TEXT: Record<Period, string> = {
  morning: 'Você rende mais de manhã',
  afternoon: 'Você rende mais à tarde',
  evening: 'Você rende mais à noite',
}

function isRange(value: string | null): value is RangeKind {
  return RANGE_OPTIONS.some((o) => o.value === value)
}

export function DashboardPage() {
  const [params, setParams] = useSearchParams()
  const rangeParam = params.get('periodo')
  const range: RangeKind = isRange(rangeParam) ? rangeParam : '7d'

  const tasks = useAllTasks()
  const types = useTaskTypes()
  const today = useToday()

  const stats = useMemo(
    () => computeDashboard(tasks, rangeDays(range, today), types.map((t) => t.id)),
    [tasks, types, range, today],
  )
  const streaks = useMemo(() => computeStreaks(tasks, today), [tasks, today])

  const typeItems: MeterItem[] = stats.byType.map((stat) => {
    const type = stat.typeId ? types.find((t) => t.id === stat.typeId) : undefined
    const color = type ? typeColorValue(type.color) : 'var(--color-text-muted)'
    return {
      key: stat.typeId ?? 'none',
      label: type?.name ?? 'Sem tipo',
      leading: <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden />,
      progress: stat,
      color,
    }
  })

  // Emphasis: the best period in the accent, the others in gray.
  const periodItems: MeterItem[] = PERIODS.map((period) => {
    const Icon = PERIOD_ICONS[period]
    const emphasized = stats.bestPeriod === null || stats.bestPeriod === period
    return {
      key: period,
      label: PERIOD_LABELS[period],
      leading: <Icon size={15} strokeWidth={2} className="shrink-0 text-text-muted" aria-hidden />,
      progress: stats.byPeriod[period],
      color: emphasized ? 'var(--color-primary)' : 'var(--color-text-muted)',
    }
  })

  return (
    <Page title="Dashboard" width="wide">
      <SegmentedControl
        label="Período de análise"
        value={range}
        options={RANGE_OPTIONS}
        onChange={(value) => setParams(value === '7d' ? {} : { periodo: value }, { replace: true })}
        className="mb-6 md:max-w-sm"
      />

      {stats.total === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={ChartColumn}
            title="Sem dados neste período"
            description="Planeje e conclua tasks para ver suas análises aqui."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6 md:gap-4">
          <StatTile
            className="md:col-span-2"
            label="Média de conclusão"
            value={stats.averageRatio === null ? '—' : `${toPercent(stats.averageRatio)}%`}
            detail={`em ${pluralize(stats.daysWithTasks, 'dia', 'dias')} com tasks`}
          />
          <StatTile
            className="md:col-span-2"
            label="Concluídas"
            value={stats.done}
            detail={`de ${pluralize(stats.total, 'criada', 'criadas')}`}
          />
          <StatTile
            className="col-span-2"
            label="Sequência de dias 100%"
            value={streaks.current}
            unit={streaks.current === 1 ? 'dia' : 'dias'}
            detail={`Melhor sequência: ${pluralize(streaks.best, 'dia', 'dias')}`}
          />

          <ChartCard title="Conclusão por dia" className="col-span-2 md:col-span-6">
            <DailyBarChart days={stats.days} today={today} />
          </ChartCard>

          <ChartCard title="Por tipo" className="col-span-2 md:col-span-3">
            <MeterList items={typeItems} />
          </ChartCard>

          <ChartCard
            title="Por período"
            subtitle={stats.bestPeriod ? BEST_PERIOD_TEXT[stats.bestPeriod] : undefined}
            className="col-span-2 md:col-span-3"
          >
            <MeterList items={periodItems} />
          </ChartCard>
        </div>
      )}
    </Page>
  )
}

interface ChartCardProps {
  title: string
  subtitle?: string
  className?: string
  children: ReactNode
}

function ChartCard({ title, subtitle, className, children }: ChartCardProps) {
  return (
    <Card className={className}>
      <h2 className="text-callout font-semibold">{title}</h2>
      {subtitle && <p className="text-footnote text-text-secondary">{subtitle}</p>}
      <div className="mt-3">{children}</div>
    </Card>
  )
}
