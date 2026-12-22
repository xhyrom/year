import type { ButtonHTMLAttributes } from 'react'

export type KeycapProps = ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }

export function Keycap({ primary = false, type = 'button', className, ...props }: KeycapProps) {
  const classes = ['keycap', primary && 'keycap-primary', className].filter(Boolean).join(' ')
  return <button {...props} type={type} className={classes} />
}
