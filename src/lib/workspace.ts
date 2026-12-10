import { useCallback, useEffect, useState } from 'react'
import {
  fetchRemoteWorkspace,
  remoteAdminCheck,
  remoteCreateRequest,
  remoteLogin,
  remoteLogout,
  remoteMarkRequestRead,
  remoteRegister,
  remoteSendRequestMessage,
  remoteSetRequestStatus,
} from './backend'
import { isSupabaseConfigured } from './supabase'
import type { PrintFileEntry } from '../data/catalogue'
import type { IntakeAttachment, IntakeSubmission, IntakeUpload } from '../data/serviceIntake'

export type RequestStatus = 'New' | 'In review' | 'Quoted' | 'In progress' | 'Ready' | 'Completed' | 'Declined'
export type MessageSender = 'customer' | 'admin' | 'system'

export type WorkspaceMessage = {
  id: string
  requestId: string
  sender: MessageSender
  body: string
  createdAt: string
  readByCustomer: boolean
  readByAdmin: boolean
}

export type ServiceSnapshot = {
  label: string
  group: string
  quantity: number
  unitPrice: number | null
  total: number | null
  requiresQuote: boolean
  note: string
  laminate: string
  binding: string
  files?: PrintFileEntry[]
  intake?: IntakeSubmission
  attachments?: IntakeAttachment[]
}

export type WorkspaceRequest = {
  id: string
  customerId: string | null
  name: string
  email: string
  phone: string
  location: string
  pillar: string
  title: string
  details: string
  fulfilment: string
  status: RequestStatus
  source: 'quote-modal' | 'dashboard'
  express: boolean
  service: ServiceSnapshot | null
  estimatedTotal: number | null
  requiresQuote: boolean
  createdAt: string
  updatedAt: string
  messages: WorkspaceMessage[]
  customerUnread: number
  adminUnread: number
}

export type CustomerAccount = {
  id: string
  name: string
  email: string
  phone: string
  passwordHash: string
  salt: string
  createdAt: string
}

export type WorkspaceData = {
  accounts: CustomerAccount[]
  requests: WorkspaceRequest[]
  sessionCustomerId: string | null
}

export type NewRequestInput = {
  name: string
  email: string
  phone: string
  location: string
  pillar: string
  title: string
  details: string
  fulfilment: string
  source: WorkspaceRequest['source']
  express?: boolean
  service?: ServiceSnapshot | null
  estimatedTotal?: number | null
  requiresQuote?: boolean
  customerId?: string | null
  attachments?: IntakeUpload[]
}

const STORAGE_KEY = 'turnjoy.workspace.v1'
const WORKSPACE_EVENT = 'turnjoy:workspace'

const emptyWorkspace = (): WorkspaceData => ({ accounts: [], requests: [], sessionCustomerId: null })

export function loadWorkspace(): WorkspaceData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyWorkspace()
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>
    return {
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      sessionCustomerId: typeof parsed.sessionCustomerId === 'string' ? parsed.sessionCustomerId : null,
    }
  } catch {
    return emptyWorkspace()
  }
}

function saveWorkspace(data: WorkspaceData) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  window.dispatchEvent(new Event(WORKSPACE_EVENT))
}

function emitWorkspace() {
  window.dispatchEvent(new Event(WORKSPACE_EVENT))
}

export function useWorkspace() {
  const [data, setData] = useState<WorkspaceData>(() => isSupabaseConfigured ? emptyWorkspace() : loadWorkspace())
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setData(loadWorkspace())
      setLoading(false)
      setError('')
      return
    }
    setLoading(true)
    try {
      setData(await fetchRemoteWorkspace())
      setError('')
    } catch {
      setData(emptyWorkspace())
      setError('Unable to load the remote workspace right now.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const onEvent = () => void refresh()
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && !isSupabaseConfigured) onEvent()
    }
    window.addEventListener(WORKSPACE_EVENT, onEvent)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(WORKSPACE_EVENT, onEvent)
      window.removeEventListener('storage', onStorage)
    }
  }, [refresh])

  const update = (mutator: (draft: WorkspaceData) => void) => {
    if (isSupabaseConfigured) {
      void refresh()
      return
    }
    const next = loadWorkspace()
    mutator(next)
    saveWorkspace(next)
  }

  return { data, loading, error, refresh, update }
}

