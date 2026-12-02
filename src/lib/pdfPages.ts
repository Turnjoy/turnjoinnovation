import type { PrintFileEntry } from '../data/catalogue'

declare global {
  interface Window {
    pdfjsLib?: {
      getDocument: (options: { data: ArrayBuffer }) => { promise: Promise<{ numPages: number }> }
    }
  }
}

export async function detectPdfPageCount(file: File): Promise<number | null> {
  if (!file.name.toLowerCase().endsWith('.pdf') || !window.pdfjsLib?.getDocument) return null
  try {
    const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise
    return pdf.numPages > 0 ? pdf.numPages : null
  } catch {
    return null
  }
}

export async function toPrintFileEntry(file: File): Promise<PrintFileEntry> {
  return {
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name: file.name,
    size: file.size,
    detectedPages: await detectPdfPageCount(file),
    mode: 'all',
    customRange: '',
    manualPages: null,
    copies: 1,
  }
}
