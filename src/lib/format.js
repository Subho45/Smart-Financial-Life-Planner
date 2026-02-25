export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n))
}

export function asNumber(value, fallback = 0) {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function formatINR(value) {
  const n = asNumber(value, 0)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n)
}

export function formatPct(value) {
  const n = asNumber(value, 0)
  return `${Math.round(n * 100)}%`
}

