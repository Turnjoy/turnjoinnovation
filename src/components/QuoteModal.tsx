import { useEffect, useState, type FormEvent } from 'react'
import { ArrowUpRight, Copy, X } from 'lucide-react'
import { WHATSAPP_NUMBER } from '../config'
import QuoteBuilder from './QuoteBuilder'
import { computeQuote, describePrintFile, equipmentNeeds, findCatalogueItem, formatNaira, laminateOptions, softwareTiers, type QuoteBuilderValue, type QuoteSeed } from '../data/catalogue'
import { createRequest, sessionAccount, useWorkspace, type ServiceSnapshot } from '../lib/workspace'
import { isSupabaseConfigured } from '../lib/supabase'
import { serviceIntakeApi, type IntakeUpload } from '../data/serviceIntake'

const pillars = [
  'Software & Web Systems',
  'Printing',
  'Office Equipment Supply & Maintenance',
]

type QuoteModalProps = { initialPillar: string; initialQuote?: QuoteSeed; onClose: () => void }

export default function QuoteModal({ initialPillar, initialQuote, onClose }: QuoteModalProps) {
  const seededItem = initialQuote?.serviceId ? findCatalogueItem(initialQuote.serviceId) : null
  const [pillar, setPillar] = useState(() => pillars.includes(initialPillar) ? initialPillar : initialQuote?.pillar ?? '')
  const [builder, setBuilder] = useState<QuoteBuilderValue>(() => ({
    serviceId: seededItem?.id ?? '',
    quantity: initialQuote?.quantity ?? 1,
    laminate: initialQuote?.laminate ?? 'none',
    binding: initialQuote?.binding ?? 'none',
    note: initialQuote?.note ?? '',
    files: initialQuote?.files ?? [],
    intake: initialQuote?.intake ?? {},
    uploads: initialQuote?.uploads ?? [],
  }))
  const [softwareTierId, setSoftwareTierId] = useState(() => softwareTiers.some(tier => tier.id === initialQuote?.serviceId) ? initialQuote?.serviceId ?? 'business-website' : 'business-website')
  const [equipmentNeed, setEquipmentNeed] = useState(equipmentNeeds[0])
  const [preparedMessage, setPreparedMessage] = useState('')
  const [savedNote, setSavedNote] = useState('')
  const [uploadHelp, setUploadHelp] = useState('')
  const { data } = useWorkspace()
  const phoneReady = /^\d{8,15}$/.test(WHATSAPP_NUMBER)
  const computed = pillar === 'Printing' ? computeQuote(builder) : null
  const softwareTier = softwareTiers.find(tier => tier.id === softwareTierId) ?? softwareTiers[0]

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKeyDown)
    document.body.classList.add('modal-open')
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.classList.remove('modal-open')
    }
  }, [onClose])

  const updateBuilder = (next: QuoteBuilderValue) => {
    if (next.serviceId !== builder.serviceId) {
      setBuilder({ ...next, quantity: 1, laminate: 'none', binding: 'none', files: [], intake: {}, uploads: [] })
      return
    }
    setBuilder(next)
  }

  const submitQuote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const account = sessionAccount(data)
    let title = ''
    let serviceDetails: string[] = []
    let estimatedTotal: number | null = null
    let requiresQuote = true
    let express = false
    let serviceSnapshot: ServiceSnapshot | null = null
  let requestAttachments: IntakeUpload[] = []

    if (pillar === 'Printing') {
      const item = computed?.item
      if (!item || !computed) return
      const intakeError = serviceIntakeApi.validate(item.intakeProfile, builder.intake, builder.uploads)
      if (intakeError) { window.alert(intakeError); return }
      const intake = serviceIntakeApi.serialize(item.intakeProfile, builder.intake, builder.uploads)
      requestAttachments = builder.uploads.filter(upload => upload.field === 'print_file' || intake.attachments.some(file => file.field === upload.field))
      if (requestAttachments.some(upload => upload.file.size > 25 * 1024 * 1024)) { setUploadHelp('Each attached file must be 25 MB or smaller.'); return }
      if (requestAttachments.length && !isSupabaseConfigured) { setUploadHelp('File uploads need the connected Supabase storage service. Set up storage before sending this request.'); return }
      if (requestAttachments.length && !account?.id) { setUploadHelp('Sign in or create a customer account to securely send files with your request.'); return }
      setUploadHelp('')
      const laminate = laminateOptions.find(option => option.id === builder.laminate) ?? laminateOptions[0]
      const binding = builder.binding === 'none' ? null : computed.binding?.label ?? builder.binding
      title = item.label
      serviceDetails = [
        `Service group: Printing`,
        item.print ? `${item.print.size} · ${item.print.action} · ${item.print.color} · ${item.print.sides}` : item.group,
        `Quantity/pages: ${computed.quantity}`,
        ...builder.files.map(file => `File: ${describePrintFile(file)}`),
        item.price ? `Unit price: ${formatNaira(item.price)}` : 'Pricing: quote required',
        builder.laminate !== 'none' ? `Laminating: ${laminate.label} — ${formatNaira(laminate.price)}` : '',
        binding ? `Binding: ${binding}` : '',
        ...Object.entries(intake.answers).map(([key, value]) => `${serviceIntakeApi.getSchema(item.intakeProfile).find(field => field.key === key)?.label ?? key}: ${value}`),
        ...intake.attachments.map(file => `Attachment: ${file.name}`),
        builder.note ? `Item note: ${builder.note}` : '',
        computed.total !== null ? `Estimated total: ${formatNaira(computed.total)}` : 'Quote required before production',
      ].filter(Boolean)
      estimatedTotal = computed.total
      requiresQuote = computed.requiresQuote
      express = computed.expressEligible
      serviceSnapshot = {
        label: item.label,
        group: item.group,
        quantity: computed.quantity,
        unitPrice: item.price ?? null,
        total: computed.total,
        requiresQuote: computed.requiresQuote,
        note: builder.note,
        laminate: builder.laminate === 'none' ? 'None' : laminate.label,
        binding: binding ?? 'None',
        files: builder.files.length ? builder.files : undefined,
        intake,
        attachments: intake.attachments,
      }
    } else if (pillar === 'Software & Web Systems') {
      title = `${softwareTier.title} — project quote`
      serviceDetails = [
        `Scope tier: ${softwareTier.title}`,
        ...softwareTier.deliverables.map(item => `Includes: ${item}`),
        'Pricing: project quote based on users, workflows, integrations and launch scope',
      ]
      serviceSnapshot = { label: softwareTier.title, group: 'Software & web systems', quantity: 1, unitPrice: null, total: null, requiresQuote: true, note: '', laminate: 'None', binding: 'None' }
    } else {
      title = `Office equipment — ${equipmentNeed}`
      serviceDetails = [
        `Equipment need: ${equipmentNeed}`,
        'Sourcing model: assess needs first, source to order, then support servicing/repair',
        'Pricing: quote after needs assessment and location review',
      ]
      serviceSnapshot = { label: equipmentNeed, group: 'Office equipment', quantity: 1, unitPrice: null, total: null, requiresQuote: true, note: '', laminate: 'None', binding: 'None' }
    }

    const details = [
      ...serviceDetails,
      ...(String(form.get('details') ?? '').trim() ? [`Details: ${String(form.get('details')).trim()}`] : []),
      ...(String(form.get('quantityTimeline') ?? '').trim() ? [`Quantity / timeline: ${String(form.get('quantityTimeline')).trim()}`] : []),
      `Delivery / pickup / location: ${form.get('fulfilment')}${form.get('location') ? ` — ${form.get('location')}` : ''}`,
    ].join('\n')

    let requestId = ''
    try {
      const request = await createRequest({
        customerId: account?.id ?? null,
        name: String(form.get('name') ?? ''),
        email: String(form.get('email') ?? ''),
        phone: String(form.get('phone') ?? ''),
        location: String(form.get('location') ?? ''),
        pillar,
        title,
        details,
        fulfilment: String(form.get('fulfilment') ?? 'Delivery'),
        source: 'quote-modal',
        express,
        service: serviceSnapshot,
        estimatedTotal,
        requiresQuote,
        attachments: requestAttachments,
      })
      requestId = request.id
      setSavedNote('Request saved — we\'ll be in touch soon.')
    } catch {
      setSavedNote('Could not save the request right now. Please try again.')
      return
    }

    const message = [
      express ? 'Hello Turnjoy, I would like to place an Express Print Now request.' : 'Hello Turnjoy, I would like to request a quote / order.',
      `Service pillar: ${pillar}`,
      `Request: ${title}`,
      ...serviceDetails,
      `Name: ${form.get('name')}`,
      `Phone / WhatsApp: ${form.get('phone')}`,
      `Email: ${form.get('email') || 'Not provided'}`,
      details,
      ...requestAttachments.map(upload => `Attached file: ${upload.file.name}`),
      `Reference: ${requestId}`,
    ].join('\n')

    if (phoneReady) {
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')
      return
    }
    setPreparedMessage(message)
  }

  const copyMessage = async () => {
    try { await navigator.clipboard.writeText(preparedMessage) } catch { /* Keep the prepared message visible for manual copy. */ }
  }

  const submitLabel = pillar === 'Software & Web Systems'
    ? 'Get Project Quote'
    : pillar === 'Office Equipment Supply & Maintenance'
      ? 'Get Equipment Quote'
      : computed?.expressEligible
        ? 'Express Print Now'
        : 'Get Quote'

  return <div className="quote-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="quote-modal" role="dialog" aria-modal="true" aria-labelledby="quote-modal-title">
      <div className="quote-modal-top"><div><span>TURNJOY / NEW ENQUIRY</span><h2 id="quote-modal-title">Let’s get the details.</h2></div><button className="modal-close" onClick={onClose} aria-label="Close quote form"><X size={19}/></button></div>
      <p className="quote-modal-intro">Build a priced print or document order, or tell us about a web system or equipment need. We save every request so you can track it in your dashboard.</p>
      <form className="lead-form" onSubmit={submitQuote}>
        <label className="lead-field lead-wide">Service pillar<select required value={pillar} onChange={event => setPillar(event.target.value)}><option value="" disabled>Select the service you need</option>{pillars.map(item => <option key={item}>{item}</option>)}</select></label>

        {pillar === 'Printing' && <div className="lead-wide quote-builder-wrap"><QuoteBuilder value={builder} onChange={updateBuilder} /></div>}

        {pillar === 'Software & Web Systems' && <label className="lead-field lead-wide">Project scope tier<select value={softwareTierId} onChange={event => setSoftwareTierId(event.target.value)}>{softwareTiers.map(tier => <option key={tier.id} value={tier.id}>{tier.title}</option>)}</select><small className="field-help">{softwareTier.description}</small></label>}

        {pillar === 'Office Equipment Supply & Maintenance' && <label className="lead-field lead-wide">Equipment need<select value={equipmentNeed} onChange={event => setEquipmentNeed(event.target.value)}>{equipmentNeeds.map(need => <option key={need}>{need}</option>)}</select><small className="field-help">We assess needs first, then source equipment to order and support servicing/repair.</small></label>}

        <label className="lead-field">Name<input name="name" autoComplete="name" required placeholder="Your name"/></label>
        <label className="lead-field">Phone / WhatsApp<input name="phone" type="tel" autoComplete="tel" required placeholder="+234…"/></label>
        <label className="lead-field lead-wide">Email <span>(optional)</span><input name="email" type="email" autoComplete="email" placeholder="you@company.com"/></label>
        <label className="lead-field lead-wide">{pillar === 'Printing' ? 'Anything else we should know?' : 'What do you need?'}<textarea name="details" required={pillar !== 'Printing'} rows={3} placeholder={pillar === 'Printing' ? 'Optional extra instructions, references or deadline.' : 'Requirements, references, deadline, brand assets, equipment workload…'}/></label>
        <label className="lead-field lead-wide">Extra quantity / timeline notes <span>(if relevant)</span><input name="quantityTimeline" placeholder="e.g. needed before a specific date"/></label>
        <label className="lead-field">Delivery / pickup<select name="fulfilment" defaultValue="Delivery"><option>Delivery</option><option>Pickup</option><option>On-site service</option><option>Advisory only</option></select></label>
        <label className="lead-field">Location<input name="location" required placeholder="Area / city"/></label>
        <button className="button button-orange lead-submit" type="submit">{phoneReady ? `${submitLabel} via WhatsApp` : submitLabel} <ArrowUpRight size={16}/></button>
        {savedNote && <p className="saved-note" role="status">{savedNote}</p>}
        {uploadHelp && <p className="saved-note" role="status">{uploadHelp} {isSupabaseConfigured && <a href="#/dashboard">Sign in / create account</a>}</p>}
        {preparedMessage && <div className="prepared-message" aria-live="polite"><p>Your enquiry is saved. Copy this message and send it to us on WhatsApp.</p><textarea readOnly value={preparedMessage} aria-label="Prepared enquiry message"/><button className="button button-outline" type="button" onClick={copyMessage}><Copy size={15}/> Copy enquiry</button></div>}
      </form>
    </section>
  </div>
}
