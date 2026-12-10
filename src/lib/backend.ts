import { supabase } from './supabase'
import type {
  CustomerAccount,
  MessageSender,
  NewRequestInput,
  RequestStatus,
  ServiceSnapshot,
  WorkspaceData,
  WorkspaceMessage,
  WorkspaceRequest,
} from './workspace'

type ProfileRow = {
  id: string
  full_name: string | null
  phone: string | null
  email: string | null
  is_admin: boolean | null
  created_at: string
}

type RequestRow = {
  id: string
  customer_id: string | null
  name: string
  email: string
  phone: string
  location: string
  pillar: string
  title: string
  details: string
  fulfilment: string
  status: RequestStatus
  source: WorkspaceRequest['source']
  express: boolean
  service: ServiceSnapshot | null
  estimated_total: number | string | null
  requires_quote: boolean
  created_at: string
  updated_at: string
}

type MessageRow = {
  id: string
  request_id: string
  sender: MessageSender
  body: string
  created_at: string
  read_by_customer: boolean
  read_by_admin: boolean
}

function client() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

function now() {
  return new Date().toISOString()
}

function remoteUuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  const bytes = new Uint8Array(16)
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function mapProfile(row: ProfileRow | null, user?: { id: string; email?: string; phone?: string; user_metadata?: Record<string, unknown>; created_at?: string } | null): CustomerAccount | null {
  if (row) {
    return {
      id: row.id,
      name: row.full_name || row.email || 'Customer',
      email: row.email || user?.email || '',
      phone: row.phone || user?.phone || '',
      passwordHash: '',
      salt: '',
      createdAt: row.created_at,
    }
  }
  if (!user) return null
  const metadata = user.user_metadata ?? {}
  return {
    id: user.id,
    name: typeof metadata.full_name === 'string' ? metadata.full_name : user.email || 'Customer',
    email: user.email ?? '',
    phone: typeof metadata.phone === 'string' ? metadata.phone : user.phone ?? '',
    passwordHash: '',
    salt: '',
    createdAt: user.created_at ?? now(),
  }
}

function mapRequest(row: RequestRow, messages: WorkspaceMessage[] = []): WorkspaceRequest {
  const customerUnread = messages.filter(message => message.sender === 'admin' && !message.readByCustomer).length
  const adminUnread = messages.filter(message => message.sender === 'customer' && !message.readByAdmin).length
  return {
    id: row.id,
    customerId: row.customer_id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    location: row.location,
    pillar: row.pillar,
    title: row.title,
    details: row.details,
    fulfilment: row.fulfilment,
    status: row.status,
    source: row.source,
    express: row.express,
    service: row.service,
    estimatedTotal: row.estimated_total === null ? null : Number(row.estimated_total),
    requiresQuote: row.requires_quote,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    messages,
    customerUnread,
    adminUnread,
  }
}

function mapMessage(row: MessageRow): WorkspaceMessage {
  return {
    id: row.id,
    requestId: row.request_id,
    sender: row.sender,
    body: row.body,
    createdAt: row.created_at,
    readByCustomer: row.read_by_customer,
    readByAdmin: row.read_by_admin,
  }
}

async function currentUser() {
  const { data, error } = await client().auth.getUser()
  if (error) throw error
  return data.user
}

export async function fetchRemoteWorkspace(): Promise<WorkspaceData> {
  const sb = client()
  const user = await currentUser()
  if (!user) return { accounts: [], requests: [], sessionCustomerId: null }

  const { data: profile, error: profileError } = await sb
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()
  if (profileError) throw profileError

  const isAdmin = profile?.is_admin === true
  let requestQuery = sb.from('requests').select('*').order('created_at', { ascending: false })
  if (!isAdmin) requestQuery = requestQuery.eq('customer_id', user.id)
  const { data: requestRows, error: requestError } = await requestQuery
  if (requestError) throw requestError

  const rows = (requestRows ?? []) as RequestRow[]
  const requestIds = rows.map(row => row.id)
  let messageRows: MessageRow[] = []
  if (requestIds.length > 0) {
    const { data, error } = await sb
      .from('messages')
      .select('*')
      .in('request_id', requestIds)
      .order('created_at', { ascending: true })
    if (error) throw error
    messageRows = (data ?? []) as MessageRow[]
  }

  const messagesByRequest = new Map<string, WorkspaceMessage[]>()
  for (const row of messageRows) {
    const list = messagesByRequest.get(row.request_id) ?? []
    list.push(mapMessage(row))
    messagesByRequest.set(row.request_id, list)
  }

  const account = mapProfile((profile as ProfileRow | null) ?? null, user)
  return {
    accounts: account ? [account] : [],
    requests: rows.map(row => mapRequest(row, messagesByRequest.get(row.id) ?? [])),
    sessionCustomerId: user.id,
  }
}

