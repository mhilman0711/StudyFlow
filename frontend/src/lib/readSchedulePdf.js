import { parseScheduleText } from './scheduleImport.js'

export const PDF_LIMITS = { bytes: 20 * 1024 * 1024, pages: 10 }
class PdfInputError extends Error {}

export function validatePdfFile(file) {
  if (!file || !/\.pdf$/i.test(file.name)) throw new Error('Pilih fail PDF yang sah.')
  if (file.size > PDF_LIMITS.bytes) throw new Error('Saiz PDF maksimum ialah 20 MB.')
}

export function textRows(items) {
  const rows = []
  for (const item of items) {
    if (!item.str?.trim()) continue
    const y = item.transform[5]
    let row = rows.find((candidate) => Math.abs(candidate.y - y) < 3)
    if (!row) { row = { y, items: [] }; rows.push(row) }
    row.items.push({ text: item.str, x: item.transform[4] })
  }
  return rows.sort((a, b) => b.y - a.y).map((row) => row.items.sort((a, b) => a.x - b.x).map((item) => item.text).join(' ')).join('\n')
}

export async function readSchedulePdf(file, { signal, onProgress = () => {}, forceOcr = false } = {}) {
  validatePdfFile(file)
  const abort = () => { if (signal?.aborted) throw new DOMException('Proses dibatalkan.', 'AbortError') }
  const base = new URL(import.meta.env.BASE_URL + 'ocr/', window.location.origin).href
  let documentTask, pdf, worker, rendering
  const stop = () => { void worker?.terminate(); rendering?.cancel(); void documentTask?.destroy() }
  signal?.addEventListener('abort', stop, { once: true })
  try {
    abort()
    onProgress('Memuatkan pembaca PDF…')
    const [pdfjs, workerUrl] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
    abort()
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl.default
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (!new TextDecoder().decode(bytes.slice(0, 1024)).includes('%PDF-')) throw new PdfInputError('Pilih fail PDF yang sah.')
    documentTask = pdfjs.getDocument({ data: bytes, isEvalSupported: false, wasmUrl: base + 'wasm/', standardFontDataUrl: base + 'standard_fonts/' })
    pdf = await documentTask.promise
    if (pdf.numPages > PDF_LIMITS.pages) throw new PdfInputError('Had 10 halaman setiap PDF. Pisahkan dokumen dan cuba lagi.')
    const pages = []
    let ocrPage
    for (let number = 1; number <= pdf.numPages; number += 1) {
      abort()
      onProgress(`Membaca halaman ${number} daripada ${pdf.numPages}…`)
      const page = await pdf.getPage(number)
      let text = textRows((await page.getTextContent()).items)
      const parsed = parseScheduleText(text)
      const useOcr = forceOcr || text.trim().length < 40 || (!parsed.classes.length && !parsed.tasks.length)
      let confidence = null
      if (useOcr) {
        ocrPage = number
        onProgress(`Menyediakan OCR untuk halaman ${number}…`)
        if (!worker) {
          const { createWorker } = await import('tesseract.js')
          abort()
          worker = await createWorker('eng+msa', 1, {
            workerPath: base + 'worker.min.js', corePath: base, langPath: base,
            logger: ({ status, progress = 0 }) => {
              if (!signal?.aborted && status === 'recognizing text') {
                onProgress(`Membaca halaman ${ocrPage} daripada ${pdf.numPages} · ${Math.round(progress * 100)}%`)
              }
            },
          })
        }
        abort()
        const native = page.getViewport({ scale: 1 })
        const scale = Math.min(2, 2400 / Math.max(native.width, native.height))
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height)
        try {
          rendering = page.render({ canvasContext: canvas.getContext('2d'), viewport, background: '#ffffff' })
          await rendering.promise
          abort()
          const result = await worker.recognize(canvas)
          // Native text is retained if OCR returned nothing for a non-empty digital page.
          if (result.data.text.trim()) text = result.data.text
          confidence = result.data.confidence
        } finally { canvas.width = 0; canvas.height = 0; rendering = null }
      }
      pages.push({ number, text, ocr: useOcr, confidence })
      page.cleanup()
    }
    abort()
    return { text: pages.map((page) => page.text).join('\n\n'), pages }
  } catch (error) {
    if (signal?.aborted) throw new DOMException('Proses dibatalkan.', 'AbortError')
    if (error instanceof PdfInputError) throw error
    if (error.name === 'PasswordException') throw new Error('Gunakan salinan PDF tanpa kata laluan.')
    throw new Error('PDF tidak dapat dibaca. Semak fail dan cuba lagi.', { cause: error })
  } finally {
    signal?.removeEventListener('abort', stop)
    await worker?.terminate().catch(() => {})
    await documentTask?.destroy().catch(() => {})
  }
}
