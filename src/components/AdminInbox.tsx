import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Inbox, LockKeyhole, MessageSquare, PackageSearch, Search, Send } from 'lucide-react'
import PortalShell from './PortalShell'
import { formatNaira } from '../data/catalogue'
import {
  checkAdminAccess,
  formatRequestDate,
  loginCustomer,
  logoutCustomer,
  markRequestReadForAdmin,
  sendRequestMessage,
  setRequestStatus,
  useWorkspace,
  type RequestStatus,
  type WorkspaceRequest,
} from '../lib/workspace'
import { isSupabaseConfigured } from '../lib/supabase'

const configuredPin = import.meta.env.VITE_ADMIN_PIN
const ADMIN_PIN = typeof configuredPin === 'string' && configuredPin.trim() ? configuredPin.trim() : 'turnjoy-admin'
const statuses: RequestStatus[] = ['New', 'In review', 'Quoted', 'In progress', 'Ready', 'Completed', 'Declined']

function statusClass(status: RequestStatus) {
  return `status-pill status-${status.toLowerCase().replace(/\s+/g, '-')}`
}

export default function AdminInbox({ onHome }: { onHome: () => void }) {
  const { data } = useWorkspace()
  const [unlocked, setUnlocked] = useState(false)
  const [checkingAdmin, setCheckingAdmin] = useState(isSupabaseConfigured)
  const [pin, setPin] = useState('')
  const [authError, setAuthError] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<'All' | RequestStatus>('All')
  const [search, setSearch] = useState('')
  const [reply, setReply] = useState('')

  const requests = useMemo(() => [...data.requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.requests])
  const filteredRequests = useMemo(() => {
    const term = search.trim().toLowerCase()
    return requests.filter(request => {
      const matchesStatus = statusFilter === 'All' || request.status === statusFilter
      const matchesSearch = !term || [request.name, request.email, request.phone, request.title, request.pillar].some(value => value.toLowerCase().includes(term))
      return matchesStatus && matchesSearch
    })
  }, [requests, search, statusFilter])
  const selected = requests.find(request => request.id === selectedId) ?? null

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setCheckingAdmin(false)
      return
    }
    let active = true
    checkAdminAccess()
      .then(ok => { if (active) setUnlocked(ok) })
      .catch(() => { if (active) setUnlocked(false) })
      .finally(() => { if (active) setCheckingAdmin(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (unlocked && selectedId) markRequestReadForAdmin(selectedId)
  }, [unlocked, selectedId, selected?.id])

  const submitAdmin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAuthError('')
    if (isSupabaseConfigured) {
      const form = new FormData(event.currentTarget)
      const account = await loginCustomer(String(form.get('email') ?? ''), String(form.get('password') ?? ''))
      if (!account) {
        setAuthError('Email or password is incorrect.')
        return
      }
      const isAdmin = await checkAdminAccess()
      if (isAdmin) {
        setUnlocked(true)
        return
      }
      await logoutCustomer()
      setAuthError('This account does not have admin access.')
      return
    }
    if (pin.trim() === ADMIN_PIN) {
      setUnlocked(true)
    } else {
      setAuthError('Incorrect admin passcode.')
    }
  }

  if (!unlocked) {
    return <PortalShell eyebrow="ADMIN INBOX" title="Turnjoy request operations." intro="Review customer quotes, orders and messages, update statuses and reply from one local admin workspace." onHome={onHome}>
      <div className="portal-grid portal-auth-grid">
        <section className="portal-card portal-auth-card">
          <div className="portal-card-top"><span>ADMIN ACCESS</span><LockKeyhole size={18} /></div>
          {checkingAdmin ? <p className="portal-fineprint">Checking admin session…</p> : <form className="portal-form" onSubmit={submitAdmin}>
            {isSupabaseConfigured ? <>
              <label>Admin email<input name="email" type="email" autoComplete="email" required autoFocus placeholder="admin@turnjoy.com" /></label>
              <label>Admin password<input name="password" type="password" autoComplete="current-password" required placeholder="Supabase Auth password" /></label>
            </> : <label>Admin passcode<input type="password" value={pin} onChange={event => setPin(event.target.value)} required autoFocus placeholder="Enter passcode" /></label>}
            {authError && <p className="portal-error" role="alert">{authError}</p>}
            <button className="button button-orange" type="submit"><LockKeyhole size={15} /> Open inbox</button>
          </form>}
          <p className="portal-fineprint">{isSupabaseConfigured ? 'Admin access uses Supabase Auth and the profiles.is_admin flag.' : <>This static build uses browser-local persistence. Set <code>VITE_ADMIN_PIN</code> for a custom local demo passcode.</>}</p>
        </section>
        <aside className="portal-card portal-benefits">
          <div className="portal-card-top"><span>{isSupabaseConfigured ? 'ADMIN WORKSPACE' : 'LOCAL WORKSPACE'}</span><Inbox size={18} /></div>
          <ul>
            <li>Inspect incoming quote and order requests.</li>
            <li>Update status from New through Completed.</li>
            <li>Reply to customers in threaded inboxes.</li>
          </ul>
        </aside>
      </div>
    </PortalShell>
  }

  const unread = requests.reduce((sum, request) => sum + request.adminUnread, 0)
  const fresh = requests.filter(request => request.status === 'New').length

  return <PortalShell eyebrow="ADMIN INBOX" title="Requests, statuses and replies." intro={isSupabaseConfigured ? 'Review customer quotes, orders and messages stored in Supabase, update statuses and reply from the admin inbox.' : "A lightweight operations view for the current static deployment. Data is stored in this browser's local workspace."} onHome={onHome}>
    <div className="portal-stats admin-stats">
      <article><span>Total requests</span><b>{requests.length}</b><small>All sources</small></article>
      <article><span>New</span><b>{fresh}</b><small>Needs review</small></article>
      <article><span>Unread customer messages</span><b>{unread}</b><small>Across inbox</small></article>
      <article><span>Quoted / in progress</span><b>{requests.filter(request => ['Quoted', 'In progress', 'Ready'].includes(request.status)).length}</b><small>Active pipeline</small></article>
    </div>

    <div className="portal-split admin-split">
      <section className="portal-card portal-list-card">
        <div className="portal-card-top"><span>INCOMING REQUESTS</span><PackageSearch size={17} /></div>
        <label className="admin-search"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name, phone, title…" /></label>
        <div className="portal-filters admin-filters">{(['All', ...statuses] as const).map(status => <button key={status} className={statusFilter === status ? 'active' : ''} onClick={() => setStatusFilter(status)}>{status}</button>)}</div>
        <div className="portal-request-list">
          {filteredRequests.length === 0 && <p className="portal-empty">No requests match the current filters.</p>}
          {filteredRequests.map(request => <AdminRequestRow key={request.id} request={request} selected={selected?.id === request.id} onSelect={() => setSelectedId(request.id)} />)}
        </div>
      </section>
      <section className="portal-card portal-detail-card">
        {selected ? <AdminRequestDetail request={selected} reply={reply} setReply={setReply} /> : <div className="portal-empty-detail"><MessageSquare size={28} /><h3>Select a request</h3><p>Open a request to inspect details, update its status and reply to the customer.</p></div>}
      </section>
    </div>
  </PortalShell>
}

