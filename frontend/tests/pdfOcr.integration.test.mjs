import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseScheduleText } from '../src/lib/scheduleImport.js'

const require = createRequire(import.meta.url)
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pdfFolder = dirname(require.resolve('pdfjs-dist/package.json'))
const { createCanvas } = require(require.resolve('@napi-rs/canvas', { paths: [pdfFolder] }))
const lines = ['Monday CSC210 Data Structures 09:00 - 11:00', 'FYP301 Submit proposal 20/12/2026']

function pdfBytes(scanned = false) {
  const canvas = createCanvas(1200, 400)
  const context = canvas.getContext('2d')
  context.fillStyle = 'white'; context.fillRect(0, 0, 1200, 400)
  context.fillStyle = 'black'; context.font = '36px Arial'
  lines.forEach((line, index) => context.fillText(line, 40, 90 + index * 80))
  const jpeg = canvas.toBuffer('image/jpeg')
  const content = scanned ? 'q 600 0 0 200 0 0 cm /Image Do Q' : 'BT /F1 16 Tf 25 160 Td (' + lines[0] + ') Tj 0 -40 Td (' + lines[1] + ') Tj ET'
  const objects = [
    Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),
    Buffer.from('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),
    Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 200] /Resources << /Font << /F1 5 0 R >> /XObject << /Image 6 0 R >> >> /Contents 4 0 R >>'),
    Buffer.from(`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`),
    Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'),
    Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width 1200 /Height 400 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`), jpeg, Buffer.from('\nendstream')]),
  ]
  const chunks = [Buffer.from('%PDF-1.4\n')], offsets = [0]
  for (let index = 0; index < objects.length; index++) {
    offsets.push(Buffer.concat(chunks).length)
    chunks.push(Buffer.from(`${index + 1} 0 obj\n`), objects[index], Buffer.from('\nendobj\n'))
  }
  const xref = Buffer.concat(chunks).length
  chunks.push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => String(offset).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Root 1 0 R /Size ${objects.length + 1} >>\nstartxref\n${xref}\n%%EOF`))
  return new Uint8Array(Buffer.concat(chunks))
}

test('real PDF.js reads timetable and task rows from a digital PDF', async () => {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const loading = getDocument({ data: pdfBytes(), standardFontDataUrl: resolve(pdfFolder, 'standard_fonts') + '/' })
  const pdf = await loading.promise
  try {
    const page = await pdf.getPage(1)
    const content = await page.getTextContent()
    const text = content.items.map((item) => item.str + (item.hasEOL ? '\n' : '')).join('')
    const result = parseScheduleText(text)
    assert.equal(result.classes.length, 1)
    assert.equal(result.tasks[0].deadline, '2026-12-20')
  } finally { await loading.destroy() }
})

test('real PDF rendering and local Malay/English OCR recover a scanned timetable', { timeout: 120000 }, async () => {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const { createWorker } = await import('tesseract.js')
  const loading = getDocument({ data: pdfBytes(true), wasmUrl: resolve(pdfFolder, 'wasm') + '/' })
  const pdf = await loading.promise
  let worker
  try {
    const page = await pdf.getPage(1)
    assert.equal((await page.getTextContent()).items.length, 0)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = createCanvas(viewport.width, viewport.height)
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
    worker = await createWorker('eng+msa', 1, { langPath: resolve(root, 'public/ocr'), cacheMethod: 'none' })
    const result = await worker.recognize(canvas.toBuffer('image/png'))
    const parsed = parseScheduleText(result.data.text)
    assert.equal(parsed.classes[0]?.day, 1, result.data.text)
    assert.equal(parsed.classes[0]?.start, '09:00', result.data.text)
    assert.equal(parsed.tasks[0]?.deadline, '2026-12-20', result.data.text)
  } finally { await worker?.terminate(); await loading.destroy() }
})
