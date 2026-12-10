import { useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { requestAttachmentUrl } from '../lib/backend'
import type { IntakeAttachment } from '../data/serviceIntake'

export default function RequestAttachments({ attachments }: { attachments?: IntakeAttachment[] }) {
  const [busyPath, setBusyPath] = useState('')
  const [error, setError] = useState('')
  if (!attachments?.length) return null

  const openAttachment = async (attachment: IntakeAttachment) => {
    if (!attachment.path) return
    setBusyPath(attachment.path)
    setError('')
    const popup = window.open('about:blank', '_blank')
    if (popup) popup.opener = null
    try {
      const url = await requestAttachmentUrl(attachment.path)
      if (popup) popup.location.href = url
      else window.location.assign(url)
    } catch {
      popup?.close()
      setError(`Could not open ${attachment.name}. Check the request file storage setup.`)
    } finally {
      setBusyPath('')
    }
  }

  return <div className="request-attachments">
    <span>Attached files</span>
    {attachments.map(attachment => <div className="request-attachment" key={`${attachment.field}-${attachment.name}`}>
      <FileText size={15}/><span>{attachment.name}</span>
      {attachment.path ? <button type="button" onClick={() => void openAttachment(attachment)} disabled={busyPath === attachment.path} aria-label={`Download ${attachment.name}`}><Download size={14}/>{busyPath === attachment.path ? 'Preparing…' : 'Download'}</button> : <small>Sign in to upload and retrieve this file.</small>}
    </div>)}
    {error && <p role="status">{error}</p>}
  </div>
}
