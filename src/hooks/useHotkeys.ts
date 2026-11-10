import { useEffect, useRef } from 'react'

/**
 * Simple single-key shortcuts (e.g. { n: ..., ArrowLeft: ... }).
 * Ignored while typing, with modifier keys, or when a dialog is open.
 */
export function useHotkeys(bindings: Record<string, () => void>) {
  const ref = useRef(bindings)
  useEffect(() => {
    ref.current = bindings
  })

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target instanceof HTMLElement ? e.target : null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (document.querySelector('[aria-modal="true"]')) return

      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const handler = ref.current[key]
      if (!handler) return
      e.preventDefault()
      handler()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
