import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { randomToken } from '@/lib/id'

/**
 * Notification settings of this device. Kept apart from the tasks: they
 * are not part of backups (the push subscription belongs to the device).
 */
interface NotificationState {
  /** Identifies this device on the push server (and authorizes its updates). */
  deviceId: string
  enabled: boolean
  /** Extra warning this many minutes before (0 = only at the time). */
  leadMinutes: number
  lastSync: { hash: string; at: number } | null
  syncError: string | null
  setEnabled: (enabled: boolean) => void
  setLeadMinutes: (minutes: number) => void
  setSynced: (hash: string) => void
  setSyncError: (message: string | null) => void
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      deviceId: randomToken(),
      enabled: false,
      leadMinutes: 0,
      lastSync: null,
      syncError: null,
      setEnabled: (enabled) => set(enabled ? { enabled } : { enabled, lastSync: null, syncError: null }),
      setLeadMinutes: (leadMinutes) => set({ leadMinutes }),
      setSynced: (hash) => set({ lastSync: { hash, at: Date.now() }, syncError: null }),
      setSyncError: (syncError) => set({ syncError }),
    }),
    {
      name: 'daycheck:notifications',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        deviceId: s.deviceId,
        enabled: s.enabled,
        leadMinutes: s.leadMinutes,
        lastSync: s.lastSync,
        syncError: s.syncError,
      }),
    },
  ),
)
