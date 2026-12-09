import type { SafeArea } from './schema'

const pct = (n: number): string => `${Math.round(n * 100)}%`

/** "top 12%, bottom 20%, sides 6%" (or each side when left and right differ). Used by the agent and the UI. */
export function insetText(s: SafeArea): string {
  const sides =
    s.left === s.right ? `sides ${pct(s.left)}` : `left ${pct(s.left)}, right ${pct(s.right)}`
  return s.top === s.bottom && s.top === s.left && s.left === s.right
    ? `${pct(s.top)} on every side`
    : `top ${pct(s.top)}, bottom ${pct(s.bottom)}, ${sides}`
}