export async function remoteRegister(input: { name: string; email: string; phone: string; password: string }) {
  const sb = client()
  const { data, error } = await sb.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      data: {
        full_name: input.name.trim(),
        phone: input.phone.trim(),
      },
    },
  })
  if (error) throw error
  const account = mapProfile(null, data.user)
  if (!account) throw new Error('Account created, but sign-in is not available yet. Check your email if confirmation is enabled.')
  return account
}

export async function remoteLogin(email: string, password: string) {
  const sb = client()
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
  if (error) return null
  const user = data.user
  const { data: profile } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle()
  return mapProfile((profile as ProfileRow | null) ?? null, user)
}

export async function remoteLogout() {
  await client().auth.signOut()
}

export async function remoteAdminCheck() {
  const sb = client()
  const user = await currentUser()
  if (!user) return false
  const { data: profile, error } = await sb.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
  if (error) throw error
  return profile?.is_admin === true
}

export async function remoteCreateRequest(input: NewRequestInput & { id?: string }) {
  const sb = client()
  const id = input.id ?? remoteUuid()
  const attachments = (input.attachments ?? []).map(({ field, file }) => {
    const safeField = field.replace(/[^a-z0-9_-]/gi, '_')
    const safeName = file.name.replace(/[^a-z0-9._-]/gi, '_').slice(-100) || 'upload'
    return { field, name: file.name, size: file.size, contentType: file.type || 'application/octet-stream', path: `requests/${id}/${safeField}/${remoteUuid()}_${safeName}`, file }
  })
  const service = input.service ? { ...input.service, attachments: [] } : null
  const timestamp = now()
  const customerId = typeof input.customerId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.customerId) ? input.customerId : null
  const { data, error } = await sb.from('requests').insert({
    id,
    customer_id: customerId,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    location: input.location.trim(),
    pillar: input.pillar,
    title: input.title,
    details: input.details.trim(),
    fulfilment: input.fulfilment,
    status: 'New',
    source: input.source,
    express: Boolean(input.express),
    service,
    estimated_total: input.estimatedTotal ?? null,
    requires_quote: Boolean(input.requiresQuote),
    created_at: timestamp,
    updated_at: timestamp,
  }).select('*').single()
  if (error) throw error

  const uploadedPaths: string[] = []
  try {
    for (const attachment of attachments) {
      const { error: uploadError } = await sb.storage.from('request-files').upload(attachment.path, attachment.file, {
        contentType: attachment.contentType,
        upsert: false,
      })
      if (uploadError) throw uploadError
      uploadedPaths.push(attachment.path)
    }
    if (attachments.length) {
      const metadata = attachments.map(({ file: _file, ...item }) => item)
      const { error: metadataError } = await sb.rpc('set_request_attachments', { request_key: id, attachment_data: metadata })
      if (metadataError) throw metadataError
    }
  } catch (error) {
    if (uploadedPaths.length) await sb.storage.from('request-files').remove(uploadedPaths)
    throw error
  }

  const savedService = service ? { ...service, attachments: attachments.map(({ file: _file, ...item }) => item) } : null

  await sb.from('messages').insert({
    id: remoteUuid(),
    request_id: id,
    sender: 'system',
    body: 'Request received. Turnjoy will review the details and respond here.',
    created_at: timestamp,
    read_by_customer: true,
    read_by_admin: true,
  })

  return mapRequest({ ...(data as RequestRow), service: savedService } as RequestRow)
}

export async function requestAttachmentUrl(path: string) {
  const { data, error } = await client().storage.from('request-files').createSignedUrl(path, 60)
  if (error) throw error
  return data.signedUrl
}

export async function remoteSendRequestMessage(requestId: string, sender: Exclude<MessageSender, 'system'>, body: string) {
  const text = body.trim()
  if (!text) return
  const { error } = await client().from('messages').insert({
    id: remoteUuid(),
    request_id: requestId,
    sender,
    body: text,
    created_at: now(),
    read_by_customer: sender === 'customer',
    read_by_admin: sender === 'admin',
  })
  if (error) throw error
}

export async function remoteSetRequestStatus(requestId: string, status: RequestStatus) {
  const { error } = await client().from('requests').update({ status, updated_at: now() }).eq('id', requestId)
  if (error) throw error
}

export async function remoteMarkRequestRead(requestId: string, viewer: 'customer' | 'admin') {
  const sb = client()
  if (viewer === 'customer') {
    const { error } = await sb.from('messages').update({ read_by_customer: true }).eq('request_id', requestId).eq('sender', 'admin').eq('read_by_customer', false)
    if (error) throw error
    return
  }
  const { error } = await sb.from('messages').update({ read_by_admin: true }).eq('request_id', requestId).eq('sender', 'customer').eq('read_by_admin', false)
  if (error) throw error
}
