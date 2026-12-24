// Same bands as before: 0-40, up to 70, above 70. Colours come from the WatershedOS palette.
const BANDS = [
  { max: 40, label: 'Poor', color: '#c45c26' },
  { max: 70, label: 'Fair', color: '#b0892a' },
  { max: Infinity, label: 'Good', color: '#1a5c45' },
]

const bandFor = (score) => BANDS.find((b) => score <= b.max)

// Accepts numbers and numeric strings; anything else (null, "n/a", NaN, Infinity) counts as no data
function toScore(value) {
  if (value == null || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

export default function HealthScoreCard({ zone, score }) {
  const value = toScore(score) ?? toScore(zone?.latest_health_score)
  const band = value == null ? null : bandFor(value)
  const pct = value == null ? 0 : Math.min(100, Math.max(0, value))
  const text = value == null ? '—' : value.toFixed(1)
  const type = zone?.zone_type ? String(zone.zone_type).replace(/_/g, ' ') : ''

  const meter =
    value == null
      ? { 'aria-hidden': true }
      : {
          role: 'meter',
          'aria-label': 'Health score',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': value,
          'aria-valuetext': `${text} out of 100, ${band.label}`,
        }

  return (
    <section
      aria-label="Health score"
      className="flex flex-col rounded-xl border border-watershed-deep/10 bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 truncate font-display text-xl font-semibold text-watershed-deep">
          {zone?.name || 'Select a zone'}
        </h2>
        {type && (
          <span className="flex-none rounded-full bg-watershed-mist px-2.5 py-1 text-xs font-semibold text-watershed-deep/70">
            {type}
          </span>
        )}
      </div>

      <div className="mt-5 flex items-baseline gap-2">
        <span
          className="font-display text-6xl font-bold leading-none tabular-nums"
          style={{ color: band ? band.color : '#9ca3af' }}
        >
          {text}
        </span>
        {value != null && <span className="text-sm text-watershed-deep/60">/ 100</span>}
      </div>

      {/* A word and a dot as well as colour, so the result never depends on colour alone */}
      <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-watershed-deep">
        {band ? (
          <>
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: band.color }}
              aria-hidden="true"
            />
            {band.label}
          </>
        ) : (
          <span className="font-normal text-watershed-deep/60">No data</span>
        )}
      </p>

      <div className="mt-5" {...meter}>
        <div className="relative py-2">
          <div className="flex h-2 overflow-hidden rounded-full">
            <div className="w-[40%] bg-watershed-clay/30" />
            <div className="w-[30%] bg-[#b0892a]/30" />
            <div className="w-[30%] bg-watershed-mid/30" />
          </div>
          {value != null && (
            <span
              className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow transition-[left] duration-700 motion-reduce:transition-none"
              style={{ left: `${pct}%`, backgroundColor: band.color }}
            />
          )}
        </div>
      </div>

      <p className="mt-4 text-xs text-watershed-deep/60">Zone-level aggregate</p>
    </section>
  )
}
