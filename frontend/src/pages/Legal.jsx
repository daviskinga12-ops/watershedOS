import { Link } from 'react-router-dom'
import Wordmark from '../components/Wordmark'

function LegalLayout({ title, children }) {
  return (
    <div className="flex min-h-full flex-col bg-gradient-to-b from-watershed-mist via-white to-watershed-sand/40">
      <header className="bg-watershed-deep">
        <div className="mx-auto flex max-w-3xl items-center px-4 py-4">
          <Link to="/" aria-label="WatershedOS dashboard">
            <Wordmark level={0.72} className="h-9 w-auto" />
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
        <h1 className="font-display text-4xl font-bold text-watershed-deep">{title}</h1>
        <div className="mt-6 space-y-4 text-base leading-relaxed text-watershed-deep/80">
          {children}
        </div>
        <Link
          to="/"
          className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-watershed-mid underline-offset-4 hover:underline"
        >
          <span aria-hidden="true">←</span> Dashboard
        </Link>
      </main>
    </div>
  )
}

export function PrivacyPage() {
  return (
    <LegalLayout title="Privacy Policy">
      <p>
        Placeholder pending registered business entity. WatershedOS processes zone-level
        satellite aggregates. Identifiable land-ownership or community data is not joined
        without written consent. Personal data (e.g. alert emails) is retained only per the
        documented retention schedule and purged by scheduled jobs.
      </p>
    </LegalLayout>
  )
}

export function TermsPage() {
  return (
    <LegalLayout title="Terms of Service">
      <p>
        Placeholder pending registered business entity. Health scores and carbon estimates
        are decision-support outputs, not legal determinations of land use or Verra-certified
        credits until methodology gaps are closed.
      </p>
    </LegalLayout>
  )
}
