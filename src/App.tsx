import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, CircleArrowRight, Code2, Laptop, LockKeyhole, Menu, Moon, PenTool, Printer, Send, Sun, Wrench, X } from 'lucide-react'
import { WHATSAPP_NUMBER } from './config'
import type { QuoteSeed } from './data/catalogue'
import LazyImage from './components/LazyImage'

const QuoteModal = lazy(() => import('./components/QuoteModal'))
const PricingSection = lazy(() => import('./components/PricingSection'))
const CustomerDashboard = lazy(() => import('./components/CustomerDashboard'))
const AdminInbox = lazy(() => import('./components/AdminInbox'))

type Category = 'All work' | 'Software & web' | 'Brand & print' | 'Office equipment'
type Project = { title: string; category: Exclude<Category, 'All work'>; description: string; image: string; imageWidth: number; imageHeight: number; label: string }
type AppRoute = 'home' | 'dashboard' | 'admin'

const projects: Project[] = [
  { title: 'Total brand identity', category: 'Brand & print', description: 'Logos, letterheads, brand systems and campaign assets that make the whole company feel consistent.', image: '/images/design-print.webp', imageWidth: 734, imageHeight: 198, label: 'Brand identity' },
  { title: 'Business websites', category: 'Software & web', description: 'Clear, responsive websites shaped around your business goals and the next action you want customers to take.', image: '/hero-showcase.webp', imageWidth: 570, imageHeight: 386, label: 'Web design' },
  { title: 'Web portals & custom tools', category: 'Software & web', description: 'Practical portals and internal tools that bring everyday information and workflows together.', image: '/images/software-portal.webp', imageWidth: 248, imageHeight: 146, label: 'Custom web solutions' },
  { title: 'Internal dashboards', category: 'Software & web', description: 'Useful views of the information your team needs to make sound operational decisions.', image: '/images/software-dashboard.webp', imageWidth: 369, imageHeight: 198, label: 'Business systems' },
  { title: 'Documents, proposals & print', category: 'Brand & print', description: 'Proposals, reports, resumes, ID cards, binding and bulk print runs prepared with clean formatting.', image: '/images/print-projects.webp', imageWidth: 734, imageHeight: 186, label: 'Document production' },
  { title: 'Equipment sourcing & setup', category: 'Office equipment', description: 'Consultative, order-based sourcing for printers, photocopiers, computers, laptops, toners and parts.', image: '/images/equipment-supply.webp', imageWidth: 733, imageHeight: 207, label: 'Source to specification' },
  { title: 'Maintenance & repair', category: 'Office equipment', description: 'Servicing, diagnostics and repairs that help offices keep essential equipment working.', image: '/images/equipment-maintenance.webp', imageWidth: 733, imageHeight: 181, label: 'Ongoing equipment care' },
]
const quoteNeeds = [
  { title: 'Total Branding, Documents & Print', pillar: 'Graphic Design & Print Production', detail: 'Identity, proposals, priced print jobs, binding and finishing.' },
  { title: 'Business Website / Portal / Dashboard', pillar: 'Software & Web Systems', detail: 'Websites, portals, dashboards and custom web systems.' },
  { title: 'Office Equipment Sourcing & Care', pillar: 'Office Equipment Supply & Maintenance', detail: 'Needs assessment, order-based sourcing, servicing and repair.' },
]
const categories: Category[] = ['All work', 'Software & web', 'Brand & print', 'Office equipment']

function routeFromHash(): AppRoute {
  const hash = window.location.hash
  if (hash.startsWith('#/dashboard')) return 'dashboard'
  if (hash.startsWith('#/admin')) return 'admin'
  return 'home'
}

function Brand({ inverse = false }: { inverse?: boolean }) {
  return <a className={`brand ${inverse ? 'brand-inverse' : ''}`} href="#home" aria-label="Turnjoy home"><span className="brand-symbol">T<span>J</span></span><span className="brand-word">TURN<span>JOY</span><small>INNOVATIVE SERVICES</small></span></a>
}

function LazyViewport({ id, children }: { id?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (!('IntersectionObserver' in window)) {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true)
        observer.disconnect()
      }
    }, { rootMargin: '700px 0px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return <div ref={ref} id={id}>{visible ? children : <div className="viewport-skeleton" aria-hidden="true"><span /><span /><span /></div>}</div>
}

