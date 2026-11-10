import { create } from 'zustand'

/** Ephemeral UI state (not persisted). */
interface UiState {
  /** TaskType id used to filter the Today list, or null for all. */
  typeFilter: string | null
  setTypeFilter: (id: string | null) => void
}

export const useUiStore = create<UiState>()((set) => ({
  typeFilter: null,
  setTypeFilter: (typeFilter) => set({ typeFilter }),
}))
