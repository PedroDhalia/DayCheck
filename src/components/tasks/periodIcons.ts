import { Moon, Sun, Sunset, type LucideIcon } from 'lucide-react'
import type { Period } from '@/types'

export const PERIOD_ICONS: Record<Period, LucideIcon> = {
  morning: Sun,
  afternoon: Sunset,
  evening: Moon,
}
