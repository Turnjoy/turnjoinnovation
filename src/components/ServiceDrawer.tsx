import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, Wrench, X } from 'lucide-react'
import QuoteBuilder from './QuoteBuilder'
import {
  bindingTiers,
  catalogue,
  computeQuote,
  equipmentNeeds,
  formatNaira,
  laminateOptions,
  quoteGroups,
  softwareTiers,
  type QuoteBuilderValue,
  type QuoteSeed,
} from '../data/catalogue'

export type ServicePanelId = 'print' | 'software' | 'equipment'

const panelCopy: Record<ServicePanelId, { eyebrow: string; title: string; intro: string }> = {
  print: {
    eyebrow: 'GRAPHIC DESIGN · DOCUMENTS · PRINT',
    title: 'Design, documents and print, priced clearly.',
    intro: 'Pick a service, add pages or finishing, and watch the Naira total update live. Big runs and business cards move to a quick quote.',
  },
  software: {
    eyebrow: 'SOFTWARE & WEB SYSTEMS',
    title: 'Websites, portals and tools, scoped properly.',
    intro: 'Every system is quoted as a project — based on your users, workflows and launch scope. No rigid checkout prices.',
  },
  equipment: {
    eyebrow: 'OFFICE EQUIPMENT ADVISORY, PROCUREMENT & MAINTENANCE',
    title: 'The right equipment, sourced and cared for.',
    intro: 'We assess your needs first, source equipment to order — we are not a retail shop — and support servicing and repairs afterwards.',
  },
}

const PRINT_PILLAR = 'Graphic Design & Print Production'
const SOFTWARE_PILLAR = 'Software & Web Systems'
const EQUIPMENT_PILLAR = 'Office Equipment Supply & Maintenance'

export default function ServiceDrawer({ service, onClose, onQuote }: {
  service: ServicePanelId
  onClose: () => void
  onQuote: (pillar: string, seed?: QuoteSeed) => void
}) {
  const copy = panelCopy[service]
  const [builder, setBuilder] = useState<QuoteBuilderValue>({ serviceId: 'a4-print-color', quantity: 25, laminate: 'none', binding: 'none', note: '', files: [] })
  const computed = computeQuote(builder)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKeyDown)
    document.body.classList.add('modal-open')
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.classList.remove('modal-open')
    }
  }, [onClose])

  const submitPrintQuote = () => {
    if (!computed.item) return
    onQuote(PRINT_PILLAR, {
      pillar: PRINT_PILLAR,
      serviceId: builder.serviceId,
      quantity: builder.quantity,
      laminate: builder.laminate,
      binding: builder.binding,
      note: builder.note,
      files: builder.files.length ? builder.files : undefined,
      express: computed.expressEligible,
    })
    onClose()
  }

  return <div className="service-drawer-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <aside className="service-drawer" role="dialog" aria-modal="true" aria-label={copy.title}>
      <div className="service-drawer-top">
        <div>
          <span className="eyebrow"><span className="eyebrow-line" />{copy.eyebrow}</span>
          <h2>{copy.title}</h2>
          <p>{copy.intro}</p>
        </div>
        <button className="modal-close" onClick={onClose} aria-label="Close service panel"><X size={19} /></button>
      </div>

      {service === 'print' && <>
        <QuoteBuilder value={builder} onChange={setBuilder} />
        <button className="button button-orange builder-submit" onClick={submitPrintQuote} disabled={!computed.item}>
          {computed.requiresQuote ? 'Get Quote' : computed.expressEligible ? 'Express Print Now' : 'Get Quote'} <ArrowUpRight size={16} />
        </button>
        <p className="builder-footnote">Express Print Now is for eligible standard jobs under 40 pages. Printing/photocopying at 40+ pages and Business Cards always move to Get Quote.</p>

        <div className="service-drawer-price">
          <h3>Full price list</h3>
          <div className="price-groups">
            {quoteGroups.map(group => <div className="price-group" key={group}>
              <h4>{group}</h4>
              <div className="price-rows">
                {catalogue.filter(item => item.group === group).map(item => <div className="price-row" key={item.id}>
                  <span>{item.label}</span>
                  <b>{item.kind === 'quote' ? 'Get Quote' : formatNaira(item.price)}</b>
                </div>)}
                {group === 'Photos & finishing' && <>
                  {laminateOptions.filter(option => option.id !== 'none').map(option => <div className="price-row" key={option.id}>
                    <span>{option.label}</span><b>{formatNaira(option.price)}</b>
                  </div>)}
                  {bindingTiers.map(tier => <div className="price-row" key={tier.id}>
                    <span>{tier.label}</span><b>{formatNaira(tier.price)}</b>
                  </div>)}
                </>}
              </div>
            </div>)}
          </div>
          <p className="price-note">All prices are in Nigerian Naira (₦). Add-ons and page counts are confirmed before production.</p>
        </div>
      </>}

      {service === 'software' && <div className="service-drawer-tiers">
        {softwareTiers.map((tier, index) => <article className="tier-card" key={tier.id}>
          <span className="tier-number">0{index + 1}</span>
          <h3>{tier.title}</h3>
          <p>{tier.description}</p>
          <ul>{tier.deliverables.map(item => <li key={item}><Check size={14} /> {item}</li>)}</ul>
          <button className="button button-outline tier-cta" onClick={() => { onQuote(SOFTWARE_PILLAR, { pillar: SOFTWARE_PILLAR, serviceId: tier.id }); onClose() }}>Get Project Quote <ArrowUpRight size={15} /></button>
        </article>)}
        <p className="builder-footnote">Tell us about your users, workflows and timeline in the request form — we reply with a scoped quote.</p>
      </div>}

      {service === 'equipment' && <div className="service-drawer-equipment">
        <ul className="equipment-list">
          <li><Check size={15} /> Laser printers, photocopiers & toners</li>
          <li><Check size={15} /> Laptops, desktops, parts & accessories</li>
          <li><Check size={15} /> Fleet checks, setup advice, servicing & repair</li>
        </ul>
        <div className="equipment-need-list">{equipmentNeeds.map(need => <span key={need}>{need}</span>)}</div>
        <p className="builder-footnote">Share your team size, workload and location — we assess first, then source equipment to order and plan ongoing care.</p>
        <button className="button button-orange builder-submit" onClick={() => { onQuote(EQUIPMENT_PILLAR); onClose() }}>Plan an equipment setup <Wrench size={16} /></button>
      </div>}
    </aside>
  </div>
}
