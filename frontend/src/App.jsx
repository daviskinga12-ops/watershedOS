import { useEffect, useMemo, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { api, API_URL } from './api'
import AlertBanner from './components/AlertBanner'
import AttributionFooter from './components/AttributionFooter'
import CarbonCalculator from './components/CarbonCalculator'
import HealthScoreCard from './components/HealthScoreCard'
import MapView from './components/MapView'
import RestorationForm from './components/RestorationForm'
import TrendChart from './components/TrendChart'
import Wordmark from './components/Wordmark'
import { PrivacyPage, TermsPage } from './pages/Legal'

const STATUS = {
  loading: { label: 'Loading', dot: 'bg-watershed-sand animate-pulse' },
  ready: { label: 'Live', dot: 'bg-[#4fb58b]' },
  error: { label: 'Offline', dot: 'bg-watershed-clay' },
}

// A single dot replaces a text status: sand pulse loading, green live, clay offline
function StatusDot({ state }) {
  const { label, dot } = STATUS[state]
  return (
    <span role="status" className="inline-flex items-center">
      <span className={`h-2.5 w-2.5 rounded-full ${dot}`} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  )
}

function Dashboard() {
  const [zones, setZones] = useState([])
  const [alerts, setAlerts] = useState([])
  const [scores, setScores] = useState([])
  const [scoresStatus, setScoresStatus] = useState('ready')
  const [selectedId, setSelectedId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.getWatersheds(), api.getAlerts()])
      .then(([z, a]) => {
        setZones(z)
        setAlerts(a)
        if (z.length) setSelectedId(z[0].id)
      })
      .catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    if (!selectedId) return undefined
    // Clear the old zone's history straight away, and ignore any answer that arrives after a newer choice
    let current = true
    setScores([])
    setScoresStatus('loading')
    api
      .getScores(selectedId)
      .then((data) => {
        if (!current) return
        setScores(data)
        setScoresStatus('ready')
      })
      .catch(() => {
        if (!current) return
        setScores([])
        setScoresStatus('error')
      })
    return () => {
      current = false
    }
  }, [selectedId])

  const selected = useMemo(
    () => zones.find((z) => z.id === selectedId) || null,
    [zones, selectedId],
  )

  const state = error ? 'error' : zones.length ? 'ready' : 'loading'

  return (
    <div className="flex min-h-full flex-col bg-gradient-to-b from-watershed-mist via-white to-watershed-sand/40">
      <header className="bg-watershed-deep">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          {/* The water in the letters rises once the zones have loaded */}
          <h1>
            <Wordmark level={zones.length ? 0.72 : 0.25} className="h-10 w-auto sm:h-12" />
          </h1>
          <StatusDot state={state} />
        </div>
        <div className="h-px bg-gradient-to-r from-transparent via-[#4fb58b]/60 to-transparent" />
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 p-4">
        {error && (
          <p className="rounded-lg border border-watershed-clay/40 bg-watershed-clay/10 px-3 py-2 text-sm text-watershed-deep">
            {error}
            {API_URL && ` — is the API running at ${API_URL}?`}
          </p>
        )}
        <AlertBanner alerts={alerts} />

        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="h-[420px] overflow-hidden rounded-xl lg:h-auto lg:min-h-[520px]">
            <MapView zones={zones} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          <HealthScoreCard zone={selected} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <TrendChart scores={scores} zoneName={selected?.name} status={scoresStatus} />
          <RestorationForm zones={zones} />
        </div>

        <CarbonCalculator zones={zones} />
      </main>

      <AttributionFooter />
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
    </Routes>
  )
}
