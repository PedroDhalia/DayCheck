import { useState } from 'react'
import { presetOf, PRESET_DAYS, type RepeatPreset } from '@/lib/recurring'
import type { Weekday } from '@/types'

export type RepeatMode = RepeatPreset | 'never'

export interface RepeatState {
  mode: RepeatMode
  /** Days used by the 'custom' mode. */
  custom: Weekday[]
}

/** Form state for an existing schedule, or "never" (one-off task). */
export function useRepeatState(initial: readonly Weekday[] | null, fallbackDay: Weekday) {
  return useState<RepeatState>(() =>
    initial ? { mode: presetOf(initial), custom: [...initial] } : { mode: 'never', custom: [fallbackDay] },
  )
}

/** Chosen days, or null for "never". */
export function repeatDays(state: RepeatState): Weekday[] | null {
  if (state.mode === 'never') return null
  return state.mode === 'custom' ? state.custom : [...PRESET_DAYS[state.mode]]
}
