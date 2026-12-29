import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'
import { reportDate, reportGroups } from './monthlyReport.js'

export async function createReportPdf(report, profile, email) {
  const doc = new jsPDF({ format: 'a4', unit: 'mm', compress: true })
  const response = await fetch('/fonts/report-regular.ttf')
  if (!response.ok) throw new Error('Fon laporan tidak dapat dimuatkan. Cuba lagi.')
  const bytes = new Uint8Array(await response.arrayBuffer())
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  doc.addFileToVFS('Report.ttf', btoa(binary))
  doc.addFont('Report.ttf', 'Report', 'normal')
  doc.setFont('Report')
  doc.setProperties({ title: `StudyFlow Laporan Tugasan Bulanan - ${report.label}`, author: profile.name, subject: 'Rekod tugasan bulanan' })
  doc.setFillColor('#7951b0')
  doc.rect(0, 0, 210, 5, 'F')
  doc.setTextColor('#7951b0')
  doc.setFontSize(22)
  doc.text('StudyFlow', 16, 20)
  doc.setTextColor('#30283f')
  doc.setFontSize(16)
  doc.text('Laporan Tugasan Bulanan', 16, 31)
  doc.setFontSize(12)
  doc.text(report.label, 16, 39)
  autoTable(doc, {
    startY: 46, margin: { left: 16, right: 16 },
    theme: 'plain', styles: { font: 'Report', fontSize: 10, cellPadding: 2, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 33 } },
    body: [['Pelajar', profile.name || 'Tidak direkodkan'], ['E-mel', email || 'Tidak direkodkan'], ['Tarikh dijana', reportDate(report.generatedAt) + ' (Malaysia)']],
  })
  let y = doc.lastAutoTable.finalY + 6
  autoTable(doc, {
    startY: y, margin: { left: 16, right: 16 }, theme: 'grid',
    styles: { font: 'Report', fontSize: 10, cellPadding: 3 },
    headStyles: { fontStyle: 'normal', fillColor: '#7951b0', textColor: '#ffffff' },
    head: [['Jumlah tugasan', 'Selesai', 'Belum selesai', 'Lewat']],
    body: [[report.total, report.completed, report.incomplete, report.overdue]],
  })
  y = doc.lastAutoTable.finalY + 7
  const note = 'Tugasan belum selesai merangkumi tugasan lewat. Rekod ditapis mengikut tarikh akhir. Status berdasarkan rekod semasa.'
  doc.setFontSize(9)
  const lines = doc.splitTextToSize(note, 178)
  doc.text(lines, 16, y)
  y += lines.length * 4 + 7
  for (const group of reportGroups) {
    if (y > 245) { doc.addPage(); y = 20 }
    doc.setFontSize(12)
    doc.setTextColor('#30283f')
    doc.text(`${group.label} (${report.groups[group.key].length})`, 16, y)
    y += 5
    if (!report.groups[group.key].length) {
      doc.setFontSize(10)
      doc.text(report.total ? 'Tiada tugasan dalam kategori ini.' : 'Tiada tugasan direkodkan untuk bulan ini.', 16, y + 2)
      y += 14
      continue
    }
    autoTable(doc, {
      startY: y, margin: { left: 16, right: 16, top: 19, bottom: 19 },
      theme: 'striped', rowPageBreak: 'avoid', showHead: 'everyPage',
      styles: { font: 'Report', fontSize: 9, cellPadding: 3, overflow: 'linebreak', textColor: '#30283f' },
      headStyles: { fontStyle: 'normal', fillColor: '#7951b0', textColor: '#ffffff' },
      alternateRowStyles: { fillColor: '#f5f0fb' },
      columnStyles: { 0: { cellWidth: 64 }, 1: { cellWidth: 26 }, 2: { cellWidth: 29 }, 3: { cellWidth: 32 }, 4: { cellWidth: 27 } },
      head: [['Tajuk tugasan', 'Subjek', 'Tarikh akhir', 'Tarikh disiapkan', 'Status']],
      body: report.groups[group.key].map(t => [t.title, t.course || '—', reportDate(t.deadline), t.status === 'completed' ? reportDate(t.completedAt) : '—', group.status]),
    })
    y = doc.lastAutoTable.finalY + 12
  }
  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page)
    doc.setFont('Report')
    doc.setFontSize(8)
    doc.setTextColor('#71637f')
    doc.text('StudyFlow | ' + report.label, 16, 287)
    doc.text(`Halaman ${page} daripada ${pages}`, 194, 287, { align: 'right' })
  }
  return doc
}