function uid(prefix: string) {
  if (globalThis.crypto?.randomUUID) return `${prefix}_${globalThis.crypto.randomUUID()}`
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`
}

function randomSalt() {
  const bytes = new Uint8Array(16)
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

async function digest(value: string) {
  if (globalThis.crypto?.subtle) {
    const buffer = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
    return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, '0')).join('')
  }
  let hash = 5381
  for (let i = 0; i < value.length; i += 1) hash = ((hash << 5) + hash + value.charCodeAt(i)) >>> 0
  return `fallback-${hash.toString(16)}`
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase()
export const normalizePhone = (phone: string) => phone.replace(/\D/g, '')

export async function registerCustomer(input: { name: string; email: string; phone: string; password: string }) {
  const email = normalizeEmail(input.email)
  if (!input.name.trim() || !email || !input.phone.trim()) throw new Error('Please complete your name, email and phone number.')
  if (isSupabaseConfigured) {
    const account = await remoteRegister({ ...input, email })
    emitWorkspace()
    return account
  }
  const data = loadWorkspace()
  if (data.accounts.some(account => account.email === email)) throw new Error('An account already exists for this email.')
  const salt = randomSalt()
  const passwordHash = await digest(`${salt}:${input.password}`)
  const account: CustomerAccount = {
    id: uid('cus'),
    name: input.name.trim(),
    email,
    phone: input.phone.trim(),
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
  }
  data.accounts.push(account)
  data.sessionCustomerId = account.id
  saveWorkspace(data)
  return account
}

export async function loginCustomer(email: string, password: string) {
  if (isSupabaseConfigured) {
    const account = await remoteLogin(email, password)
    emitWorkspace()
    return account
  }
  const data = loadWorkspace()
  const account = data.accounts.find(item => item.email === normalizeEmail(email))
  if (!account) return null
  const passwordHash = await digest(`${account.salt}:${password}`)
  if (passwordHash !== account.passwordHash) return null
  data.sessionCustomerId = account.id
  saveWorkspace(data)
  return account
}

export async function logoutCustomer() {
  if (isSupabaseConfigured) {
    await remoteLogout()
    emitWorkspace()
    return
  }
  const data = loadWorkspace()
  data.sessionCustomerId = null
  saveWorkspace(data)
}

export async function checkAdminAccess() {
  if (!isSupabaseConfigured) return false
  return remoteAdminCheck()
}

export function sessionAccount(data: WorkspaceData) {
  return data.accounts.find(account => account.id === data.sessionCustomerId) ?? null
}

export function requestBelongsToAccount(request: WorkspaceRequest, account: CustomerAccount) {
  return request.customerId === account.id
    || normalizeEmail(request.email) === account.email
    || normalizePhone(request.phone) === normalizePhone(account.phone)
}

export function customerRequests(data: WorkspaceData, account: CustomerAccount) {
  return data.requests
    .filter(request => requestBelongsToAccount(request, account))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function createRequest(input: NewRequestInput): Promise<WorkspaceRequest> {
  if (isSupabaseConfigured) {
    const request = await remoteCreateRequest(input)
    emitWorkspace()
    return request
  }
  const data = loadWorkspace()
  const now = new Date().toISOString()
  const request: WorkspaceRequest = {
    id: uid('req'),
    customerId: input.customerId ?? null,
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    phone: input.phone.trim(),
    location: input.location.trim(),
    pillar: input.pillar,
    title: input.title,
    details: input.details.trim(),
    fulfilment: input.fulfilment,
    status: 'New',
    source: input.source,
    express: Boolean(input.express),
    service: input.service ?? null,
    estimatedTotal: input.estimatedTotal ?? null,
    requiresQuote: Boolean(input.requiresQuote),
    createdAt: now,
    updatedAt: now,
    messages: [],
    customerUnread: 0,
    adminUnread: 0,
  }
  request.messages.push({
    id: uid('msg'),
    requestId: request.id,
    sender: 'system',
    body: 'Request received. Turnjoy will review the details and respond here.',
    createdAt: now,
    readByCustomer: true,
    readByAdmin: true,
  })
  data.requests.push(request)
  saveWorkspace(data)
  return request
}

function mutateRequest(requestId: string, mutator: (request: WorkspaceRequest, data: WorkspaceData) => void) {
  const data = loadWorkspace()
  const request = data.requests.find(item => item.id === requestId)
  if (!request) return
  mutator(request, data)
  request.updatedAt = new Date().toISOString()
  saveWorkspace(data)
}

export async function sendRequestMessage(requestId: string, sender: Exclude<MessageSender, 'system'>, body: string) {
  const text = body.trim()
  if (!text) return
  if (isSupabaseConfigured) {
    try {
      await remoteSendRequestMessage(requestId, sender, text)
    } catch {
      /* Keep the current view; refresh below. */
    }
    emitWorkspace()
    return
  }
  mutateRequest(requestId, request => {
    request.messages.push({
      id: uid('msg'),
      requestId,
      sender,
      body: text,
      createdAt: new Date().toISOString(),
      readByCustomer: sender === 'customer',
      readByAdmin: sender === 'admin',
    })
    if (sender === 'customer') request.adminUnread += 1
    if (sender === 'admin') request.customerUnread += 1
  })
}

export async function setRequestStatus(requestId: string, status: RequestStatus) {
  if (isSupabaseConfigured) {
    try {
      await remoteSetRequestStatus(requestId, status)
    } catch {
      /* Keep the current view; refresh below. */
    }
    emitWorkspace()
    return
  }
  mutateRequest(requestId, request => { request.status = status })
}

export async function markRequestReadForCustomer(requestId: string) {
  if (isSupabaseConfigured) {
    try {
      await remoteMarkRequestRead(requestId, 'customer')
    } catch {
      /* Keep the current view; refresh below. */
    }
    emitWorkspace()
    return
  }
  mutateRequest(requestId, request => { request.customerUnread = 0 })
}

export async function markRequestReadForAdmin(requestId: string) {
  if (isSupabaseConfigured) {
    try {
      await remoteMarkRequestRead(requestId, 'admin')
    } catch {
      /* Keep the current view; refresh below. */
    }
    emitWorkspace()
    return
  }
  mutateRequest(requestId, request => { request.adminUnread = 0 })
}

export function formatRequestDate(value: string) {
  return new Date(value).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}
