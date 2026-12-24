import { useState } from 'react'
import { api } from '../api'

const ACTIVITIES = [
  { value: 'planting', label: 'Planting' },
  { value: 'gabion', label: 'Gabion' },
  { value: 'terrace', label: 'Terrace' },
]

const LABEL = 'block text-sm font-semibold text-watershed-deep'
const FIELD =
  'mt-1.5 w-full rounded-lg border border-watershed-deep/20 bg-white px-3 py-2 text-base font-normal text-watershed-deep focus:border-watershed-mid focus:outline-none focus:ring-2 focus:ring-watershed-mid/30'

// Fixed locale so figures read the same for every visitor; missing or invalid values show a dash
function fmt(value) {
  if (value == null || value === '') return '—'
  const n = Number(value)
  return Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'
}

function validate(form) {
  if (!form.zone_id) return 'Choose a zone'
  const area = Number(form.area_hectares)
  if (form.area_hectares === '' || !Number.isFinite(area) || area <= 0) {
    return 'Enter an area above 0 hectares'
  }
  const ndvi = Number(form.ndvi_mean)
  if (form.ndvi_mean === '' || !Number.isFinite(ndvi) || ndvi < -1 || ndvi > 1) {
    return 'NDVI must be between -1 and 1'
  }
  return ''
}

function Stat({ label, children, unit }) {
  return (
    <div>
      <p className="text-xs text-watershed-deep/60">{label}</p>
      <p className="font-display text-3xl font-bold tabular-nums text-watershed-deep">
        {children}
        {unit && <span className="ml-1 text-sm font-normal text-watershed-deep/60">{unit}</span>}
      </p>
    </div>
  )
}

export default function CarbonCalculator({ zones }) {
  const [form, setForm] = useState({
    zone_id: '',
    activity_type: 'planting',
    area_hectares: '',
    ndvi_mean: '0.4',
  })
  const [result, setResult] = useState(null)
  const [stale, setStale] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Tolerates a missing list and entries without an id
  const list = Array.isArray(zones) ? zones.filter((z) => z && z.id != null) : []

  function update(patch) {
    setForm((f) => ({ ...f, ...patch }))
    if (result) setStale(true) // the figures on screen no longer match the inputs
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (busy) return

    const problem = validate(form)
    if (problem) {
      setError(problem)
      return
    }
    // Send the zone id exactly as the API gave it (number or text), never coerced
    const zone = list.find((z) => String(z.id) === form.zone_id)
    if (!zone) {
      setError('Choose a zone')
      return
    }

    setError('')
    setBusy(true)
    try {
      const out = await api.estimateCarbon({
        zone_id: zone.id,
        activity_type: form.activity_type,
        area_hectares: Number(form.area_hectares),
        ndvi_mean: Number(form.ndvi_mean),
      })
      setResult(out && typeof out === 'object' ? out : null)
      setStale(false)
    } catch (err) {
      setError(err?.message || 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section
      aria-label="Carbon estimate"
      className="rounded-xl border border-watershed-deep/10 bg-white p-5 shadow-sm"
    >
      <h2 className="font-display text-xl font-semibold text-watershed-deep">Carbon estimate</h2>
      <p className="mt-2 rounded-lg bg-watershed-sand/40 px-3 py-2 text-xs text-watershed-deep">
        Estimate — pending VM0047 methodology. Placeholder only; not Verra-compliant.
      </p>

      <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className={LABEL}>
          Zone
          <select
            className={FIELD}
            value={form.zone_id}
            onChange={(e) => update({ zone_id: e.target.value })}
            required
          >
            <option value="">Select…</option>
            {list.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name ?? `Zone ${z.id}`}
              </option>
            ))}
          </select>
        </label>

        <label className={LABEL}>
          Activity
          <select
            className={FIELD}
            value={form.activity_type}
            onChange={(e) => update({ activity_type: e.target.value })}
          >
            {ACTIVITIES.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </label>

        <label className={LABEL}>
          Area (ha)
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            className={FIELD}
            value={form.area_hectares}
            onChange={(e) => update({ area_hectares: e.target.value })}
            required
          />
        </label>

        <label className={LABEL}>
          NDVI mean (proxy)
          <input
            type="number"
            inputMode="decimal"
            min="-1"
            max="1"
            step="0.01"
            className={FIELD}
            value={form.ndvi_mean}
            onChange={(e) => update({ ndvi_mean: e.target.value })}
            required
          />
        </label>

        <button
          type="submit"
          disabled={busy || list.length === 0}
          aria-busy={busy}
          className="rounded-lg bg-watershed-deep px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-watershed-mid focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-watershed-mid disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
        >
          {busy ? 'Estimating…' : 'Estimate'}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-watershed-clay/40 bg-watershed-clay/10 px-3 py-2 text-sm text-watershed-deep"
        >
          {error}
        </p>
      )}

      <div aria-live="polite">
        {result && (
          <div className="mt-5 border-t border-watershed-deep/10 pt-5">
            <div className={stale ? 'opacity-50' : ''}>
              <div className="grid gap-5 sm:grid-cols-3">
                <Stat label="Verra pathway (proxy)" unit="tCO₂e">
                  {fmt(result.verra_tco2e)}
                </Stat>
                <Stat label="Gold Standard (proxy)" unit="tCO₂e">
                  {fmt(result.gold_standard_tco2e)}
                </Stat>
                <Stat label={`Indicative value (~$${fmt(result.price_usd_per_tco2e)}/t)`}>
                  ${fmt(result.estimated_value_usd)}
                </Stat>
              </div>
              {result.disclaimer && (
                <p className="mt-4 text-xs text-watershed-deep/70">{result.disclaimer}</p>
              )}
            </div>
            {stale && <p className="mt-3 text-xs font-semibold text-watershed-deep/70">Outdated</p>}
          </div>
        )}
      </div>
    </section>
  )
}
