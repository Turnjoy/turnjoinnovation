import { useState } from 'react'
import { ArrowUpRight, Check, Printer, ShieldCheck, Zap } from 'lucide-react'
import QuoteBuilder from './QuoteBuilder'
import { bindingTiers, catalogue, computeQuote, equipmentNeeds, formatNaira, laminateOptions, printFilesBillablePages, softwareTiers, type QuoteBuilderValue, type QuoteSeed } from '../data/catalogue'

export default function PricingSection({ onQuote }: { onQuote: (seed: QuoteSeed) => void }) {
  const [value, setValue] = useState<QuoteBuilderValue>({ serviceId: 'a4-print-color', quantity: 25, laminate: 'none', binding: 'none', note: '', files: [] })
  const computed = computeQuote(value)
  const groups = ['Print & photocopy', 'Documents & design', 'Photos & finishing', 'Business cards'] as const

  const updateBuilder = (next: QuoteBuilderValue) => {
    if (next.serviceId !== value.serviceId) {
      const kind = catalogue.find(item => item.id === next.serviceId)?.kind
      const filePages = next.files.length > 0 ? printFilesBillablePages(next.files) : 0
      setValue({ ...next, quantity: kind === 'print' ? (filePages > 0 ? filePages : 25) : kind === 'per-page' ? (filePages > 0 ? filePages : 1) : 1, binding: 'none' })
      return
    }
    setValue(next)
  }

  const requestQuote = () => {
    if (!computed.item) return
    onQuote({
      pillar: 'Graphic Design & Print Production',
      serviceId: value.serviceId,
      quantity: value.quantity,
      laminate: value.laminate,
      binding: value.binding,
      note: value.note,
      files: value.files.length ? value.files : undefined,
      express: computed.expressEligible,
    })
  }

  return <section className="pricing-section section-wrap">
    <div className="section-heading is-visible">
      <div>
        <div className="eyebrow"><span className="eyebrow-line" /> PRICING / ORDER BUILDER</div>
        <h2>Clear Naira pricing.<br /><span>Fast print logic.</span></h2>
      </div>
      <p>Build a print or document order, see the live total, and send it straight into a structured request. Larger print runs and business cards are quoted.</p>
    </div>

    <div className="pricing-layout">
      <div className="pricing-builder panel-card">
        <div className="panel-card-top"><span>01 / AUTO-CALCULATOR</span><Zap size={17} /></div>
        <h3>Build your print order</h3>
        <QuoteBuilder value={value} onChange={updateBuilder} />
        <button className="button button-orange builder-submit" onClick={requestQuote} disabled={!computed.item}>
          {computed.requiresQuote ? 'Get Quote' : computed.expressEligible ? 'Express Print Now' : 'Get Quote'} <ArrowUpRight size={16} />
        </button>
        <p className="builder-footnote">Express Print Now is for eligible standard jobs under 40 pages. Printing/photocopying at 40+ pages and Business Cards always move to Get Quote.</p>
      </div>

      <div className="price-list panel-card">
        <div className="panel-card-top"><span>02 / FULL PRICE LIST</span><Printer size={17} /></div>
        <h3>Documents, print & finishing</h3>
        <div className="price-groups">
          {groups.map(group => <div className="price-group" key={group}>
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
    </div>

    <div className="software-tiers">
      <div className="section-heading software-tier-heading is-visible">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> SOFTWARE & WEB SYSTEMS</div>
          <h2>Scope tiers,<br /><span>not guesswork.</span></h2>
        </div>
        <p>Every web system starts with a project quote based on users, workflows, integrations and launch scope.</p>
      </div>
      <div className="tier-grid">
        {softwareTiers.map((tier, index) => <article className="tier-card" key={tier.id}>
          <span className="tier-number">0{index + 1}</span>
          <h3>{tier.title}</h3>
          <p>{tier.description}</p>
          <ul>{tier.deliverables.map(item => <li key={item}><Check size={14} /> {item}</li>)}</ul>
          <button className="button button-outline tier-cta" onClick={() => onQuote({ pillar: 'Software & Web Systems', serviceId: tier.id })}>Get Project Quote <ArrowUpRight size={15} /></button>
        </article>)}
      </div>
      <div className="equipment-price-note"><ShieldCheck size={18} /><p>Office equipment is sourced to order after a needs assessment—there is no retail stock list or rigid checkout price. Tell us the team size, workload and location for a sourced quote.</p></div>
      <div className="equipment-need-list">{equipmentNeeds.map(need => <span key={need}>{need}</span>)}</div>
    </div>
  </section>
}
