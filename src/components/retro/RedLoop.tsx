import type { ReactNode } from 'react'

export function RedLoop({ children }: { children: ReactNode }) {
  return (
    <span className="red-loop">
      {children}
      <svg viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M148 11C112 2 44 5 18 23C-4 39 6 63 52 71C101 80 172 70 191 49C207 29 176 11 126 8C104 7 82 9 64 14" />
        {/* second pass over one side gives the stroke its uneven, hand-drawn weight */}
        <path d="M17 26C0 42 14 62 54 70C90 76 140 73 170 63" />
      </svg>
    </span>
  )
}
