import { useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BANDS, bandFor, toScore } from '../scoreBands'
import { changeOf, formatDay, formatMonth, monthTicks, prepareSeries } from '../trendSeries'

const LINE = '#1a5c45'
const AXIS = { fontSize: 12, fill: 'rgba(12, 59, 46, 0.65)' }
const BAND_RANGES = [[0, 40], [40, 70], [70, 100]]

// status: 'loading' | 'error' | 'ready' (anything else behaves like ready)
export default function TrendChart({ scores, zoneName, status = 'ready' }) {
  const [reduceMotion] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const rows = prepareSeries(scores)
  const change = changeOf(rows)
  const hasData = rows.some((r) => r.score != null)

  const summary = change
    ? `Health score trend for ${zoneName || 'the selected zone'}: ${change.first.score.toFixed(1)} on ${formatDay(change.first.t)}, ${change.last.score.toFixed(1)} on ${formatDay(change.last.t)}`
    : `Health score trend for ${zoneName || 'the selected zone'}`

  let body
  if (status === 'loading') {
    body = (
      <div role="status" className="h-full animate-pulse rounded-lg bg-watershed-mist motion-reduce:animate-none">
        <span className="sr-only">Loading</span>
      </div>
    )
  } else if (status === 'error') {
    body = <p className="text-sm text-watershed-deep/60">Could not load score history.</p>
  } else if (!hasData) {
    body = <p className="text-sm text-watershed-deep/60">No score history yet.</p>
  } else {
    body = (
      <div role="img" aria-label={summary} className="h-full w-full">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 480, height: 192 }}>
          <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            {BAND_RANGES.map(([y1, y2], i) => (
              <ReferenceArea
                key={y1}
                y1={y1}
                y2={y2}
                fill={BANDS[i].color}
                fillOpacity={0.07}
                strokeOpacity={0}
                ifOverflow="hidden"
              />
            ))}
            <CartesianGrid vertical={false} stroke="rgba(12, 59, 46, 0.08)" />
            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              ticks={monthTicks(rows)}
              tickFormatter={formatMonth}
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis domain={[0, 100]} ticks={[0, 40, 70, 100]} tick={AXIS} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ stroke: LINE, strokeOpacity: 0.25 }}
              labelFormatter={(t) => formatDay(t)}
              formatter={(v) => {
                const n = toScore(v)
                return n == null ? ['—', 'Health score'] : [`${n.toFixed(1)} (${bandFor(n).label})`, 'Health score']
              }}
              contentStyle={{ borderRadius: 8, border: '1px solid rgba(12, 59, 46, 0.15)', fontSize: 13 }}
            />
            <Line
              type="monotone"
              dataKey="score"
              stroke={LINE}
              strokeWidth={2}
              dot={rows.length <= 40 ? { r: 3, fill: LINE, strokeWidth: 0 } : false}
              activeDot={{ r: 5 }}
              isAnimationActive={!reduceMotion}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    )
  }

  return (
    <section
      aria-label="Health trend"
      className="rounded-xl border border-watershed-deep/10 bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold text-watershed-deep">Health trend</h2>
          <p className="truncate text-sm text-watershed-deep/60">{zoneName || 'Select a zone'}</p>
        </div>
        {change && status === 'ready' && (
          <span
            className="flex-none rounded-full bg-watershed-mist px-2.5 py-1 text-sm font-semibold tabular-nums text-watershed-deep"
            aria-label={`${change.delta > 0 ? 'Up' : change.delta < 0 ? 'Down' : 'No change,'} ${Math.abs(change.delta).toFixed(1)} points over the period`}
          >
            <span aria-hidden="true" style={{ color: change.delta < 0 ? BANDS[0].color : LINE }}>
              {change.delta > 0 ? '▲' : change.delta < 0 ? '▼' : '–'}
            </span>{' '}
            {Math.abs(change.delta).toFixed(1)}
          </span>
        )}
      </div>

      <div className="mt-4 flex h-48 items-center">{body}</div>
    </section>
  )
}
