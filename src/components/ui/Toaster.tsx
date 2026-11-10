import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'
import { useToastStore, type ToastData } from './toastStore'

const EXIT_MS = 200

/** Renders the current toast. Mount once (in the app shell). */
export function Toaster() {
  const current = useToastStore((s) => s.current)
  const dismiss = useToastStore((s) => s.dismiss)

  // Keep the last toast on screen while it animates out.
  const [shown, setShown] = useState<ToastData | null>(current)
  const [leaving, setLeaving] = useState(false)
  if (current && current !== shown) {
    setShown(current)
    setLeaving(false)
  }
  if (!current && shown && !leaving) setLeaving(true)

  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => {
      setShown(null)
      setLeaving(false)
    }, EXIT_MS)
    return () => clearTimeout(t)
  }, [leaving])

  useEffect(() => {
    if (!current) return
    const t = setTimeout(() => dismiss(current.id), current.duration)
    return () => clearTimeout(t)
  }, [current, dismiss])

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--tabbar-height)+var(--safe-bottom)+5.25rem)] z-60 flex justify-center px-4 md:bottom-6 md:pl-[calc(var(--sidebar-width)+var(--safe-left)+1rem)]"
    >
      {shown && (
        <div
          key={shown.id}
          role="status"
          className={cn(
            'pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl bg-text py-1.5 pr-1.5 pl-4 text-subhead text-surface shadow-[0_6px_24px_rgb(59_47_37/0.22)]',
            'transition-[opacity,translate] duration-200 ease-out-soft',
            leaving
              ? 'translate-y-2 opacity-0'
              : 'translate-y-0 opacity-100 starting:translate-y-2 starting:opacity-0',
          )}
        >
          <span className="min-w-0 flex-1 py-2">{shown.message}</span>
          {shown.action && (
            <button
              type="button"
              onClick={() => {
                shown.action?.onClick()
                dismiss(shown.id)
              }}
              className="h-10 shrink-0 rounded-xl px-3 font-semibold text-heat-2 transition-colors duration-150 hover:bg-white/10 active:bg-white/15"
            >
              {shown.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
