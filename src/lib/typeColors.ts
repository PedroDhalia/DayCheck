/** Earthy pastel palette for task types (CSS vars in styles/tokens.css). */
export const TYPE_COLORS = [
  { key: 'terracota', label: 'Terracota' },
  { key: 'salvia', label: 'Sálvia' },
  { key: 'azul', label: 'Azul acinzentado' },
  { key: 'mostarda', label: 'Mostarda' },
  { key: 'rose', label: 'Rosé' },
  { key: 'lavanda', label: 'Lavanda' },
  { key: 'oliva', label: 'Oliva' },
  { key: 'petroleo', label: 'Petróleo' },
] as const

export type TypeColorKey = (typeof TYPE_COLORS)[number]['key']

export function isTypeColorKey(value: string): value is TypeColorKey {
  return TYPE_COLORS.some((c) => c.key === value)
}

/** CSS color for a stored TaskType.color (palette key or raw CSS color). */
export function typeColorValue(color: string | undefined): string {
  if (!color) return 'var(--color-text-muted)'
  return isTypeColorKey(color) ? `var(--color-type-${color})` : color
}
