import type { ComponentProps } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost'
export type ButtonSize = 'md' | 'sm'

const base =
  'relative inline-flex shrink-0 select-none items-center justify-center rounded-xl transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-strong active:bg-primary-strong',
  secondary: 'border border-border bg-surface text-text hover:bg-background active:bg-border/60',
  ghost: 'text-primary hover:bg-primary/8 active:bg-primary/15',
  danger: 'bg-danger text-white hover:bg-danger/90 active:bg-danger/80',
  'danger-ghost': 'text-danger hover:bg-danger/8 active:bg-danger/15',
}

const sizes: Record<ButtonSize, string> = {
  md: 'h-11 gap-2 px-4 text-callout',
  // 36px visual, 44px touch area.
  sm: 'h-9 gap-1.5 px-3 text-subhead before:absolute before:inset-x-0 before:-inset-y-1',
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  /** iOS uses regular weight for "Cancelar", semibold for main actions. */
  weight?: 'normal' | 'semibold'
  icon?: LucideIcon
  fullWidth?: boolean
}

export function Button({
  variant = 'secondary',
  size = 'md',
  weight = 'semibold',
  icon: Icon,
  fullWidth,
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        base,
        variants[variant],
        sizes[size],
        weight === 'semibold' ? 'font-semibold' : 'font-normal',
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {Icon && <Icon size={size === 'sm' ? 16 : 18} strokeWidth={2} aria-hidden />}
      {children}
    </button>
  )
}

const iconVariants = {
  ghost: 'text-primary hover:bg-primary/8 active:bg-primary/15',
  muted: 'text-text-muted hover:bg-text/5 hover:text-text-secondary active:bg-text/10',
  secondary: 'border border-border bg-surface text-text-secondary hover:text-text active:bg-border/60',
  primary: 'bg-primary text-white hover:bg-primary-strong active:bg-primary-strong',
} as const

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  icon: LucideIcon
  /** Accessible name (also shown as tooltip on desktop). */
  label: string
  variant?: keyof typeof iconVariants
  /** md = 44px, lg = 56px (floating action button). */
  size?: 'md' | 'lg'
}

export function IconButton({
  icon: Icon,
  label,
  variant = 'ghost',
  size = 'md',
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-150 disabled:pointer-events-none disabled:opacity-30',
        size === 'lg' ? 'size-14' : 'size-11',
        iconVariants[variant],
        className,
      )}
      {...props}
    >
      <Icon size={size === 'lg' ? 26 : 22} strokeWidth={1.9} aria-hidden />
    </button>
  )
}
