import type { TaskType } from '@/types'

/** Types created on first use (and restored by "Apagar todos os dados"). */
export const DEFAULT_TYPES: readonly TaskType[] = [
  { id: 'type-pessoal', name: 'Pessoal', color: 'salvia' },
  { id: 'type-faculdade', name: 'Faculdade', color: 'azul' },
  { id: 'type-trabalho', name: 'Trabalho', color: 'terracota' },
]
