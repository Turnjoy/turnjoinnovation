import { bindingOptionsFor, catalogue, computeQuote, formatNaira, laminateOptions, quoteGroups, type QuoteBuilderValue } from '../data/catalogue'

const groupOrder = [...quoteGroups]

export default function QuoteBuilder({ value, onChange }: { value: QuoteBuilderValue; onChange: (value: QuoteBuilderValue) => void }) {
  const computed = computeQuote(value)
  const item = computed.item
  const isPrint = item?.kind === 'print'
  const quantityLabel = computed.quantityLabel

  const update = (patch: Partial<QuoteBuilderValue>) => onChange({ ...value, ...patch })

  return <div className="quote-builder">
    <label className="builder-field builder-wide">Service item
      <select value={value.serviceId} onChange={event => update({ serviceId: event.target.value, binding: 'none' })} required>
        <option value="" disabled>Select a service item</option>
        {groupOrder.map(group => <optgroup key={group} label={group}>
          {catalogue.filter(entry => entry.group === group).map(entry => <option key={entry.id} value={entry.id}>{entry.label}{entry.price ? ` — ${formatNaira(entry.price)}` : ' — quote'}</option>)}
        </optgroup>)}
      </select>
    </label>

    {item && <>
      <label className="builder-field">{quantityLabel}
        <input type="number" min={item.kind === 'quote' ? 0 : 1} value={value.quantity} disabled={item.kind === 'quote'} onChange={event => update({ quantity: Number(event.target.value) })}/>
      </label>

      {isPrint && <>
        <label className="builder-field">Laminating
          <select value={value.laminate} onChange={event => update({ laminate: event.target.value as QuoteBuilderValue['laminate'] })}>
            {laminateOptions.map(option => <option key={option.id} value={option.id}>{option.label}{option.price ? ` — ${formatNaira(option.price)}` : ''}</option>)}
          </select>
        </label>
        <label className="builder-field">Binding
          <select value={value.binding} onChange={event => update({ binding: event.target.value })}>
            <option value="none">No binding</option>
            {bindingOptionsFor(item).map(option => <option key={option.id} value={option.id}>{option.label} — {formatNaira(option.price)}</option>)}
          </select>
        </label>
      </>}

      <label className="builder-field builder-wide">Item note <span>(optional)</span>
        <textarea rows={2} value={value.note} onChange={event => update({ note: event.target.value })} placeholder="Paper stock, finishing, deadline, reference number…"/>
      </label>

      <div className="builder-total builder-wide" aria-live="polite">
        <div>
          <span>Estimated total</span>
          <b>{formatNaira(computed.total)}</b>
        </div>
        <div className="builder-total-meta">
          {computed.baseAmount > 0 && <span>Base {formatNaira(computed.baseAmount)}</span>}
          {computed.laminateAmount > 0 && <span>{computed.laminate.label} {formatNaira(computed.laminateAmount)}</span>}
          {computed.bindingAmount > 0 && <span>{computed.binding?.label} {formatNaira(computed.bindingAmount)}</span>}
        </div>
      </div>

      <div className="builder-rules builder-wide">
        {item.kind === 'quote' && <span className="rule-pill rule-quote">Business cards always use Get Quote</span>}
        {isPrint && computed.quantity >= 40 && <span className="rule-pill rule-quote">40+ pages / copies routes to Get Quote</span>}
        {computed.expressEligible && <span className="rule-pill rule-express">Express Print Now eligible under 40 pages</span>}
        {isPrint && computed.quantity > 0 && computed.quantity < 40 && <span className="rule-pill">Standard print jobs under 40 pages can use Express Print Now</span>}
      </div>
    </>}
  </div>
}

