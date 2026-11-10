import type { HeatLevel } from '@/lib/calendar'

/** Background + readable text color for each heat level (full class names for Tailwind). */
export const HEAT_CLASSES: Record<HeatLevel, string> = {
  0: 'bg-heat-0 text-text',
  1: 'bg-heat-1 text-text',
  2: 'bg-heat-2 text-text',
  3: 'bg-heat-3 text-text',
  4: 'bg-heat-4 text-white',
  5: 'bg-heat-5 text-white',
}

/** Cell style for a day without tasks. */
export const NEUTRAL_CLASSES = 'bg-surface/70 text-text-secondary'

export const HEAT_LEVELS: readonly HeatLevel[] = [0, 1, 2, 3, 4, 5]
