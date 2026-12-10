import RequestAttachments from './RequestAttachments'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CircleCheck, Clock3, Inbox, LogOut, Mail, MessageSquare, PackageSearch, Plus, Send } from 'lucide-react'
import PortalShell from './PortalShell'
import { formatNaira } from '../data/catalogue'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  customerRequests,
  formatRequestDate,
  loginCustomer,
  logoutCustomer,
  markRequestReadForCustomer,
  registerCustomer,
  sendRequestMessage,
  sessionAccount,
  useWorkspace,
  type CustomerAccount,
  type RequestStatus,
  type WorkspaceRequest,
} from '../lib/workspace'

const statuses: RequestStatus[] = ['New', 'In review', 'Quoted', 'In progress', 'Ready', 'Completed', 'Declined']

function statusClass(status: RequestStatus) {
  return `status-pill status-${status.toLowerCase().replace(/\s+/g, '-')}`
}

function requestActivity(request: WorkspaceRequest) {
  return request.messages[request.messages.length - 1]?.createdAt ?? request.updatedAt
}

export default function CustomerDashboard({ onHome, onNewRequest }: { onHome: () => void; onNewRequest: () => void }) {
  const { data, loading } = useWorkspace()
  const account = sessionAccount(data)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [authError, setAuthError] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<'overview' | 'requests' | 'inbox'>('overview')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<'All' | RequestStatus>('All')
  const [message, setMessage] = useState('')

  const requests = useMemo(() => account ? customerRequests(data, account) : [], [account, data])
  const filteredRequests = useMemo(() => statusFilter === 'All' ? requests : requests.filter(request => request.status === statusFilter), [requests, statusFilter])
  const conversationRequests = useMemo(() => [...requests].sort((a, b) => requestActivity(b).localeCompare(requestActivity(a))), [requests])
  const selected = requests.find(request => request.id === selectedId) ?? null

  useEffect(() => {
    if (selectedId) markRequestReadForCustomer(selectedId)
  }, [selectedId, selected?.id])

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAuthError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    try {
      if (mode === 'register') {
        const password = String(form.get('password') ?? '')
        const confirm = String(form.get('confirm') ?? '')
        if (password.length < 8) throw new Error('Password must be at least 8 characters.')
        if (password !== confirm) throw new Error('Passwords do not match.')
        await registerCustomer({
          name: String(form.get('name') ?? ''),
          email: String(form.get('email') ?? ''),
          phone: String(form.get('phone') ?? ''),
          password,
        })
      } else {
        const found = await loginCustomer(String(form.get('email') ?? ''), String(form.get('password') ?? ''))
        if (!found) throw new Error('Email or password is incorrect.')
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to sign in right now.')
    } finally {
      setBusy(false)
    }
  }

  if (!account) {
    if (loading) {
      return <PortalShell eyebrow="CUSTOMER DASHBOARD" title="Checking your account." intro="One moment while we look you up." onHome={onHome}>
        <section className="portal-card"><p className="portal-fineprint">Please wait while we check your session…</p></section>
      </PortalShell>
    }
    return <PortalShell eyebrow="CUSTOMER DASHBOARD" title="Your requests, quotes and messages." intro="Sign in or create an account to track your print, design, document and equipment requests — and message us anytime." onHome={onHome}>
      <div className="portal-grid portal-auth-grid">
        <section className="portal-card portal-auth-card">
          <div className="portal-card-top"><span>ACCOUNT ACCESS</span><Mail size={18} /></div>
          <div className="auth-tabs" role="tablist" aria-label="Account access">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setAuthError('') }}>Sign in</button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setAuthError('') }}>Register</button>
          </div>
          <form className="portal-form" onSubmit={submitAuth}>
            {mode === 'register' && <label>Your name<input name="name" autoComplete="name" required placeholder="Full name" /></label>}
            <label>Email<input name="email" type="email" autoComplete="email" required placeholder="you@company.com" /></label>
            {mode === 'register' && <label>Phone / WhatsApp<input name="phone" type="tel" autoComplete="tel" required placeholder="+234…" /></label>}
            <label>Password<input name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required minLength={mode === 'register' ? 8 : 1} placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'} /></label>
            {mode === 'register' && <label>Confirm password<input name="confirm" type="password" autoComplete="new-password" required minLength={8} placeholder="Repeat password" /></label>}
            {authError && <p className="portal-error" role="alert">{authError}</p>}
            <button className="button button-orange" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'} <Send size={15} /></button>
          </form>
          <p className="portal-fineprint">{isSupabaseConfigured ? 'Your requests and messages are saved to your account.' : 'Your requests and messages are saved in this browser — sign in on the same device to see them.'}</p>
        </section>
        <aside className="portal-card portal-benefits">
          <div className="portal-card-top"><span>WHY USE YOUR DASHBOARD</span><Inbox size={18} /></div>
          <ul>
            <li><CircleCheck size={16} /> Track quotes, print jobs and equipment requests.</li>
            <li><CircleCheck size={16} /> See status updates without chasing on WhatsApp.</li>
            <li><CircleCheck size={16} /> Send documents, references and questions in one thread.</li>
          </ul>
          <button className="button button-outline" onClick={onNewRequest}><Plus size={15} /> Start a new request</button>
        </aside>
      </div>
    </PortalShell>
  }

  const unreadMessages = requests.reduce((sum, request) => sum + request.customerUnread, 0)
  const activeRequests = requests.filter(request => !['Completed', 'Declined'].includes(request.status)).length
  const completedRequests = requests.filter(request => request.status === 'Completed').length

  return <PortalShell eyebrow="CUSTOMER DASHBOARD" title={`Welcome back, ${account.name.split(' ')[0]}.`} intro="See your Turnjoy requests, check where things stand and reply to updates — all in one place." onHome={onHome}>
    <div className="portal-actions">
      <button className="button button-orange" onClick={onNewRequest}><Plus size={15} /> New request</button>
      <button className="button button-quiet" onClick={() => logoutCustomer()}><LogOut size={15} /> Sign out</button>
    </div>

    <div className="portal-tabs" role="tablist" aria-label="Dashboard sections">
      {(['overview', 'requests', 'inbox'] as const).map(item => <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{item === 'overview' ? 'Dashboard' : item === 'requests' ? 'My requests' : 'Messages'}</button>)}
    </div>

    {tab === 'overview' && <>
      <div className="portal-stats">
        <article><span>Total requests</span><b>{requests.length}</b><small>Quotes and orders</small></article>
        <article><span>Active</span><b>{activeRequests}</b><small>Awaiting update or production</small></article>
        <article><span>Unread messages</span><b>{unreadMessages}</b><small>From Turnjoy</small></article>
        <article><span>Completed</span><b>{completedRequests}</b><small>Delivered or closed</small></article>
      </div>
      <section className="portal-card portal-recent">
        <div className="portal-card-top"><span>RECENT ACTIVITY</span><Clock3 size={17} /></div>
        {requests.length === 0 ? <EmptyRequests onNewRequest={onNewRequest} /> : <div className="portal-request-list compact">{requests.slice(0, 5).map(request => <RequestRow key={request.id} request={request} selected={false} onSelect={() => { setSelectedId(request.id); setTab('inbox') }} />)}</div>}
      </section>
    </>}

    {(tab === 'requests' || tab === 'inbox') && <div className="portal-split">
      <section className="portal-card portal-list-card">
        <div className="portal-card-top"><span>{tab === 'requests' ? 'REQUESTS' : 'CONVERSATIONS'}</span><PackageSearch size={17} /></div>
        {tab === 'requests' && <div className="portal-filters">{(['All', ...statuses] as const).map(status => <button key={status} className={statusFilter === status ? 'active' : ''} onClick={() => setStatusFilter(status)}>{status}</button>)}</div>}
        <div className="portal-request-list">
          {(tab === 'requests' ? filteredRequests : conversationRequests).length === 0 && <p className="portal-empty">No requests here yet. Start one and it will appear here.</p>}
          {(tab === 'requests' ? filteredRequests : conversationRequests).map(request => <RequestRow key={request.id} request={request} selected={selected?.id === request.id} onSelect={() => setSelectedId(request.id)} />)}
        </div>
      </section>
      <section className="portal-card portal-detail-card">
        {selected ? <RequestDetail request={selected} account={account} message={message} setMessage={setMessage} /> : <div className="portal-empty-detail"><MessageSquare size={28} /><h3>Select a request</h3><p>Open a request to see its status, service details and message thread.</p></div>}
      </section>
    </div>}
  </PortalShell>
}

