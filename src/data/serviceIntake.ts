export type IntakeFieldType = 'text' | 'textarea' | 'number' | 'date' | 'select' | 'radio' | 'file'
export type IntakeCondition = { field: string; equals: string }
export type IntakeField = {
  key: string
  label: string
  type: IntakeFieldType
  required?: boolean
  placeholder?: string
  help?: string
  min?: number
  multiple?: boolean
  accept?: string
  options?: { value: string; label: string }[]
  when?: IntakeCondition
}
export type IntakeUpload = { field: string; file: File }
export type IntakeAttachment = { field: string; name: string; size: number; contentType: string; path?: string }
export type IntakeSubmission = { schemaVersion: number; profile: string; answers: IntakeAnswers; attachments: IntakeAttachment[] }
export type IntakeProfile = 'print' | 'artwork' | 'banner' | 'business-card' | 'brochure' | 'document' | 'document-per-page' | 'cv' | 'photo' | 'id-card' | 'portal' | 'finishing'
export type IntakeAnswers = Record<string, string>

const designFields: IntakeField[] = [
  { key: 'design_status', label: 'Do you already have the design?', type: 'radio', required: true, options: [{ value: 'have', label: 'Yes, I have finished artwork' }, { value: 'need', label: 'No, I need a design' }] },
  { key: 'design_file', label: 'Upload your design', type: 'file', accept: '.pdf,.png,.jpg,.jpeg,.svg,.ai,.psd,.eps', multiple: true, required: true, when: { field: 'design_status', equals: 'have' }, help: 'PDF, PNG, JPG, SVG, AI, PSD or EPS.' },
  { key: 'design_brief', label: 'What should we design?', type: 'textarea', required: true, when: { field: 'design_status', equals: 'need' }, placeholder: 'Purpose, style, audience, wording, colours and references.' },
  { key: 'logo_status', label: 'Do you have a logo?', type: 'radio', required: true, options: [{ value: 'have', label: 'Yes, I have a logo' }, { value: 'need', label: 'No logo yet' }] },
  { key: 'logo_file', label: 'Upload your logo', type: 'file', accept: '.png,.jpg,.jpeg,.svg,.pdf,.ai,.eps', required: true, when: { field: 'logo_status', equals: 'have' } },
  { key: 'logo_plan', label: 'What should we do about the logo?', type: 'radio', required: true, when: { field: 'logo_status', equals: 'need' }, options: [{ value: 'design', label: 'Design a logo for me' }, { value: 'omit', label: 'Continue without a logo' }] },
  { key: 'logo_brief', label: 'Logo design brief', type: 'textarea', required: true, when: { field: 'logo_plan', equals: 'design' }, placeholder: 'Business name, what you do, preferred style/colours and symbol ideas.' },
  { key: 'business_name', label: 'Business or organisation name', type: 'text', placeholder: 'Name to appear in the design' },
  { key: 'dimensions', label: 'Finished size / dimensions', type: 'text', placeholder: 'For example, 6 ft x 3 ft' },
  { key: 'orientation', label: 'Orientation', type: 'select', options: [{ value: 'Any', label: 'No preference' }, { value: 'Landscape', label: 'Landscape' }, { value: 'Portrait', label: 'Portrait' }] },
  { key: 'exact_copy', label: 'Exact wording and contact details', type: 'textarea', placeholder: 'Paste final text, phone, address, social links, dates or prices.' },
  { key: 'brand_style', label: 'Colours and style', type: 'textarea', placeholder: 'Preferred colours, mood or examples you like.' },
  { key: 'material', label: 'Material / finish', type: 'text', placeholder: 'For example, indoor flex, outdoor flex, matte or gloss' },
  { key: 'deadline', label: 'When do you need it?', type: 'date' },
  { key: 'reference_files', label: 'Reference files (optional)', type: 'file', accept: '.pdf,.png,.jpg,.jpeg,.svg', multiple: true },
  { key: 'notes', label: 'Additional instructions', type: 'textarea' },
]

