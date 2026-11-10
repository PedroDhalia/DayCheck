import { useEffect, useState } from 'react'

/**
 * Height (px) of the on-screen keyboard, measured via visualViewport.
 * iOS does not resize the layout viewport when the keyboard opens, so
 * bottom-fixed UI (sheets) must be lifted manually to stay visible.
 */
export function useKeyboardInset(active: boolean): number {
  const [inset, setInset] = useState(0)

  useEffect(() => {
    const vv = window.visualViewport
    if (!active || !vv) return

    const update = () => {
      const value = window.innerHeight - vv.height - vv.offsetTop
      // Ignore tiny differences (browser chrome, rounding).
      setInset(value > 80 ? Math.round(value) : 0)
    }
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
      setInset(0)
    }
  }, [active])

  return inset
}