function EmptyRequests({ onNewRequest }: { onNewRequest: () => void }) {
  return <div className="portal-empty-state"><PackageSearch size={28} /><h3>No requests yet</h3><p>Your quotes, print jobs and equipment requests will appear here after submission.</p><button className="button button-orange" onClick={onNewRequest}>Start a request</button></div>
}

function RequestRow({ request, selected, onSelect }: { request: WorkspaceRequest; selected: boolean; onSelect: () => void }) {
  return <button className={`portal-request-row ${selected ? 'selected' : ''}`} onClick={onSelect}>
    <span className="portal-request-main">
      <b>{request.title}</b>
      <small>{request.pillar} · {formatRequestDate(request.createdAt)}</small>
    </span>
    <span className="portal-request-meta">
      <em className={statusClass(request.status)}>{request.status}</em>
      {request.customerUnread > 0 && <b className="unread-dot">{request.customerUnread}</b>}
      {request.estimatedTotal !== null && <small>{formatNaira(request.estimatedTotal)}</small>}
    </span>
  </button>
}

function RequestDetail({ request, account, message, setMessage }: { request: WorkspaceRequest; account: CustomerAccount; message: string; setMessage: (value: string) => void }) {
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    sendRequestMessage(request.id, 'customer', message)
    setMessage('')
  }
  return <>
    <div className="portal-card-top"><span>REQUEST DETAIL</span><em className={statusClass(request.status)}>{request.status}</em></div>
    <h3>{request.title}</h3>
    <p className="portal-detail-subtitle">{request.pillar} · {request.source === 'quote-modal' ? 'Quote/order form' : 'Customer dashboard'} · {formatRequestDate(request.createdAt)}</p>
    {request.express && <p className="express-flag">Express Print Now request</p>}
    <dl className="portal-detail-grid">
      <div><dt>Contact</dt><dd>{request.name}<br />{request.phone}<br />{request.email || 'No email'}</dd></div>
      <div><dt>Location / fulfilment</dt><dd>{request.location || 'To confirm'}<br />{request.fulfilment}</dd></div>
      <div><dt>Estimated total</dt><dd>{request.requiresQuote || request.estimatedTotal === null ? 'Quote required' : formatNaira(request.estimatedTotal)}</dd></div>
      {request.service && <div><dt>Service item</dt><dd>{request.service.label}<br />Qty/pages: {request.service.quantity}<br />{request.service.note && <>Note: {request.service.note}</>}</dd></div>}
    </dl>
    {request.service?.intake?.answers && Object.keys(request.service.intake.answers).length > 0 && <div className="portal-details-box"><span>Service request answers</span><dl>{Object.entries(request.service.intake.answers).map(([key, value]) => <div key={key}><dt>{key.replace(/_/g, ' ')}</dt><dd>{value}</dd></div>)}</dl></div>}
    <RequestAttachments attachments={request.service?.attachments}/>
    {request.details && <div className="portal-details-box"><span>Details</span><p>{request.details}</p></div>}
    <div className="message-thread" aria-live="polite">
      {[...request.messages].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(item => <div key={item.id} className={`message-bubble ${item.sender}`}>
        <span>{item.sender === 'customer' ? 'You' : item.sender === 'admin' ? 'Turnjoy' : 'System'} · {formatRequestDate(item.createdAt)}</span>
        <p>{item.body}</p>
      </div>)}
    </div>
    <form className="portal-message-form" onSubmit={send}>
      <textarea value={message} onChange={event => setMessage(event.target.value)} placeholder={`Message Turnjoy about ${request.title}…`} required rows={3} />
      <button className="button button-orange" type="submit"><Send size={15} /> Send message</button>
    </form>
    <p className="portal-fineprint">Signed in as {account.email}. Admin replies appear in this thread.</p>
  </>
}