const profiles: Record<IntakeProfile, IntakeField[]> = {
  print: [
    { key: 'paper_stock', label: 'Paper / stock preference', type: 'text', placeholder: 'Optional — e.g. 80gsm, card, glossy' },
    { key: 'deadline', label: 'When do you need it?', type: 'date' },
  ],
  artwork: designFields,
  banner: [...designFields, { key: 'banner_type', label: 'Banner type', type: 'select', required: true, options: [{ value: 'Flex banner', label: 'Flex banner' }, { value: 'Roll-up stand', label: 'Roll-up stand' }, { value: 'Other signage', label: 'Other signage' }] }, { key: 'mounting', label: 'Mounting / stand requirement', type: 'text', placeholder: 'Eyelets, pole pockets, stand, installation, etc.' }, { key: 'sides', label: 'Printed sides', type: 'select', options: [{ value: 'One side', label: 'One side' }, { value: 'Both sides', label: 'Both sides' }] }],
  'business-card': [...designFields, { key: 'card_contacts', label: 'Names, roles and contact details for the cards', type: 'textarea', required: true, placeholder: 'List each person and their exact details.' }, { key: 'card_finish', label: 'Card stock / finish', type: 'text', placeholder: 'Optional finish or card stock preference' }],
  brochure: [...designFields, { key: 'brochure_pages', label: 'Number of pages / panels', type: 'number', min: 1 }, { key: 'fold_style', label: 'Fold style', type: 'text', placeholder: 'Bi-fold, tri-fold, booklet, or not sure' }],
  'document-per-page': [
    { key: 'instructions', label: 'Typing / scanning instructions', type: 'textarea', placeholder: 'Formatting, language or scan preferences.' },
    { key: 'deadline', label: 'When do you need it?', type: 'date' },
  ],
  document: [
    { key: 'work_type', label: 'What do you need done?', type: 'select', required: true, options: [{ value: 'Typing', label: 'Type from notes / draft' }, { value: 'Editing', label: 'Edit or format my document' }, { value: 'Formatting', label: 'Format a document' }, { value: 'Other', label: 'Other document work' }] },
    { key: 'source_files', label: 'Upload notes or the current document', type: 'file', accept: '.pdf,.doc,.docx,.txt,.rtf,.png,.jpg,.jpeg', multiple: true },
    { key: 'instructions', label: 'Instructions, language and formatting preferences', type: 'textarea', placeholder: 'Tell us what needs typing, correcting or formatting.' },
    { key: 'deadline', label: 'When do you need it?', type: 'date' },
  ],
  cv: [
    { key: 'cv_work_type', label: 'CV service', type: 'select', required: true, options: [{ value: 'Build new CV', label: 'Build a new CV from my details' }, { value: 'Improve existing CV', label: 'Improve / format an existing CV' }, { value: 'ATS CV', label: 'ATS-friendly CV' }] },
    { key: 'full_name', label: 'Full name', type: 'text', required: true },
    { key: 'target_role', label: 'Target role / industry', type: 'text', required: true },
    { key: 'career_details', label: 'Experience, education, skills and achievements', type: 'textarea', required: true, placeholder: 'Share your work history, education, skills and career summary.' },
    { key: 'cv_files', label: 'Upload an existing CV or credentials (optional)', type: 'file', accept: '.pdf,.doc,.docx,.png,.jpg,.jpeg', multiple: true },
    { key: 'deadline', label: 'When do you need it?', type: 'date' },
  ],
  photo: [
    { key: 'photo_files', label: 'Upload your photo(s)', type: 'file', accept: 'image/*', multiple: true, required: true },
    { key: 'photo_size', label: 'Photo size / type', type: 'select', required: true, options: [{ value: 'Passport 35 x 45mm', label: 'Passport 35 x 45mm' }, { value: 'Visa', label: 'Visa photo' }, { value: '4 x 6 inches', label: '4 x 6 inch print' }, { value: 'Other', label: 'Other size' }] },
    { key: 'background', label: 'Background', type: 'select', options: [{ value: 'Keep original', label: 'Keep original' }, { value: 'White', label: 'White' }, { value: 'Red', label: 'Red' }, { value: 'Blue', label: 'Blue' }] },
    { key: 'retouch', label: 'Retouch / background cleanup?', type: 'radio', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }] },
    { key: 'notes', label: 'Additional instructions', type: 'textarea' },
  ],
  'id-card': [
    { key: 'design_status', label: 'Do you already have the ID card design?', type: 'radio', required: true, options: [{ value: 'have', label: 'Yes, I have a design' }, { value: 'need', label: 'No, design it for me' }] },
    { key: 'design_file', label: 'Upload the ID card design', type: 'file', accept: '.pdf,.png,.jpg,.jpeg,.svg', required: true, when: { field: 'design_status', equals: 'have' } },
    { key: 'design_brief', label: 'Describe the ID card design', type: 'textarea', required: true, when: { field: 'design_status', equals: 'need' } },
    { key: 'business_name', label: 'Business / organisation name', type: 'text', required: true },
    { key: 'logo_status', label: 'Do you have a logo?', type: 'radio', required: true, options: [{ value: 'have', label: 'Yes' }, { value: 'need', label: 'No' }] },
    { key: 'logo_file', label: 'Upload your logo', type: 'file', accept: 'image/*,.pdf,.svg', required: true, when: { field: 'logo_status', equals: 'have' } },
    { key: 'logo_plan', label: 'Logo option', type: 'radio', required: true, when: { field: 'logo_status', equals: 'need' }, options: [{ value: 'design', label: 'Design a logo' }, { value: 'omit', label: 'No logo' }] },
    { key: 'staff_details', label: 'Names, roles and details for each card', type: 'textarea', required: true, placeholder: 'List the information for each person.' },
    { key: 'staff_photos', label: 'Staff photos (optional)', type: 'file', accept: 'image/*', multiple: true },
    { key: 'notes', label: 'Additional instructions', type: 'textarea' },
  ],
  portal: [
    { key: 'applicant_name', label: 'Applicant name', type: 'text', required: true },
    { key: 'portal_details', label: 'Registration / ownership / result details', type: 'textarea', required: true },
    { key: 'supporting_files', label: 'Supporting documents (optional)', type: 'file', accept: '.pdf,.png,.jpg,.jpeg', multiple: true },
    { key: 'secure_data_notice', label: 'Security', type: 'radio', required: true, options: [{ value: 'understood', label: 'I will not upload or send passwords or one-time codes' }] },
    { key: 'instructions', label: 'Additional instructions', type: 'textarea' },
  ],
  finishing: [
    { key: 'source_files', label: 'Upload the document / artwork (optional)', type: 'file', accept: '.pdf,.doc,.docx,.png,.jpg,.jpeg', multiple: true },
    { key: 'format_size', label: 'Size / format', type: 'text', placeholder: 'A4, A3, ID, page count, etc.' },
    { key: 'notes', label: 'Instructions / finishing preference', type: 'textarea' },
  ],
}

