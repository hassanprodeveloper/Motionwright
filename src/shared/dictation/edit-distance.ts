// Adapted from Orca src/shared/text/edit-distance.ts (MIT, © 2026 Lovecast Inc.).
export function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) {
    return n
  }
  if (n === 0) {
    return m
  }
  let previous = Array.from({ length: n + 1 }, (_, index) => index)
  let current = Array.from({ length: n + 1 }, () => 0)
  for (let i = 1; i <= m; i += 1) {
    current[0] = i
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + cost,
      )
    }
    const swap = previous
    previous = current
    current = swap
  }
  return previous[n] ?? 0
}
