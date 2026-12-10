import { useRef, useState } from 'react'
import { Paperclip, Trash2 } from 'lucide-react'
import {
  bindingOptionsFor,
  catalogue,
  computeQuote,
  describePrintFile,
  fileBillablePages,
  formatFileSize,
  formatNaira,
  laminateOptions,
  printFilesBillablePages,
  quoteGroups,
  type PageSelectionMode,
  type PrintFileEntry,
  type QuoteBuilderValue,
} from '../data/catalogue'
import { toPrintFileEntry } from '../lib/pdfPages'
import { serviceIntakeApi, type IntakeProfile, type IntakeUpload } from '../data/serviceIntake'

const groupOrder = [...quoteGroups]
const pageModes: { id: PageSelectionMode; label: string }[] = [
  { id: 'all', label: 'All pages' },
  { id: 'odd', label: 'Odd pages' },
  { id: 'even', label: 'Even pages' },
  { id: 'custom', label: 'Custom pages' },
]

function ServiceIntakeFields({ profile, answers, uploads, onAnswer, onUpload }: {
  profile?: IntakeProfile
  answers: Record<string, string>
  uploads: IntakeUpload[]
  onAnswer: (key: string, value: string) => void
  onUpload: (key: string, files: FileList | null) => void
}) {
  const schema = serviceIntakeApi.getSchema(profile)
  if (!schema.length) return null
  const controlClass = 'w-full rounded-lg border border-white/15 bg-black/20 px-3 py-3 text-sm text-white outline-none transition focus:border-orange-400'
  return <section className="builder-wide service-intake" aria-label="Service request details">
    <div className="service-intake-heading"><h3>Tell us what you need</h3><p>Questions change to match the service you selected. Required fields are marked.</p></div>
    <div className="service-intake-grid">{schema.map(field => {
      const visible = serviceIntakeApi.isVisible(field, answers)
      const required = Boolean(field.required && visible)
      const picked = uploads.filter(upload => upload.field === field.key)
      return <div className={`service-intake-field ${field.type === 'radio' || field.type === 'textarea' || field.type === 'file' ? 'service-intake-wide' : ''} ${visible ? '' : 'service-intake-hidden'}`} key={field.key}>
        <label htmlFor={field.type === 'radio' ? undefined : `intake-${field.key}`}>{field.label}{required && <span aria-hidden="true"> *</span>}</label>
        {field.help && <small>{field.help}</small>}
        {field.type === 'textarea' ? <textarea id={`intake-${field.key}`} className={controlClass} rows={3} value={answers[field.key] ?? ''} required={required} disabled={!visible} placeholder={field.placeholder} onChange={event => onAnswer(field.key, event.target.value)}/> : null}
        {field.type === 'text' || field.type === 'number' || field.type === 'date' ? <input id={`intake-${field.key}`} className={controlClass} type={field.type} min={field.min} value={answers[field.key] ?? ''} required={required} disabled={!visible} placeholder={field.placeholder} onChange={event => onAnswer(field.key, event.target.value)}/> : null}
        {field.type === 'select' ? <select id={`intake-${field.key}`} className={controlClass} value={answers[field.key] ?? ''} required={required} disabled={!visible} onChange={event => onAnswer(field.key, event.target.value)}><option value="">Choose an option</option>{field.options?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : null}
        {field.type === 'radio' ? <fieldset className="service-intake-options" disabled={!visible} aria-required={required}><legend className="sr-only">{field.label}</legend>{field.options?.map((option, index) => <label key={option.value}><input type="radio" name={`intake-${field.key}`} value={option.value} checked={answers[field.key] === option.value} required={required && index === 0} onChange={() => onAnswer(field.key, option.value)}/>{option.label}</label>)}</fieldset> : null}
        {field.type === 'file' ? <><input id={`intake-${field.key}`} type="file" accept={field.accept} multiple={field.multiple} required={required} disabled={!visible} className="service-intake-file" onChange={event => onUpload(field.key, event.target.files)}/>{picked.length > 0 && <p className="service-intake-files">{picked.map(upload => upload.file.name).join(' · ')}</p>}</> : null}
      </div>
    })}</div>
  </section>
}

export default function QuoteBuilder({ value, onChange }: { value: QuoteBuilderValue; onChange: (value: QuoteBuilderValue) => void }) {
  const computed = computeQuote(value)
  const item = computed.item
  const isPrint = item?.kind === 'print'
  const usesPages = item?.kind === 'print' || item?.kind === 'per-page'
  const hasFiles = value.files.length > 0
  const fileBillable = printFilesBillablePages(value.files)
  const quantityLabel = item?.intakeProfile === 'photo' ? 'Photo sets / copies' : item?.intakeProfile === 'id-card' ? 'Number of cards' : computed.quantityLabel
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const update = (patch: Partial<QuoteBuilderValue>) => onChange({ ...value, ...patch })

  const applyFiles = (files: PrintFileEntry[], uploads = value.uploads) => {
    const quantity = files.length > 0 ? printFilesBillablePages(files) : 1
    const names = new Set(files.map(file => file.name.toLowerCase()))
    const retainedUploads = uploads.filter(upload => upload.field !== 'print_file' || names.has(upload.file.name.toLowerCase()))
    onChange({ ...value, files, uploads: retainedUploads, quantity })
  }

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return
    setBusy(true)
    try {
      const seen = new Set(value.files.map(file => file.name.toLowerCase()))
      const additions = Array.from(list).filter(file => !seen.has(file.name.toLowerCase()))
      const entries = await Promise.all(additions.map(toPrintFileEntry))
      applyFiles([...value.files, ...entries], [...value.uploads, ...additions.map(file => ({ field: 'print_file', file }))])
    } finally {
      setBusy(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const patchFile = (id: string, patch: Partial<PrintFileEntry>) => {
    applyFiles(value.files.map(file => file.id === id ? { ...file, ...patch } : file))
  }

  const updateIntake = (key: string, next: string) => onChange({ ...value, intake: { ...value.intake, [key]: next } })
  const updateIntakeUploads = (field: string, files: FileList | null) => onChange({ ...value, uploads: [...value.uploads.filter(upload => upload.field !== field), ...Array.from(files ?? []).map(file => ({ field, file }))] })

  return <div className="quote-builder">
    <label className="builder-field builder-wide">Service item
      <select value={value.serviceId} onChange={event => update({ serviceId: event.target.value, binding: 'none' })} required>
        <option value="" disabled>Select a service item</option>
        {groupOrder.map(group => <optgroup key={group} label={group}>
          {catalogue.filter(entry => entry.group === group).map(entry => <option key={entry.id} value={entry.id}>{entry.label}{entry.price ? ` — ${formatNaira(entry.price)}` : ' — quote'}</option>)}
        </optgroup>)}
      </select>
    </label>

    {item && <ServiceIntakeFields profile={item.intakeProfile} answers={value.intake} uploads={value.uploads} onAnswer={updateIntake} onUpload={updateIntakeUploads}/>}

    {item && <>
      {usesPages && <div className="builder-field builder-wide print-files">
        <span className="print-files-label">Your file <span>(optional — speeds up quoting)</span></span>
        <input ref={fileInputRef} type="file" multiple accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" className="print-file-input" onChange={event => void addFiles(event.target.files)}/>
        <button type="button" className="button button-quiet print-file-add" onClick={() => fileInputRef.current?.click()} disabled={busy}>
          <Paperclip size={15}/> {busy ? 'Reading file…' : 'Attach print file(s)'}
        </button>
        <p className="field-help">PDF page counts are detected automatically. Choose which pages to print and we bill only those — or type the count yourself.</p>

        {hasFiles && <div className="print-file-list">
          {value.files.map(file => {
            const billable = fileBillablePages(file)
            return <div className="print-file-card" key={file.id}>
              <div className="print-file-head">
                <span className="print-file-name" title={file.name}>{file.name}</span>
                <span className="print-file-meta">{formatFileSize(file.size)}{file.detectedPages ? ` · ${file.detectedPages} page${file.detectedPages === 1 ? '' : 's'} detected` : ' · pages not detected'}</span>
                <button type="button" className="print-file-remove" onClick={() => applyFiles(value.files.filter(entry => entry.id !== file.id), value.uploads.filter(upload => upload.field !== 'print_file' || upload.file.name.toLowerCase() !== file.name.toLowerCase()))} aria-label={`Remove ${file.name}`}><Trash2 size={14}/></button>
              </div>
              <div className="print-file-controls">
                <label>Pages to print
                  <select value={file.mode} onChange={event => patchFile(file.id, { mode: event.target.value as PageSelectionMode })}>
                    {pageModes.map(mode => <option key={mode.id} value={mode.id}>{mode.label}</option>)}
                  </select>
                </label>
                {file.mode === 'custom' && <label>Page numbers / ranges
                  <input type="text" value={file.customRange} placeholder="e.g. 1, 3-5, 8" onChange={event => patchFile(file.id, { customRange: event.target.value })}/>
                </label>}
                <label>Manual page count <span>(optional)</span>
                  <input type="number" min={0} value={file.manualPages ?? ''} placeholder="Auto" onChange={event => patchFile(file.id, { manualPages: event.target.value === '' ? null : Math.max(0, Number(event.target.value)) })}/>
                </label>
                <label>Copies
                  <input type="number" min={1} value={file.copies} onChange={event => patchFile(file.id, { copies: Math.max(1, Number(event.target.value) || 1) })}/>
                </label>
              </div>
              <p className="print-file-billable">{describePrintFile(file)}{billable === 0 && file.detectedPages === null && file.mode !== 'custom' ? ' — enter a manual page count or custom range' : ''}</p>
            </div>
          })}
          <p className="print-file-total">Billable pages from files: <b>{fileBillable}</b>{hasFiles && ' (used as quantity below)'}</p>
        </div>}
      </div>}

      <label className="builder-field">{quantityLabel}
        <input type="number" min={1} value={value.quantity} disabled={hasFiles} onChange={event => update({ quantity: Math.max(1, Number(event.target.value) || 1) })}/>
      </label>
      {hasFiles && <p className="field-help builder-wide">Quantity is set from your files — adjust per-file pages, ranges or copies above.</p>}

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
        {item.kind === 'quote' && <span className="rule-pill rule-quote">Custom print work is quoted before production</span>}
        {isPrint && computed.quantity >= 40 && <span className="rule-pill rule-quote">40+ pages / copies routes to Get Quote</span>}
        {computed.expressEligible && <span className="rule-pill rule-express">Express Print Now eligible under 40 pages</span>}
        {isPrint && computed.quantity > 0 && computed.quantity < 40 && <span className="rule-pill">Standard print jobs under 40 pages can use Express Print Now</span>}
      </div>
    </>}
  </div>
}