export const serviceIntakeApi = {
  profiles,
  registerProfile(name: string, fields: IntakeField[]) { profiles[name as IntakeProfile] = fields },
  getSchema(profile?: IntakeProfile) { return profile ? profiles[profile] ?? [] : [] },
  isVisible(field: IntakeField, answers: IntakeAnswers) { return !field.when || answers[field.when.field] === field.when.equals },
  validate(profile: IntakeProfile | undefined, answers: IntakeAnswers, uploads: IntakeUpload[]) {
    for (const field of this.getSchema(profile)) {
      if (!this.isVisible(field, answers)) continue
      const fieldUploads = uploads.filter(upload => upload.field === field.key)
      if (field.type === 'file' && fieldUploads.some(upload => upload.file.size > 25 * 1024 * 1024)) return `Each file for “${field.label}” must be 25 MB or smaller.`
      if (!field.required) continue
      if (field.type === 'file' ? fieldUploads.length === 0 : !answers[field.key]?.trim()) return `Please complete “${field.label}”.`
    }
    return ''
  },
  serialize(profile: IntakeProfile | undefined, answers: IntakeAnswers, uploads: IntakeUpload[]) {
    const fields = this.getSchema(profile)
    const visible = fields.filter(field => this.isVisible(field, answers))
    const values = Object.fromEntries(visible.filter(field => field.type !== 'file' && answers[field.key]?.trim()).map(field => [field.key, answers[field.key].trim()]))
    const attachments: IntakeAttachment[] = uploads.filter(upload => visible.some(field => field.key === upload.field && field.type === 'file')).map(({ field, file }) => ({ field, name: file.name, size: file.size, contentType: file.type || 'application/octet-stream' }))
    return { schemaVersion: 1, profile: profile ?? 'generic', answers: values, attachments }
  },
}
