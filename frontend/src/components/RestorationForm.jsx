import { useState } from 'react'
import { ACTIVITIES } from '../activities'
import { api } from '../api'

const LABEL = 'block text-sm font-semibold text-watershed-deep'
const FIELD =
  'mt-1.5 w-full rounded-lg border border-watershed-deep/20 bg-white px-3 py-2 text-base font-normal text-watershed-deep focus:border-watershed-mid focus:outline-none focus:ring-2 focus:ring-watershed-mid/30'

// Today in the visitor's own calendar. (toISOString gives the UTC date, which is
// yesterday in East Africa after midnight and tomorrow in the Americas in the evening.)
function todayLocal() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const [y, m, d] = text.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}

function validate(form) {
  if (!form.zone_id) return 'Choose a zone'
  if (!isRealDate(form.activity_date)) return 'Enter a valid date'
  const area = Number(form.area_hectares)
  if (form.area_hectares === '' || !Number.isFinite(area) || area <= 0) {
    return 'Enter an area above 0 hectares'
  }
  return ''
}

export default function RestorationForm({ zones, onCreated }) {
  const [form, setForm] = useState(() => ({
    zone_id: '',
    activity_date: todayLocal(),
    activity_type: 'planting',
    area_hectares: '',
    logged_by: '',
  }))
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Tolerates a missing list and entries without an id
  const list = Array.isArray(zones) ? zones.filter((z) => z && z.id != null) : []

  function update(patch) {
    setForm((f) => ({ ...f, ...patch }))
    setStatus('') // an old "Logged" message must not sit beside a new, unsaved entry
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (busy) return // a second click must never create a second record

    const problem = validate(form)
    if (problem) {
      setError(problem)
      setStatus('')
      return
    }
    // Send the zone id exactly as the API gave it (number or text), never coerced
    const zone = list.find((z) => String(z.id) === form.zone_id)
    if (!zone) {
      setError('Choose a zone')
      setStatus('')
      return
    }

    setError('')
    setStatus('')
    setBusy(true)
    let row
    try {
      row = await api.createRestoration({
        ...form,
        zone_id: zone.id,
        area_hectares: Number(form.area_hectares),
        logged_by: form.logged_by.trim() || null,
      })
    } catch (err) {
      setError(err?.message || 'Something went wrong')
      return
    } finally {
      setBusy(false)
    }

    // The record is saved at this point; nothing below may turn that into an error
    setStatus(row && row.id != null ? `Logged restoration #${row.id}` : 'Restoration logged')
    setForm((f) => ({ ...f, area_hectares: '' })) // keep zone, date, activity and name for the next entry
    try {
      onCreated?.(row)
    } catch (err) {
      console.error('onCreated failed', err)
    }
  }

  return (
    <section
      aria-label="Restoration log"
      className="rounded-xl border border-watershed-deep/10 bg-white p-5 shadow-sm"
    >
      <h2 className="font-display text-xl font-semibold text-watershed-deep">
        Log restoration activity
      </h2>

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
          Date
          <input
            type="date"
            className={FIELD}
            value={form.activity_date}
            onChange={(e) => update({ activity_date: e.target.value })}
            required
          />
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
          Area (hectares)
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

        <label className={`${LABEL} sm:col-span-2`}>
          Logged by (optional)
          <input
            type="text"
            className={FIELD}
            value={form.logged_by}
            onChange={(e) => update({ logged_by: e.target.value })}
          />
        </label>

        <button
          type="submit"
          disabled={busy || list.length === 0}
          aria-busy={busy}
          className="rounded-lg bg-watershed-deep px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-watershed-mid focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-watershed-mid disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
        >
          {busy ? 'Saving…' : 'Save'}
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
        {status && (
          <p className="mt-4 rounded-lg border border-watershed-mid/30 bg-watershed-mid/10 px-3 py-2 text-sm font-semibold text-watershed-deep">
            {status}
          </p>
        )}
      </div>
    </section>
  )
}
