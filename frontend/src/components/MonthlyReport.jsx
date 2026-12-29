import { useState } from 'react'
import { monthlyReport, reportMonths, reportGroups, reportDate } from '../lib/monthlyReport'
import { reminderClock } from '../lib/taskReminders'
import './MonthlyReport.css'

export default function MonthlyReport({ data, email, cloudStatus }) {
  const now = reminderClock()
  const [month, setMonth] = useState(Number(now.date.slice(5, 7)))
  const [year, setYear] = useState(Number(now.date.slice(0, 4)))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const report = monthlyReport(data.tasks, year, month)
  const years = [...new Set([Number(now.date.slice(0, 4)), year, ...data.tasks.map(t => Number(t.deadline?.slice(0, 4))).filter(y => y >= 1 && y <= 9999)])].sort((a,b) => b-a)
  const ready = cloudStatus === 'synced'
  const download = async () => {
    setBusy(true); setError('')
    try {
      const { createReportPdf } = await import('../lib/reportPdf')
      const pdf = await createReportPdf(report, data.profile, email)
      pdf.save(report.filename)
    } catch { setError('Laporan PDF tidak dapat dijana. Semak sambungan dan cuba lagi.') }
    finally { setBusy(false) }
  }
  return <section className="view report-view">
    <div className="page-title"><h1>Laporan Sesi Belajar</h1><button className="primary" disabled={busy || !ready} onClick={download}>{busy ? 'Menjana PDF…' : 'Muat Turun Laporan PDF'}</button></div>
    <div className="panel report-filters">
      <label>Bulan<select aria-label="Bulan" disabled={busy} value={month} onChange={e=>setMonth(Number(e.target.value))}>{reportMonths.map((m,i)=><option key={m} value={i+1}>{m}</option>)}</select></label>
      <label>Tahun<select aria-label="Tahun" disabled={busy} value={year} onChange={e=>setYear(Number(e.target.value))}>{years.map(y=><option key={y}>{y}</option>)}</select></label>
      <p>Rekod tugasan mengikut tarikh akhir.</p>
    </div>
    {!ready && <p className="report-notice" role="status">{cloudStatus === 'error' ? 'Data akaun belum disegerakkan. Cuba lagi sebelum memuat turun laporan.' : cloudStatus === 'local' ? 'Sambungkan akaun untuk memuat turun laporan.' : 'Menunggu penyegerakan data akaun…'}</p>}
    {error && <p className="report-error" role="alert">{error}</p>}
    <div className="report-stats" aria-label="Ringkasan tugasan">{[['Jumlah tugasan',report.total],['Selesai',report.completed],['Belum selesai',report.incomplete],['Lewat',report.overdue]].map(([title,value])=><article key={title}><span>{title}</span><strong>{value}</strong></article>)}</div>
    <p className="report-explanation">Tugasan belum selesai merangkumi tugasan lewat. Status berdasarkan rekod semasa.</p>
    {!report.total && <div className="panel report-empty" role="status">Tiada tugasan dengan tarikh akhir dalam {report.label}.</div>}
    {report.total > 0 && reportGroups.map(group=><article className="panel report-section" key={group.key}>
      <h2>{group.label}<span>{report.groups[group.key].length}</span></h2>
      {!report.groups[group.key].length ? <p>Tiada tugasan dalam kategori ini.</p> : <div className="report-table-wrap" tabIndex="0" aria-label={group.label}><table><thead><tr><th>Tajuk tugasan</th><th>Subjek</th><th>Tarikh akhir</th><th>Tarikh disiapkan</th><th>Status</th></tr></thead><tbody>{report.groups[group.key].map(task=><tr key={task.id}><td>{task.title}</td><td>{task.course || '—'}</td><td>{reportDate(task.deadline)}</td><td>{task.status === 'completed' ? reportDate(task.completedAt) : '—'}</td><td><span className={'report-status '+group.key}>{group.status}</span></td></tr>)}</tbody></table></div>}
    </article>)}
  </section>
}
