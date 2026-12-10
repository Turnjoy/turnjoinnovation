import type { IntakeAnswers, IntakeProfile, IntakeUpload } from './serviceIntake'

export type PrintSize = 'A4' | 'A3'
export type PrintAction = 'Photocopy' | 'Print'
export type PrintColor = 'Black & White' | 'Coloured'
export type PrintSides = 'Single side' | 'Back & front'
export type CatalogueKind = 'fixed' | 'per-page' | 'print' | 'quote'
export type Pillar = 'Software & Web Systems' | 'Printing' | 'Office Equipment Supply & Maintenance'

export type CatalogueItem = {
  id: string
  label: string
  group: 'Printing'
  intakeProfile?: IntakeProfile
  kind: CatalogueKind
  price?: number
  unit?: string
  description?: string
  print?: {
    size: PrintSize
    action: PrintAction
    color: PrintColor
    sides: PrintSides
  }
}

export type LaminateOption = { id: 'none' | 'a4' | 'a3' | 'id'; label: string; price: number }
export type BindingTier = { id: string; label: string; size: PrintSize; minPages: number; maxPages: number; price: number }

export const laminateOptions: LaminateOption[] = [
  { id: 'none', label: 'No laminating', price: 0 },
  { id: 'a4', label: 'A4 laminating', price: 1000 },
  { id: 'a3', label: 'A3 laminating', price: 1500 },
  { id: 'id', label: 'ID laminating', price: 500 },
]

export const bindingTiers: BindingTier[] = [
  { id: 'a4-1-100', label: 'A4 bind · 1–100 pages', size: 'A4', minPages: 1, maxPages: 100, price: 1000 },
  { id: 'a4-101-200', label: 'A4 bind · 101–200 pages', size: 'A4', minPages: 101, maxPages: 200, price: 2500 },
  { id: 'a4-201-400', label: 'A4 bind · 201–400 pages', size: 'A4', minPages: 201, maxPages: 400, price: 3000 },
  { id: 'a3-1-100', label: 'A3 bind · 1–100 pages', size: 'A3', minPages: 1, maxPages: 100, price: 2000 },
  { id: 'a3-101-200', label: 'A3 bind · 101–200 pages', size: 'A3', minPages: 101, maxPages: 200, price: 3000 },
]

const printItem = (
  id: string,
  label: string,
  price: number,
  size: PrintSize,
  action: PrintAction,
  color: PrintColor,
  sides: PrintSides = 'Single side',
): CatalogueItem => ({
  id,
  label,
  group: 'Printing',
  intakeProfile: 'print',
  kind: 'print',
  price,
  unit: sides === 'Back & front' ? 'per sheet, both sides' : 'per page / copy',
  print: { size, action, color, sides },
})

