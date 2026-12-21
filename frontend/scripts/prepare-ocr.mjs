import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { mkdir, copyFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output = join(root, 'public', 'ocr')
await mkdir(output, { recursive: true })
const tesseract = dirname(require.resolve('tesseract.js/package.json'))
const core = dirname(require.resolve('tesseract.js-core/package.json', { paths: [tesseract] }))
await copyFile(join(tesseract, 'dist', 'worker.min.js'), join(output, 'worker.min.js'))
for (const file of await readdir(core)) {
  if (/^tesseract-core.*\.(wasm|js)$/.test(file)) await copyFile(join(core, file), join(output, file))
}
for (const language of ['eng', 'msa']) {
  const folder = dirname(require.resolve(`@tesseract.js-data/${language}/package.json`))
  await copyFile(join(folder, '4.0.0_best_int', `${language}.traineddata.gz`), join(output, `${language}.traineddata.gz`))
}
const pdf = dirname(require.resolve('pdfjs-dist/package.json'))
for (const folder of ['wasm', 'standard_fonts']) {
  const target = join(output, folder)
  await mkdir(target, { recursive: true })
  for (const file of await readdir(join(pdf, folder))) await copyFile(join(pdf, folder, file), join(target, file))
}
console.log('PDF/OCR workers and language data prepared locally.')
