import type { ReactNode } from 'react'

export function Stamp({ children, tone = 'red' }: { children: ReactNode; tone?: 'red' | 'ink' }) {
  return <span className={`stamp stamp-${tone}`}>{children}</span>
}