export const catalogue: CatalogueItem[] = [
  printItem('a4-photocopy-bw', 'A4 Photocopy — Black & White', 100, 'A4', 'Photocopy', 'Black & White'),
  printItem('a4-print-bw', 'A4 Print — Black & White', 400, 'A4', 'Print', 'Black & White'),
  printItem('a4-photocopy-color', 'A4 Photocopy — Coloured', 200, 'A4', 'Photocopy', 'Coloured'),
  printItem('a4-print-color', 'A4 Print — Coloured', 500, 'A4', 'Print', 'Coloured'),
  printItem('a3-photocopy-bw', 'A3 Photocopy — Black & White', 200, 'A3', 'Photocopy', 'Black & White'),
  printItem('a3-print-bw', 'A3 Print — Black & White', 800, 'A3', 'Print', 'Black & White'),
  printItem('a3-photocopy-color', 'A3 Photocopy — Coloured', 400, 'A3', 'Photocopy', 'Coloured'),
  printItem('a3-print-color', 'A3 Print — Coloured', 1000, 'A3', 'Print', 'Coloured'),
  printItem('a4-duplex-bw', 'A4 Printing Back & Front — Black & White', 600, 'A4', 'Print', 'Black & White', 'Back & front'),
  printItem('a4-duplex-color', 'A4 Printing Back & Front — Coloured', 800, 'A4', 'Print', 'Coloured', 'Back & front'),
  printItem('a3-duplex-bw', 'A3 Printing Back & Front — Black & White', 1200, 'A3', 'Print', 'Black & White', 'Back & front'),
  printItem('a3-duplex-color', 'A3 Printing Back & Front — Coloured', 1600, 'A3', 'Print', 'Coloured', 'Back & front'),

  { id: 'modern-resume', label: 'Modern Resume', group: 'Printing', intakeProfile: 'cv', kind: 'fixed', price: 3000, unit: 'per resume', description: 'Clean, professional curriculum vitae formatting.' },
  { id: 'typing-page', label: 'Typing per page', group: 'Printing', intakeProfile: 'document-per-page', kind: 'per-page', price: 1000, unit: 'per page' },
  { id: 'quotation-typing', label: 'Quotation Typing', group: 'Printing', intakeProfile: 'document', kind: 'fixed', price: 1000, unit: 'per quotation' },
  { id: 'cv', label: 'CV (Curriculum Vitae)', group: 'Printing', intakeProfile: 'cv', kind: 'fixed', price: 1000, unit: 'per CV' },
  { id: 'document-editing', label: 'Document Editing', group: 'Printing', intakeProfile: 'document', kind: 'fixed', price: 500, unit: 'per document', description: 'Editing without printing.' },
  { id: 'graphic-design', label: 'Graphic Design', group: 'Printing', intakeProfile: 'artwork', kind: 'fixed', price: 3000, unit: 'per design' },
  { id: 'invoice-design', label: 'Invoice Design', group: 'Printing', intakeProfile: 'artwork', kind: 'fixed', price: 2000, unit: 'per invoice design' },
  { id: 'id-card-design-print', label: 'ID Card Design & Print', group: 'Printing', intakeProfile: 'id-card', kind: 'fixed', price: 4000, unit: 'per card design & print job' },
  { id: 'id-card-print-bw', label: 'ID Card Print — B&W Back', group: 'Printing', intakeProfile: 'id-card', kind: 'fixed', price: 3000, unit: 'per print job' },
  { id: 'id-card-print-color', label: 'ID Card Print — Colored Back', group: 'Printing', intakeProfile: 'id-card', kind: 'fixed', price: 6000, unit: 'per print job' },
  { id: 'change-of-ownership', label: 'Change of Ownership', group: 'Printing', intakeProfile: 'portal', kind: 'fixed', price: 3000, unit: 'per request' },
  { id: 'online-registration', label: 'Online Registration', group: 'Printing', intakeProfile: 'portal', kind: 'fixed', price: 5000, unit: 'per registration' },
  { id: 'result-checking', label: 'Result Checking', group: 'Printing', intakeProfile: 'portal', kind: 'fixed', price: 1000, unit: 'per check' },
  { id: 'binding-material', label: 'Binding Material — E', group: 'Printing', intakeProfile: 'finishing', kind: 'fixed', price: 200, unit: 'per item', description: '₦200 per binding material item.' },
  { id: 'letterhead-design', label: 'Letterhead Design', group: 'Printing', intakeProfile: 'artwork', kind: 'fixed', price: 2000, unit: 'per design' },
  { id: 'scanning', label: 'Scanning per page', group: 'Printing', intakeProfile: 'document-per-page', kind: 'per-page', price: 500, unit: 'per page' },
  { id: 'passport-photo-8pcs', label: 'Passport Photo — 8pcs, 35 × 45mm', group: 'Printing', intakeProfile: 'photo', kind: 'fixed', price: 2000, unit: 'per set' },
  { id: 'passport-photo-visa', label: 'Passport Photo — Visa', group: 'Printing', intakeProfile: 'photo', kind: 'fixed', price: 2000, unit: 'per set' },
  { id: 'full-picture-4x6', label: 'Full Picture Printing — 4 × 6 inches', group: 'Printing', intakeProfile: 'photo', kind: 'fixed', price: 2000, unit: 'per print' },
  { id: 'custom-design', label: 'Custom Design / Print Project', group: 'Printing', intakeProfile: 'artwork', kind: 'quote', description: 'Multi-item campaigns, packaging, signage or unusual print scopes.' },
  { id: 'business-cards', label: 'Business Cards', group: 'Printing', intakeProfile: 'business-card', kind: 'quote', description: 'Custom card design and print quantities are quoted by scope.' },
  { id: 'ats-cv', label: 'ATS-Friendly CV', group: 'Printing', intakeProfile: 'cv', kind: 'fixed', price: 5000, unit: 'per CV' },
  { id: 'id-laminating', label: 'ID Laminating', group: 'Printing', intakeProfile: 'finishing', kind: 'fixed', price: 500, unit: 'per card' },
  { id: 'a4-laminating', label: 'A4 Laminating', group: 'Printing', intakeProfile: 'finishing', kind: 'fixed', price: 1000, unit: 'per sheet' },
  { id: 'a3-laminating', label: 'A3 Laminating', group: 'Printing', intakeProfile: 'finishing', kind: 'fixed', price: 1500, unit: 'per sheet' },
  { id: 'bind-a4-1-100', label: 'A4 Binding (1–100 pages)', group: 'Printing', intakeProfile: 'finishing', kind: 'fixed', price: 1000, unit: 'per copy' },
  { id: 'bind-a4-101-200', label: 'A4 Binding (101–200 pages)', group: 'Printing', intakeProfile: 'finishing', kind: 'fixed', price: 2500, unit: 'per copy' },
  { id: 'bind-a4-201-400', label: 'A4 Binding (201–400 pages)', group: 'Printing', intakeProfile: 'finishing', kind: 'fixed', price: 3000, unit: 'per copy' },
  { id: 'bind-a3-1-100', label: 'A3 Binding (1–100 pages)', group: 'Printing', intakeProfile: 'finishing', kind: 'fixed', price: 2000, unit: 'per copy' },
  { id: 'bind-a3-101-200', label: 'A3 Binding (101–200 pages)', group: 'Printing', intakeProfile: 'finishing', kind: 'fixed', price: 3000, unit: 'per copy' },
  { id: 'flex-sticker', label: 'Flex / Sticker / Labels', group: 'Printing', intakeProfile: 'artwork', kind: 'quote', description: 'Custom flex printing, stickers, vinyl and labels.' },
  { id: 'brochure', label: 'Brochure', group: 'Printing', intakeProfile: 'brochure', kind: 'quote' },
  { id: 'flyer-poster', label: 'Flyer / Poster', group: 'Printing', intakeProfile: 'artwork', kind: 'quote' },
  { id: 'banner-rollup', label: 'Banner / Roll-Up', group: 'Printing', intakeProfile: 'banner', kind: 'quote' },
  { id: 'other-custom-print', label: 'Other Custom Print Job', group: 'Printing', intakeProfile: 'artwork', kind: 'quote' },
]

