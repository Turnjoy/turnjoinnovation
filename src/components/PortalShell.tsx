import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'

export default function PortalShell({ eyebrow, title, intro, onHome, children }: {
  eyebrow: string
  title: string
  intro: string
  onHome: () => void
  children: ReactNode
}) {
  return <div className="portal-page">
    <header className="portal-topbar">
      <a className="portal-brand" href="#/" onClick={event => { event.preventDefault(); onHome() }} aria-label="Back to Turnjoy home">
        <span className="brand-symbol">T<span>J</span></span>
        <span className="portal-brand-word">TURN<span>JOY</span><small>INNOVATIVE SERVICES</small></span>
      </a>
      <button className="button button-quiet portal-home" onClick={onHome}><ArrowLeft size={15} /> Back to site</button>
    </header>
    <main className="portal-main">
      <div className="portal-intro">
        <div className="eyebrow"><span className="eyebrow-line" />{eyebrow}</div>
        <h1>{title}</h1>
        <p>{intro}</p>
      </div>
      {children}
    </main>
  </div>
}
