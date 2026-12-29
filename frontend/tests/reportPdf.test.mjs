import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createReportPdf } from '../src/lib/reportPdf.js'
import { monthlyReport } from '../src/lib/monthlyReport.js'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

test('A4 PDF preserves all task records, Unicode text, tables and page numbers', async () => {
  const fetchBefore = globalThis.fetch
  const font = await readFile(new URL('../public/fonts/report-regular.ttf', import.meta.url))
  globalThis.fetch = async () => new Response(font)
  try {
    // Isolated test records only. No database or application storage is modified.
    const tasks = Array.from({length:65},(_,i)=>({
      id:String(i),title: `Record ${i} — Refleksi pembelajaran dan penilaian kemajuan ${'tugasan '.repeat(i===0?80:1)}`,
      course:'CSC210',deadline:'2026-12-20',status:i%3?'active':'completed',
      completedAt:i%3===0?'2026-12-18T09:00:00Z':null,
    }))
    const r=monthlyReport(tasks,2026,12,new Date('2026-12-21T00:00Z'))
    const doc=await createReportPdf(r,{name:'Test Student'},'student@example.test')
    const loading=getDocument({data:new Uint8Array(doc.output('arraybuffer')),useSystemFonts:true})
    const pdf=await loading.promise
    assert.ok(pdf.numPages>2)
    let all=''
    for(let n=1;n<=pdf.numPages;n++){
      const page=await pdf.getPage(n)
      const viewport=page.getViewport({scale:1})
      assert.ok(Math.abs(viewport.width-595.28)<1)
      assert.ok(Math.abs(viewport.height-841.89)<1)
      const text=(await page.getTextContent()).items.map(x=>x.str).join(' ')
      assert.match(text,new RegExp('Halaman '+n+' daripada '+pdf.numPages))
      all+=text+' '
    }
    assert.match(all,/Test Student/)
    assert.match(all,/December 2026/)
    for(let n=0;n<65;n++)assert.match(all,new RegExp('Record '+n+' '))
    assert.match(all,/Tugasan Selesai/)
    assert.match(all,/Tugasan Lewat/)
    await loading.destroy()
  } finally {globalThis.fetch=fetchBefore}
})
