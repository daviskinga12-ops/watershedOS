import { useState } from 'react'

// Show a few alerts, tuck the rest behind one button so a busy day never floods the page
const VISIBLE = 4

// "health_score_low" -> "Health score low"
function label(type) {
  const raw = typeof type === 'string' ? type.replace(/_/g, ' ').trim() : ''
  const text = raw || 'alert'
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function zoneName(alert) {
  if (alert.zone_name) return String(alert.zone_name)
  return alert.zone_id != null ? `Zone ${alert.zone_id}` : 'Zone'
}

export default function AlertBanner({ alerts }) {
  const [expanded, setExpanded] = useState(false)

  // Tolerates undefined, null and entries that are not objects
  const list = Array.isArray(alerts) ? alerts.filter((a) => a && typeof a === 'object') : []
  if (!list.length) return null

  const hiddenCount = Math.max(0, list.length - VISIBLE)
  const shown = expanded ? list : list.slice(0, VISIBLE)

  return (
    <section aria-label="Active alerts">
      <ul className="flex flex-wrap items-center gap-2">
        {shown.map((a, i) => (
          <li
            key={a.id ?? i}
            className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-watershed-clay/40 bg-watershed-clay/10 py-1.5 pl-3 pr-4 text-sm text-watershed-deep"
          >
            <span className="h-2 w-2 flex-none rounded-full bg-watershed-clay" aria-hidden="true" />
            <span className="min-w-0 truncate font-semibold">{zoneName(a)}</span>
            <span className="flex-none text-watershed-deep/70">{label(a.alert_type)}</span>
          </li>
        ))}

        {hiddenCount > 0 && (
          <li>
            <button
              type="button"
              onClick={() => setExpanded((open) => !open)}
              aria-expanded={expanded}
              aria-label={expanded ? 'Show fewer alerts' : `Show ${hiddenCount} more alerts`}
              className="rounded-full border border-watershed-deep/25 px-3 py-1.5 text-sm font-semibold text-watershed-deep hover:bg-watershed-deep/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-watershed-mid"
            >
              {expanded ? 'Less' : `+${hiddenCount}`}
            </button>
          </li>
        )}
      </ul>
    </section>
  )
}
