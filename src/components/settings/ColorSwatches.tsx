import { useRef, type KeyboardEvent } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'
import { TYPE_COLORS, typeColorValue } from '@/lib/typeColors'

interface ColorSwatchesProps {
  value: string
  onChange: (color: string) => void
}

/** Palette picker (radio group). Arrow keys move between colors. */
export function ColorSwatches({ value, onChange }: ColorSwatchesProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const selectedIndex = TYPE_COLORS.findIndex((c) => c.key === value)

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!delta) return
    e.preventDefault()
    const next = (index + delta + TYPE_COLORS.length) % TYPE_COLORS.length
    onChange(TYPE_COLORS[next].key)
    refs.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label="Cor" className="grid grid-cols-4 justify-items-center gap-y-2 sm:grid-cols-8">
      {TYPE_COLORS.map((color, i) => {
        const selected = color.key === value
        return (
          <button
            key={color.key}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={color.label}
            title={color.label}
            tabIndex={selected || (selectedIndex < 0 && i === 0) ? 0 : -1}
            onClick={() => onChange(color.key)}
            onKeyDown={(e) => handleKeyDown(e, i)}
            className="flex size-11 items-center justify-center rounded-full"
          >
            <span
              className={cn(
                'flex size-9 items-center justify-center rounded-full transition-[box-shadow,transform] duration-150',
                selected
                  ? 'shadow-[0_0_0_2px_var(--color-surface),0_0_0_4px_var(--color-text-secondary)]'
                  : 'hover:scale-105',
              )}
              style={{ backgroundColor: typeColorValue(color.key) }}
            >
              {selected && <Check size={18} strokeWidth={2.6} className="text-white" aria-hidden />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
