import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { useKeyboardInset } from '@/hooks/useKeyboardInset'
import { cn } from '@/lib/cn'
import { Button } from './Button'

const EXIT_MS = 250
const DRAG_CLOSE_PX = 96
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  /** Primary action at the top-right, e.g. a "Salvar" button. */
  headerAction?: ReactNode
  cancelLabel?: string
  /**
   * Element focused when the sheet opens (use instead of autoFocus so focus
   * can be returned to the opener on close). Focus happens synchronously in
   * the opening tap, which lets iOS show the keyboard immediately.
   */
  initialFocusRef?: RefObject<HTMLElement | null>
  children: ReactNode
}

/**
 * Bottom sheet on mobile, centered modal on desktop (≥ 768px).
 * Closes on Escape, backdrop click, or dragging the header down (touch).
 */
export function Sheet({
  open,
  onClose,
  title,
  headerAction,
  cancelLabel = 'Cancelar',
  initialFocusRef,
  children,
}: SheetProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  // Keep rendering while the exit animation runs.
  const [prevOpen, setPrevOpen] = useState(open)
  const [closing, setClosing] = useState(false)
  if (open !== prevOpen) {
    setPrevOpen(open)
    setClosing(!open)
  }
  const rendered = open || closing

  useEffect(() => {
    if (!closing) return
    const t = setTimeout(() => setClosing(false), EXIT_MS)
    return () => clearTimeout(t)
  }, [closing])

  // Focus: move into the sheet on open (layout effect = still inside the tap).
  const openerRef = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    if (!open) return
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const target = initialFocusRef?.current ?? panelRef.current
    target?.focus({ preventScroll: true })
  }, [open, initialFocusRef])

  // Scroll lock; on close, return focus to the opener. This must be a passive
  // effect: React restores the pre-commit focus after mutations, which would
  // undo a restore done in a layout-effect cleanup.
  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    const prevOverflow = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = prevOverflow
      openerRef.current?.focus({ preventScroll: true })
      openerRef.current = null
    }
  }, [open])

  // Escape closes; Tab stays inside the sheet.
  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      const panel = panelRef.current
      if (e.key !== 'Tab' || !panel) return
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || !panel.contains(active))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !panel.contains(active))) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  // Drag the header down to dismiss (touch only).
  const [dragY, setDragY] = useState(0)
  const drag = useRef<{ startY: number; pointerId: number; active: boolean } | null>(null)

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse') return
    drag.current = { startY: e.clientY, pointerId: e.pointerId, active: false }
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    const dy = e.clientY - d.startY
    if (!d.active) {
      // Small threshold so taps on header buttons still register as clicks.
      if (dy < 8) return
      d.active = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    setDragY(Math.max(0, dy))
  }
  function onPointerEnd() {
    const d = drag.current
    drag.current = null
    if (!d?.active) return
    if (dragY > DRAG_CLOSE_PX) onClose()
    setDragY(0)
  }

  const keyboardInset = useKeyboardInset(open)

  if (!rendered) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
      style={keyboardInset ? { paddingBottom: keyboardInset } : undefined}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Fechar"
        onClick={onClose}
        className={cn(
          'absolute inset-0 cursor-default bg-text/25 transition-opacity duration-250',
          open ? 'opacity-100 starting:opacity-0' : 'opacity-0',
        )}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[calc(100dvh-var(--safe-top)-0.75rem)] w-full flex-col rounded-t-2xl border border-b-0 border-border bg-surface outline-none',
          'md:max-h-[85dvh] md:max-w-lg md:rounded-2xl md:border-b',
          'transition-[translate,scale,opacity,transform] duration-250 ease-out-soft',
          open
            ? 'translate-y-0 starting:translate-y-full md:scale-100 md:opacity-100 md:starting:translate-y-0 md:starting:scale-95 md:starting:opacity-0'
            : 'translate-y-full md:translate-y-0 md:scale-95 md:opacity-0',
        )}
        style={{
          ...(dragY ? { transform: `translateY(${dragY}px)`, transition: 'none' } : null),
          ...(keyboardInset
            ? { maxHeight: `calc(100dvh - ${keyboardInset}px - var(--safe-top) - 0.75rem)` }
            : null),
        }}
      >
        <div
          className="shrink-0 touch-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <div className="flex justify-center pt-2 md:hidden" aria-hidden>
            <span className="h-1.5 w-10 rounded-full bg-border" />
          </div>
          <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 pt-1 pb-1 md:px-3 md:pt-3">
            <div className="justify-self-start">
              <Button variant="ghost" onClick={onClose} className="font-normal">
                {cancelLabel}
              </Button>
            </div>
            <h2 id={titleId} className="text-body font-semibold">
              {title}
            </h2>
            <div className="justify-self-end">{headerAction}</div>
          </header>
        </div>

        <div className="overflow-y-auto overscroll-contain px-5 pt-3 pb-[max(1.25rem,var(--safe-bottom))]">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  )
}
