/** Manhã, Tarde, Noite */
export type Period = 'morning' | 'afternoon' | 'evening'

export interface TaskType {
  id: string
  /** e.g. "Pessoal", "Faculdade", "Trabalho" */
  name: string
  /** Palette key (e.g. "salvia", see lib/typeColors) or any CSS color. */
  color: string
}

export interface Task {
  id: string
  title: string
  /** 'YYYY-MM-DD' (local date) */
  date: string
  period: Period
  /** 'HH:mm', optional */
  time?: string
  /** Reference to TaskType.id */
  typeId?: string
  completed: boolean
  /** ISO timestamp */
  completedAt?: string
  /** ISO timestamp */
  createdAt: string
}

/** Everything the app persists (also the payload of a backup file). */
export interface DataSnapshot {
  tasks: Task[]
  types: TaskType[]
}