function AdminRequestRow({ request, selected, onSelect }: { request: WorkspaceRequest; selected: boolean; onSelect: () => void }) {
  return <button className={`portal-request-row ${selected ? 'selected' : ''}`} onClick={onSelect}>
    <span className="portal-request-main">
      <b>{request.title}</b>
      <small>{request.name} · {request.phone || request.email || 'No contact'} · {formatRequestDate(request.createdAt)}</small>
    </span>
    <span className="portal-request-meta">
      <em className={statusClass(request.status)}>{request.status}</em>
      {request.adminUnread > 0 && <b className="unread-dot">{request.adminUnread}</b>}
    </span>
  </button>
}

function AdminRequestDetail({ request, reply, setReply }: { request: WorkspaceRequest; reply: string; setReply: (value: string) => void }) {
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    sendRequestMessage(request.id, 'admin', reply)
    setReply('')
  }
  return <>
    <div className="portal-card-top"><span>REQUEST DETAIL</span><em className={statusClass(request.status)}>{request.status}</em></div>
    <h3>{request.title}</h3>
    <p className="portal-detail-subtitle">{request.pillar} · {request.source === 'quote-modal' ? 'Quote/order form' : 'Customer portal'} · {formatRequestDate(request.createdAt)}</p>
    {request.express && <p className="express-flag">Express Print Now request</p>}
    <div className="admin-status-control">
      <label>Update status
        <select value={request.status} onChange={event => setRequestStatus(request.id, event.target.value as RequestStatus)}>
          {statuses.map(status => <option key={status}>{status}</option>)}
        </select>
      </label>
    </div>
    <dl className="portal-detail-grid">
      <div><dt>Customer</dt><dd>{request.name}<br />{request.phone}<br />{request.email || 'No email'}</dd></div>
      <div><dt>Location / fulfilment</dt><dd>{request.location || 'To confirm'}<br />{request.fulfilment}</dd></div>
      <div><dt>Estimated total</dt><dd>{request.requiresQuote || request.estimatedTotal === null ? 'Quote required' : formatNaira(request.estimatedTotal)}</dd></div>
      {request.service && <div><dt>Service item</dt><dd>{request.service.label}<br />Qty/pages: {request.service.quantity}<br />{request.service.note && <>Note: {request.service.note}</>}</dd></div>}
    </dl>
    {request.details && <div className="portal-details-box"><span>Details</span><p>{request.details}</p></div>}
    <div className="message-thread" aria-live="polite">
      {[...request.messages].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(item => <div key={item.id} className={`message-bubble ${item.sender}`}>
        <span>{item.sender === 'customer' ? request.name : item.sender === 'admin' ? 'Turnjoy' : 'System'} · {formatRequestDate(item.createdAt)}</span>
        <p>{item.body}</p>
      </div>)}
    </div>
    <form className="portal-message-form" onSubmit={send}>
      <textarea value={reply} onChange={event => setReply(event.target.value)} placeholder="Reply to customer…" required rows={3} />
      <button className="button button-orange" type="submit"><Send size={15} /> Send reply</button>
    </form>
  </>
}