export const softwareTiers = [
  { id: 'business-website', title: 'Business website', description: 'A fast, polished company website with clear calls to action and quote capture.', deliverables: ['Design & build', 'Mobile responsive', 'Quote/contact flow'] },
  { id: 'portal-dashboard', title: 'Portal or customer dashboard', description: 'A secure client area for requests, documents, messages and account activity.', deliverables: ['User accounts', 'Request tracking', 'Inbox/messaging'] },
  { id: 'custom-system', title: 'Custom web system', description: 'A tailored workflow, internal dashboard or operational tool for your team.', deliverables: ['Workflow mapping', 'Dashboard build', 'Deployment & support'] },
]

export const equipmentNeeds = [
  'Laser printers & photocopiers',
  'Toners, drums & consumables',
  'Computers, laptops & parts',
  'Fleet checks & setup advice',
  'Servicing, repair & maintenance',
]

export type PageSelectionMode = 'all' | 'odd' | 'even' | 'custom'

export type PrintFileEntry = {
  id: string
  name: string
  size: number
  detectedPages: number | null
  mode: PageSelectionMode
  customRange: string
  manualPages: number | null
  copies: number
}

export type QuoteBuilderValue = {
  serviceId: string
  quantity: number
  laminate: LaminateOption['id']
  binding: string
  note: string
  files: PrintFileEntry[]
  intake: IntakeAnswers
  uploads: IntakeUpload[]
}

export type QuoteSeed = {
  pillar: Pillar
  intake?: IntakeAnswers
  serviceId?: string
  quantity?: number
  laminate?: QuoteBuilderValue['laminate']
  binding?: string
  note?: string
  express?: boolean
  files?: PrintFileEntry[]
  uploads?: IntakeUpload[]
}

export type QuoteComputation = {
  item: CatalogueItem | null
  quantity: number
  unitPrice: number | null
  baseAmount: number
  laminate: LaminateOption
  laminateAmount: number
  binding: BindingTier | null
  bindingAmount: number
  total: number | null
  requiresQuote: boolean
  expressEligible: boolean
  quantityLabel: string
}

export function findCatalogueItem(serviceId: string) {
  return catalogue.find(item => item.id === serviceId) ?? null
}

export function bindingOptionsFor(item: CatalogueItem | null) {
  const size = item?.print?.size
  if (!size) return []
  return bindingTiers.filter(tier => tier.size === size)
}

