import { useRef, useState, type PointerEvent } from 'react'

const INTENT_PX = 10
const OUT_MS = 180

interface Gesture {
  x: number
  y: number
  pointerId: number
  mode: 'pending' | 'swipe' | 'scroll'
  width: number
}

/**
 * Swipe left (touch/pen) to delete. Vertical movement is left to the
 * browser for scrolling (use with `touch-action: pan-y`).
 */
export function useSwipeToDelete(onDelete: () => void) {
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const gesture = useRef<Gesture | null>(null)
  const swallowClick = useRef(false)

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    swallowClick.current = false
    if (e.pointerType === 'mouse') return
    gesture.current = {
      x: e.clientX,
      y: e.clientY,
      pointerId: e.pointerId,
      mode: 'pending',
      width: e.currentTarget.offsetWidth,
    }
  }

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const g = gesture.current
    if (!g || g.pointerId !== e.pointerId) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y

    if (g.mode === 'pending') {
      if (Math.abs(dx) < INTENT_PX && Math.abs(dy) < INTENT_PX) return
      if (dx < 0 && Math.abs(dx) > Math.abs(dy)) {
        g.mode = 'swipe'
        e.currentTarget.setPointerCapture(e.pointerId)
        setDragging(true)
      } else {
        g.mode = 'scroll'
      }
    }
    if (g.mode === 'swipe') setOffset(Math.min(0, dx))
  }

  function onPointerUp(e: PointerEvent<HTMLElement>) {
    const g = gesture.current
    gesture.current = null
    if (!g || g.mode !== 'swipe') return
    swallowClick.current = true
    setDragging(false)
    const distance = g.x - e.clientX
    if (distance > Math.min(140, g.width * 0.38)) {
      setOffset(-g.width)
      setTimeout(onDelete, OUT_MS)
    } else {
      setOffset(0)
    }
  }

  function onPointerCancel() {
    gesture.current = null
    setDragging(false)
    setOffset(0)
  }

  /** Call at the start of click handlers: true if the click ended a swipe. */
  function consumeSwipeClick() {
    const swallowed = swallowClick.current
    swallowClick.current = false
    return swallowed
  }

  return {
    offset,
    dragging,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel },
    consumeSwipeClick,
  }
}
