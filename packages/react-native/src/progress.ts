/** A completion value as the bars draw it: between 0 and 1, and 0 for what is no number (0 of 0). */
export function progressFraction(value: number): number {
  return Number.isNaN(value) ? 0 : Math.min(1, Math.max(0, value));
}
