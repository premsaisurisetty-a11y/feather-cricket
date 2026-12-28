export function timing(delta: number) {
  if (delta < -12) return 'Too Early'
  if (delta < -6) return 'Early'
  if (Math.abs(delta) <= 2) return 'Perfect'
  if (Math.abs(delta) <= 6) return 'Good'
  return delta <= 12 ? 'Late' : 'Too Late'
}
