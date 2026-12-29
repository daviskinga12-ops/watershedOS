import { toScore } from './scoreBands'

const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/
const TIME_NO_ZONE = /T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/

// Dates are read as UTC and shown as UTC, so a score dated 1 March never slides to 28 February
function parseDate(value) {
  if (value == null || value === '') return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value !== 'string') return null
  const text = value.trim()
  const t = DAY_ONLY.test(text) || !TIME_NO_ZONE.test(text) ? Date.parse(text) : Date.parse(`${text}Z`)
  return Number.isFinite(t) ? t : null
}

// Oldest first, unusable dates dropped, unusable scores kept as gaps
export function prepareSeries(scores) {
  if (!Array.isArray(scores)) return []
  const rows = []
  for (const s of scores) {
    if (!s || typeof s !== 'object') continue
    const t = parseDate(s.score_date)
    if (t == null) continue
    rows.push({ t, score: toScore(s.health_score) })
  }
  return rows.sort((a, b) => a.t - b.t)
}

const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' })
const dayFmt = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
export const formatMonth = (t) => monthFmt.format(new Date(t))
export const formatDay = (t) => dayFmt.format(new Date(t))

// First of each month inside the data's range, thinned so labels never crowd
export function monthTicks(rows, max = 6) {
  if (!rows.length) return []
  const min = rows[0].t
  const end = rows[rows.length - 1].t
  const starts = []
  const d = new Date(min)
  let y = d.getUTCFullYear(), m = d.getUTCMonth()
  for (;;) {
    const t = Date.UTC(y, m, 1)
    if (t > end) break
    if (t >= min) starts.push(t)
    m += 1
    if (m > 11) { m = 0; y += 1 }
  }
  if (starts.length < 2) return min === end ? [min] : [min, end]
  const step = Math.ceil(starts.length / max)
  return starts.filter((_, i) => i % step === 0)
}

// Movement between the first and last real score, to one decimal; null if there is not enough data
export function changeOf(rows) {
  const real = rows.filter((r) => r.score != null)
  if (real.length < 2) return null
  const delta = Math.round((real[real.length - 1].score - real[0].score) * 10) / 10
  return { delta, first: real[0], last: real[real.length - 1] }
}
