import { create } from 'zustand'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastData {
  id: number
  message: string
  action?: ToastAction
  /** ms before auto-dismiss */
  duration: number
}

interface ToastState {
  current: ToastData | null
  show: (toast: { message: string; action?: ToastAction; duration?: number }) => void
  dismiss: (id?: number) => void
}

let nextId = 1

/** One toast at a time; a new one replaces the current. */
export const useToastStore = create<ToastState>()((set, get) => ({
  current: null,
  show: ({ duration = 4500, ...rest }) => set({ current: { id: nextId++, duration, ...rest } }),
  dismiss: (id) => {
    if (id === undefined || get().current?.id === id) set({ current: null })
  },
}))

/** Shortcut usable outside React components. */
export const showToast = (toast: Parameters<ToastState['show']>[0]) => useToastStore.getState().show(toast)
