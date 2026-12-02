import type { ComponentPropsWithoutRef, ReactNode } from 'react'

interface BigButtonProps extends ComponentPropsWithoutRef<'button'> {
  /** `primary` is white text on dark green. `secondary` is dark text on pale sage. `quiet` is dark text on white. */
  variant?: 'primary' | 'secondary' | 'quiet'
  /** Decorative icon shown before the label. It is hidden from screen readers. */
  icon?: ReactNode
}

/** Large, high-contrast button (at least 56 px tall) that works for one thumb on a small phone. */
export function BigButton({ variant = 'primary', icon, className, children, type = 'button', ...rest }: BigButtonProps) {
  const classes = ['big-button', `big-button--${variant}`, className].filter(Boolean).join(' ')
  return (
    <button type={type} className={classes} {...rest}>
      {icon !== undefined && (
        <span className="big-button__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
    </button>
  )
}
