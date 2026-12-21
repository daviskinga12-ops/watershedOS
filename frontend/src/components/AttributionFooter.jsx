import { Link } from 'react-router-dom'

const LINK =
  'rounded-sm underline decoration-watershed-mist/40 underline-offset-2 hover:decoration-watershed-mist focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4fb58b]'

function Ext({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
    </a>
  )
}

/**
 * Data credits required by the providers' licences. Keep the wording as written.
 * sentinelYear: Copernicus asks for the year(s) of the Sentinel data you used,
 * for example 2025 or "2024-2026". It defaults to the current year.
 */
export default function AttributionFooter({ sentinelYear = new Date().getFullYear() }) {
  return (
    <footer className="bg-watershed-deep text-watershed-mist/70">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-xs leading-relaxed sm:flex-row sm:items-end sm:justify-between">
        <ul className="space-y-1">
          <li>
            Contains modified <Ext href="https://sentinels.copernicus.eu">Copernicus Sentinel data</Ext>{' '}
            {sentinelYear}
          </li>
          <li>
            <Ext href="https://chc.ucsb.edu/data/chirps">CHIRPS</Ext> data from Climate Hazards
            Center, UCSB
          </li>
          <li>
            <Ext href="https://openlandmap.org">OpenLandMap</Ext> soil data © OpenLandMap
            contributors — Creative Commons{' '}
            <Ext href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Ext>
          </li>
        </ul>

        <nav aria-label="Legal" className="flex gap-5 text-sm">
          <Link to="/privacy" className={LINK}>
            Privacy
          </Link>
          <Link to="/terms" className={LINK}>
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  )
}
