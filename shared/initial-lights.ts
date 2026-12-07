export function initialLights(orderedIds: readonly string[], excludedId: string | undefined, count: number) {
  if (count >= orderedIds.length) return [...orderedIds]
  const candidates = orderedIds.filter((id) => id !== excludedId)
  return Array.from({ length: count }, (_, index) =>
    candidates[Math.floor((index + 0.5) * candidates.length / count)],
  )
}
