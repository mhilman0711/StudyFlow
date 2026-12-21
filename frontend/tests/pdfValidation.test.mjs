import test from 'node:test'
import assert from 'node:assert/strict'
import { PDF_LIMITS, textRows, validatePdfFile } from '../src/lib/readSchedulePdf.js'

test('PDF upload rejects other file extensions and oversized files', () => {
  assert.throws(() => validatePdfFile({ name: 'data.exe', size: 100 }), /PDF/)
  assert.throws(() => validatePdfFile({ name: 'data.pdf', size: PDF_LIMITS.bytes + 1 }), /20 MB/)
  assert.doesNotThrow(() => validatePdfFile({ name: 'Jadual.PDF', size: 1024 }))
})

test('digital PDF text is reconstructed in reading order from positioned spans', () => {
  const text = textRows([
    { str: '09:00 - 11:00', transform: [1, 0, 0, 1, 300, 700] },
    { str: 'FYP301 Hantar proposal 20/12/2026', transform: [1, 0, 0, 1, 10, 650] },
    { str: 'Isnin CSC210 Struktur Data', transform: [1, 0, 0, 1, 10, 700] },
  ])
  assert.equal(text, 'Isnin CSC210 Struktur Data 09:00 - 11:00\nFYP301 Hantar proposal 20/12/2026')
})
