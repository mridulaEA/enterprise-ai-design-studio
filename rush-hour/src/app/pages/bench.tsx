import type { ReactNode } from 'react'

export const BLUE = 'var(--request)', TEAL = 'var(--knowledge)', PINK = 'var(--action)', RED = 'var(--severe)', INK = 'var(--ink)'
/** One idea to try by hand: what it is about, the levers on the left, what happens on the right, and what to take away. */
export function Lab({ say, notice, left, children }: { say: string; notice: ReactNode; left: ReactNode; children: ReactNode }) {
  return <><p className="lead">{say}</p><div className="bench idea"><div className="gap">{left}</div><div className="gap">{children}</div></div><div className="note"><h3>What to notice</h3><p>{notice}</p></div></>
}