function RouteSkeleton({ label }: { label: string }) {
  return <div className="route-skeleton" role="status" aria-label={`Loading ${label}`}><span /><span /><span /><b>{label}</b></div>
}

function App() {
  const [dark, setDark] = useState(true)
  const [menuOpen, setMenuOpen] = useState(false)
  const [route, setRoute] = useState<AppRoute>(() => routeFromHash())
  const [activeFilter, setActiveFilter] = useState<Category>('All work')
  const [selectedNeed, setSelectedNeed] = useState<(typeof quoteNeeds)[number] | null>(null)
  const [quoteOpen, setQuoteOpen] = useState(false)
  const [quotePillar, setQuotePillar] = useState('')
  const [quoteSeed, setQuoteSeed] = useState<QuoteSeed | undefined>()
  const visibleProjects = useMemo(() => activeFilter === 'All work' ? projects : projects.filter(p => p.category === activeFilter), [activeFilter])
  const waConfigured = /^\d{8,15}$/.test(WHATSAPP_NUMBER)

  useEffect(() => {
    const onHashChange = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (route !== 'home') return
    const hash = window.location.hash.replace(/^#\/?/, '')
    if (!hash || hash === '/') return
    requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }, [route])

  const openQuote = (pillar = selectedNeed?.pillar ?? '', seed?: QuoteSeed) => {
    setQuoteSeed(seed)
    setQuotePillar(seed?.pillar ?? pillar)
    setQuoteOpen(true)
  }
  const openQuoteSeed = (seed: QuoteSeed) => openQuote(seed.pillar, seed)
  const startNewRequest = () => {
    setQuoteSeed(undefined)
    setQuotePillar('')
    setQuoteOpen(true)
    if (route !== 'home') window.location.hash = '#/'
  }
  const goHome = () => { window.location.hash = '#/' }
  const openWhatsApp = (need = selectedNeed) => {
    if (!need) {
      openQuote('')
      return
    }
    if (!waConfigured) {
      openQuote(need.pillar)
      return
    }
    const message = `Hello Turnjoy, I'm interested in ${need.title}. Please share the next steps.`
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')
  }

  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>('.section-heading,.service-card,.project-card,.step,.equipment-copy,.equipment-image,.contact-intro,.quote-form,.panel-card,.tier-card')
    if (!('IntersectionObserver' in window)) {
      targets.forEach(target => target.classList.add('is-visible'))
      return
    }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible')
        observer.unobserve(entry.target)
      }
    }), { threshold: 0.12, rootMargin: '0px 0px -32px 0px' })
    targets.forEach(target => observer.observe(target))
    return () => observer.disconnect()
  }, [activeFilter, route])

  if (route === 'dashboard') {
    return <Suspense fallback={<RouteSkeleton label="Customer portal" />}><CustomerDashboard onHome={goHome} onNewRequest={startNewRequest} /></Suspense>
  }
  if (route === 'admin') {
    return <Suspense fallback={<RouteSkeleton label="Admin inbox" />}><AdminInbox onHome={goHome} /></Suspense>
  }

  return <div className={`site ${dark ? 'theme-dark' : 'theme-light'}`} id="home">
    <div className="announcement"><span className="status-dot"/> TOTAL BRANDING · DOCUMENTS · SOFTWARE · OFFICE EQUIPMENT <span className="announce-sep">/</span> LAGOS, NIGERIA <ArrowDownRight size={14}/></div>
    <header className="navbar">
      <Brand/><nav className={menuOpen ? 'nav-links nav-open' : 'nav-links'} aria-label="Main navigation">
        <a href="#services" onClick={() => setMenuOpen(false)}>Services</a><a href="#pricing" onClick={() => setMenuOpen(false)}>Pricing</a><a href="#work" onClick={() => setMenuOpen(false)}>Showcase</a><a href="#process" onClick={() => setMenuOpen(false)}>Process</a><a href="#equipment" onClick={() => setMenuOpen(false)}>Equipment</a><a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a><a href="#/dashboard" onClick={() => setMenuOpen(false)}>Account</a>
      </nav><div className="nav-actions"><button className="theme-toggle" onClick={() => setDark(!dark)} aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`} aria-pressed={!dark}>{dark ? <Sun key="sun" size={17}/> : <Moon key="moon" size={17}/>}</button><a className="button button-orange nav-cta" href="#contact">Get a quote <ArrowUpRight size={15}/></a><button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>{menuOpen ? <X/> : <Menu/>}</button></div>
    </header>

    <main>
      <section className="hero section-wrap">
        <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line"/> TOTAL BRANDING. PRACTICAL DELIVERY.</div><h1>Total brand.<br/><span>Clean documents.</span><br/>Systems that work.</h1><p className="hero-lede">Turnjoy Innovative Services handles the full business support chain: logos and brand identity, letterheads and proposals, print production, websites and web systems, plus consultative office equipment sourcing and maintenance.</p><div className="hero-actions"><a className="button button-orange" href="#pricing">See pricing <ArrowUpRight size={16}/></a><button className="button button-quiet" onClick={() => openQuote()}>Request a quote <ArrowDownRight size={16}/></button></div><div className="hero-meta"><div className="avatar-stack"><span>T</span><span>J</span><span>+</span></div><p><b>One accountable partner.</b><br/>From first sketch to final handover.</p></div></div>
        <div className="hero-visual"><div className="hero-visual-top"><span>TURNJOY / SELECTED WORK</span><span>01 — 04</span></div><div className="hero-image-frame"><img src="/hero-showcase.webp" width="570" height="386" fetchPriority="high" decoding="sync" alt="Business website concept displayed on a laptop"/><div className="image-tag"><span className="tag-dot"/> BUILT FOR WHAT'S NEXT</div></div><div className="hero-caption"><span>Ideas into working systems.</span><span>LAGOS · TOTAL BUSINESS SUPPORT <ArrowUpRight size={13}/></span></div><div className="hero-stamp">TJ<span>✳</span></div></div>
        <div className="hero-index"><span>01</span><span className="index-line"/><span>04</span></div>
      </section>

      <div className="marquee" aria-label="Our services"><div className="marquee-track">{Array.from({ length: 2 }, (_, n) => <div className="marquee-set" key={n}><span>TOTAL BRANDING & IDENTITY</span><b>✳</b><span>DOCUMENTS, PROPOSALS & PRINT</span><b>✳</b><span>SOFTWARE & WEB SYSTEMS</span><b>✳</b><span>EQUIPMENT SOURCING & MAINTENANCE</span><b>✳</b></div>)}</div></div>

      <section className="services section-wrap" id="services"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> WHAT WE DO</div><h2>One partner.<br/><span>Full business support.</span></h2></div><p>We connect brand identity, clean document production, practical web systems and equipment expertise around your needs.</p></div><div className="service-grid">
        {[{ no: '01', title: 'Total branding & identity', pillar: 'Graphic Design & Print Production', text: 'Logo creation, letterheads, brand identity systems, flyers, posters, business cards and campaign assets with consistent visual direction.', icon: PenTool, tags: 'LOGO · LETTERHEAD · BRAND SYSTEM' }, { no: '02', title: 'Documents, proposals & print', pillar: 'Graphic Design & Print Production', text: 'Clean formatting for business documents and proposals, resumes, CVs, ID cards, scanning, photocopying, printing, laminating and binding.', icon: Printer, tags: 'PROPOSALS · CV · PRINT · BIND' }, { no: '03', title: 'Software & web systems', pillar: 'Software & Web Systems', text: 'Business websites, portals, customer dashboards and custom web systems scoped around your workflows.', icon: Code2, tags: 'WEBSITES · PORTALS · SYSTEMS' }, { no: '04', title: 'Office equipment & advisory', pillar: 'Office Equipment Supply & Maintenance', text: 'Consultative equipment sourcing, maintenance, repair and practical advice on choosing the right setup.', icon: Wrench, tags: 'SOURCE · ADVISE · MAINTAIN' }].map(({ no, title, pillar, text, icon: Icon, tags }) => <article className="service-card" key={no}><div className="service-card-top"><span>{no} / 04</span><Icon size={21} strokeWidth={1.6}/></div><h3>{title}</h3><p>{text}</p><div className="service-card-bottom"><span>{tags}</span><button onClick={() => openQuote(pillar)} aria-label={`Request a quote for ${title}`}><ArrowUpRight size={17}/></button></div></article>)}
      </div>
      <div className="setup-selector"><div className="setup-selector-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> SERVICE / SETUP SELECTOR</div><h3>What are you looking to get done?</h3></div><p>Choose a starting point, then request a structured quote or send a quick enquiry.</p></div><div className="need-options">{quoteNeeds.map((need, index) => <button key={need.title} className={`need-option ${selectedNeed?.title === need.title ? 'selected' : ''}`} aria-pressed={selectedNeed?.title === need.title} onClick={() => setSelectedNeed(need)}><span className="need-number">0{index + 1}</span><span><b>{need.title}</b><small>{need.detail}</small></span><ArrowUpRight size={17}/></button>)}</div><div className="selector-actions"><button className="button button-orange" onClick={() => openQuote()}>Request structured quote / order <ArrowUpRight size={16}/></button><button className="button button-quiet" onClick={() => openWhatsApp()}>WhatsApp enquiry <ArrowUpRight size={16}/></button></div>{!waConfigured && <p className="selector-note">Add the business number as <code>VITE_WHATSAPP_NUMBER</code> in your environment to enable direct WhatsApp links. The quote form can prepare a message to copy meanwhile.</p>}</div></section>

      <LazyViewport id="pricing"><Suspense fallback={<div className="pricing-viewport-skeleton" aria-hidden="true"><span /><span /><span /><span /></div>}><PricingSection onQuote={openQuoteSeed}/></Suspense></LazyViewport>

      <section className="work-section" id="work"><div className="section-wrap"><div className="section-heading work-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> WAYS WE HELP</div><h2>Practical ideas.<br/><span>Thoughtful delivery.</span></h2></div><p>Explore the brand, document, print, web and equipment services we tailor to each request.</p></div><div className="filters" role="group" aria-label="Filter service examples">{categories.map(filter => <button key={filter} className={filter === activeFilter ? 'filter active' : 'filter'} onClick={() => setActiveFilter(filter)}>{filter}<span>{String(filter === 'All work' ? projects.length : projects.filter(p => p.category === filter).length).padStart(2, '0')}</span></button>)}</div><div className="project-grid">{visibleProjects.map((project, i) => <article className={`project-card ${i === 0 ? 'project-feature' : ''}`} key={project.title}><a className="project-image" href="#contact" aria-label={`Ask about ${project.title}`}><LazyImage src={project.image} width={project.imageWidth} height={project.imageHeight} alt={project.title}/><span className="project-open"><ArrowUpRight size={19}/></span></a><div className="project-details"><div><span className="project-label">{project.label}</span><h3>{project.title}</h3><p>{project.description}</p></div><ArrowUpRight className="project-arrow" size={18}/></div></article>)}</div><div className="work-footnote"><span className="status-dot"/> BUILT AROUND WHAT YOU NEED <span>— HAVE A PROJECT IN MIND?</span><a href="#contact">Let's talk <ArrowRight size={14}/></a></div></div></section>

      <section className="process section-wrap" id="process"><div className="process-top"><div><div className="eyebrow"><span className="eyebrow-line"/> THE TURNJOY WAY</div><h2>Clear from<br/><span>the first hello.</span></h2></div><div className="process-note"><CircleArrowRight size={23}/><p>Good work starts with a good conversation. Here’s what happens next.</p></div></div><div className="steps"><article className="step"><span className="step-no">01</span><div className="step-icon"><Send size={20}/></div><h3>Tell us what you need</h3><p>Share the goal, the challenge or the half-formed idea. We’ll ask the right questions.</p><span className="step-marker">LISTEN FIRST</span></article><article className="step"><span className="step-no">02</span><div className="step-icon"><Laptop size={20}/></div><h3>Clear quote. Focused work.</h3><p>Get a straightforward quote, then we build, design, print or source what you need.</p><span className="step-marker">MAKE IT REAL</span></article><article className="step"><span className="step-no">03</span><div className="step-icon"><Check size={20}/></div><h3>Delivery & ongoing support</h3><p>We hand over with care and stay available to help keep everything running well.</p><span className="step-marker">STAY IN TOUCH</span></article></div></section>

      <section className="equipment" id="equipment"><div className="section-wrap equipment-layout"><div className="equipment-copy"><div className="eyebrow"><span className="eyebrow-line"/> ADVISORY / SOURCING / SUPPORT</div><h2>The right setup.<br/><span>For your work.</span></h2><p>We source to order, not from a walk-in retail storefront. Tell us how your team works and we’ll help right-size equipment, avoid costly or high-maintenance setups, and plan practical ongoing care.</p><ul><li><Check size={15}/> Laser printers, photocopiers & toners</li><li><Check size={15}/> Laptops, desktops, parts & accessories</li><li><Check size={15}/> Fleet checks, setup advice, servicing & repair</li></ul><button className="button button-outline" onClick={() => openQuote('Office Equipment Supply & Maintenance')}>Plan an equipment setup <ArrowUpRight size={16}/></button><span className="equipment-service-note">Order-based sourcing for startups and established teams.</span></div><div className="equipment-image"><LazyImage src="/images/equipment-supply.webp" width={733} height={207} alt="Office printer, photocopier and laptop options for business equipment sourcing"/><div className="equipment-image-note"><span>SOURCED TO YOUR NEEDS</span><span>01 / 02</span></div><div className="equipment-float"><Wrench size={17}/><span>Good advice first.<br/><b>Equipment that fits.</b></span><ArrowUpRight size={16}/></div></div></div></section>

      <section className="contact section-wrap" id="contact"><div className="contact-intro"><div className="eyebrow"><span className="eyebrow-line"/> YOUR NEXT STEP</div><h2>Let's make<br/><span>it happen.</span></h2><p>Share the outcome you need. We’ll help clarify the scope, quote transparently and agree the best next step.</p><div className="contact-aside"><div className="contact-aside-icon"><ArrowUpRight size={19}/></div><div><span>BASED IN LAGOS, NIGERIA</span><p>Supporting businesses, teams and students across Lagos.</p></div></div><div className="contact-project-links"><span>HOW WE WORK</span><p>Clear advice, scoped to your needs, with delivery, pickup or service location agreed up front.</p><a href="#pricing">Explore pricing <ArrowUpRight size={14}/></a><a href="#/dashboard">Open customer portal <ArrowUpRight size={14}/></a></div></div><div className="quote-form"><div className="form-heading"><span>START A REQUEST</span><span>01 — LET'S TALK</span></div><h3>Tell us what you need.</h3><p className="quote-card-copy">Use our structured form for equipment orders, project details, quantities, timelines and delivery preferences.</p><button className="button button-orange form-submit" onClick={() => openQuote()}>Open quote / order form <ArrowUpRight size={17}/></button><button className="button button-quiet form-whatsapp" onClick={() => openWhatsApp()}>WhatsApp enquiry <ArrowUpRight size={16}/></button><p className="form-note">No online checkout or retail stock—equipment requests are reviewed and sourced to order.</p></div></section>
    </main>

    <footer className="footer"><div className="section-wrap"><div className="footer-main"><div className="footer-brand"><Brand inverse/><p>Total branding, document production,<br/>web systems and office equipment care.<br/>Built in Lagos.</p></div><div className="footer-nav"><span>EXPLORE</span><a href="#services">Services</a><a href="#pricing">Pricing</a><a href="#work">Showcase</a><a href="#process">How it works</a><a href="#equipment">Equipment</a></div><div className="footer-nav"><span>CORE SERVICES</span><a href="#services">Branding & print production <ArrowUpRight size={13}/></a><a href="#pricing">Document & print pricing <ArrowUpRight size={13}/></a><a href="#equipment">Equipment sourcing & care <ArrowUpRight size={13}/></a><a href="#/dashboard">Customer portal <ArrowUpRight size={13}/></a><a href="#/admin">Admin inbox <LockKeyhole size={13}/></a></div><a className="back-top" href="#home">BACK TO TOP <ArrowUpRight size={15}/></a></div><div className="footer-bottom"><span>© 2026 Turnjoy Innovative Services. All rights reserved.</span><span>PROUDLY WORKING ACROSS LAGOS <span className="footer-star">✳</span></span></div></div></footer>
    <nav className="mobile-action-bar" aria-label="Quick enquiry actions"><button className="button button-orange" onClick={() => openQuote()}>Request Quote <ArrowUpRight size={15}/></button><button className="button button-quiet" onClick={() => openWhatsApp()}>WhatsApp <ArrowUpRight size={15}/></button></nav>
    {quoteOpen && <Suspense fallback={<div className="quote-modal-backdrop"><div className="quote-modal-fallback"><span className="modal-skeleton-line"/><span className="modal-skeleton-field"/><span className="modal-skeleton-field"/><span className="modal-skeleton-field"/></div></div>}><QuoteModal initialPillar={quotePillar} initialQuote={quoteSeed} onClose={() => setQuoteOpen(false)}/></Suspense>}
  </div>
}

export default App
