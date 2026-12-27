// Health score bands used by the score card and the map, so the two always agree.
export const BANDS = [
  { max: 40, label: 'Poor', color: '#c45c26' },
  { max: 70, label: 'Fair', color: '#b0892a' },
  { max: Infinity, label: 'Good', color: '#1a5c45' },
]

export const NO_DATA_COLOR = '#9ca3af'

export const bandFor = (score) => BANDS.find((b) => score <= b.max)

// Accepts numbers and numeric strings; anything else (null, "n/a", NaN, Infinity) counts as no data
export function toScore(value) {
  if (value == null || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}