export function computeQuote(value: QuoteBuilderValue): QuoteComputation {
  const item = findCatalogueItem(value.serviceId)
  const quantity = Math.max(0, Math.floor(value.quantity || 0))
  const laminate = laminateOptions.find(option => option.id === value.laminate) ?? laminateOptions[0]
  const empty: QuoteComputation = {
    item,
    quantity,
    unitPrice: item?.price ?? null,
    baseAmount: 0,
    laminate,
    laminateAmount: 0,
    binding: null,
    bindingAmount: 0,
    total: null,
    requiresQuote: true,
    expressEligible: false,
    quantityLabel: item?.kind === 'per-page' ? 'Pages' : item?.kind === 'print' ? 'Pages / copies' : 'Quantity',
  }
  if (!item || item.kind === 'quote' || quantity <= 0) return empty

  if (item.kind !== 'print') {
    const total = (item.price ?? 0) * quantity
    return { ...empty, baseAmount: total, total, requiresQuote: false, expressEligible: false }
  }

  const baseAmount = (item.price ?? 0) * quantity
  const laminateAmount = laminate.price
  let binding: BindingTier | null = null
  let bindingAmount = 0
  let bindingMissing = false
  if (value.binding !== 'none') {
    const options = bindingOptionsFor(item)
    binding = options.find(tier => tier.id === value.binding) ?? null
    if (!binding || quantity < binding.minPages || quantity > binding.maxPages) bindingMissing = true
    else bindingAmount = binding.price
  }
  const total = baseAmount + laminateAmount + bindingAmount
  const overPageQuoteLimit = quantity >= 40
  const requiresQuote = overPageQuoteLimit || bindingMissing
  return {
    ...empty,
    baseAmount,
    laminateAmount,
    binding,
    bindingAmount,
    total,
    requiresQuote,
    expressEligible: !requiresQuote && binding === null,
  }
}

// Ported from the tested printfas calculator: "1, 3-5, 8" style range parsing.
export function parsePageCount(input: string) {
  try {
    const parts = input.split(',').map(part => part.trim()).filter(Boolean)
    let count = 0
    for (const part of parts) {
      if (part.includes('-')) {
        const [start, end] = part.split('-').map(value => parseInt(value.trim(), 10))
        if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) count += end - start + 1
      } else {
        const num = parseInt(part, 10)
        if (!Number.isNaN(num) && num > 0) count += 1
      }
    }
    return count > 0 ? count : 0
  } catch {
    return 0
  }
}

export function pagesForMode(totalPages: number, mode: PageSelectionMode) {
  if (mode === 'odd') return Math.ceil(totalPages / 2)
  if (mode === 'even') return Math.floor(totalPages / 2)
  return totalPages
}

export function fileBillablePages(file: PrintFileEntry) {
  const copies = Math.max(1, Math.floor(file.copies || 1))
  if (file.manualPages !== null && file.manualPages > 0) return file.manualPages * copies
  const base = file.detectedPages && file.detectedPages > 0 ? file.detectedPages : null
  if (file.mode === 'custom') {
    const custom = parsePageCount(file.customRange)
    if (custom > 0) return custom * copies
  }
  if (base === null) return 0
  return pagesForMode(base, file.mode) * copies
}

export function printFilesBillablePages(files: PrintFileEntry[]) {
  return files.reduce((sum, file) => sum + fileBillablePages(file), 0)
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function describePrintFile(file: PrintFileEntry) {
  const billable = fileBillablePages(file)
  const modeLabel = file.mode === 'all' ? 'All pages' : file.mode === 'odd' ? 'Odd pages' : file.mode === 'even' ? 'Even pages' : 'Custom pages'
  const total = file.detectedPages ?? 0
  const detail = file.manualPages !== null && file.manualPages > 0
    ? `manual count ${file.manualPages}`
    : file.mode === 'custom'
      ? `range "${file.customRange}" → ${billable / Math.max(1, file.copies)} page(s)`
      : `${modeLabel.toLowerCase()} of ${total || '?'} → ${billable / Math.max(1, file.copies)} page(s)`
  return `${file.name} — ${detail} × ${file.copies} ${file.copies === 1 ? 'copy' : 'copies'} = ${billable} billable`
}

export function formatNaira(amount: number | null | undefined) {
  if (amount === null || amount === undefined) return 'Quote required'
  return `₦${amount.toLocaleString('en-NG')}`
}

export const quoteGroups = ['Printing'] as const
