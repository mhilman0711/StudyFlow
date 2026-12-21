import { useEffect, useRef, useState } from 'react'
import { parseScheduleText, validateClass, validateImportedTask } from '../lib/scheduleImport'
import { readSchedulePdf } from '../lib/readSchedulePdf'
import { formatDate } from '../lib/planner'
import CalendarStatus from './CalendarStatus'
import './ScheduleImport.css'

const days = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu']
export default function ScheduleImport({ classes, onImport, onDeleteClass, onSaveClass, onRetryClass }) {
  const [text, setText] = useState('')
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState(null)
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [forceOcr, setForceOcr] = useState(false)
  const [reviewed, setReviewed] = useState(false)
  const controller = useRef(null)
  useEffect(() => () => controller.current?.abort(), [])
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  const scan = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    controller.current?.abort()
    controller.current = new AbortController()
    setError(''); setNotice(''); setDraft(null); setText(''); setReviewed(false); setBusy(true); setFileName(file.name)
    try {
      const result = await readSchedulePdf(file, { signal: controller.current.signal, forceOcr, onProgress: (value) => { if (alive.current) setProgress(value) } })
      if (!alive.current) return
      setText(result.text)
      setDraft(parseScheduleText(result.text))
    } catch (failure) {
      if (alive.current) setError(failure.name === 'AbortError' ? 'Import dibatalkan.' : failure.message || 'PDF tidak dapat dibaca. Cuba PDF yang lebih jelas.')
    } finally { if (alive.current) { setBusy(false); setProgress('') } }
  }
  const update = (kind, index, field, value) => {
    setReviewed(false)
    setDraft((current) => ({ ...current, [kind]: current[kind].map((item, position) => position === index ? { ...item, [field]: value } : item) }))
  }
  const add = (kind) => {
    setReviewed(false)
    setDraft((current) => ({ ...(current || { classes: [], tasks: [], unrecognized: [] }), [kind]: [...(current?.[kind] || []), kind === 'classes'
      ? { title: '', course: '', day: 1, start: '09:00', end: '10:00', selected: true }
      : { title: '', course: '', deadline: '', priority: 'medium', estimatedHours: 2, selected: true }] }))
  }
  const discardImport = () => {
    setDraft(null)
    setText('')
    setFileName('')
    setReviewed(false)
    setError('')
    setProgress('')
    setNotice('Draf import dipadam.')
  }
  const save = () => {
    setError('')
    const selectedClasses = draft.classes.filter((item) => item.selected)
    const selectedTasks = draft.tasks.filter((item) => item.selected)
    const validation = selectedClasses.map(validateClass).find(Boolean) || selectedTasks.map(validateImportedTask).find(Boolean)
    if (validation) { setError(validation); return }
    if (!reviewed) { setError('Sahkan semakan sebelum menyimpan.'); return }
    if (!selectedClasses.length && !selectedTasks.length) { setError('Pilih sekurang-kurangnya satu kelas atau tugasan.'); return }
    try { onImport({ classes: selectedClasses, tasks: selectedTasks, fileName }) }
    catch (failure) { setError(failure.message); return }
    setDraft(null); setText(''); setReviewed(false); setNotice('Jadual dikemas kini.')
  }
  return <section className="schedule-import panel" aria-labelledby="import-title">
    <div className="schedule-import-heading"><h2 id="import-title">Import jadual kelas dan tugasan</h2></div>
    <div className="import-controls"><label className={`primary pdf-upload ${busy ? 'disabled' : ''}`}>＋ Muat naik PDF<input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={scan} /></label><label className="ocr-option"><input type="checkbox" checked={forceOcr} disabled={busy} onChange={(event) => setForceOcr(event.target.checked)} /> Gunakan OCR pada semua halaman</label><span>Maksimum 20 MB · 10 halaman</span></div>
    <p className="import-privacy">PDF diproses dalam pelayar. Hanya kelas dan tugasan yang disahkan akan disimpan.</p>
    {busy && <div className="import-progress" role="status"><span>{progress || 'Menyediakan PDF…'}</span><button className="secondary" onClick={() => controller.current?.abort()}>Batal</button></div>}
    {error && <p className="auth-message error" role="alert">{error}</p>}
    {notice && <p className="import-notice" role="status">{notice}</p>}
    {draft && <div className="import-review"><h3>Semak import {fileName && <small>— {fileName}</small>}</h3><p>OCR boleh tersilap. Betulkan maklumat dan pilih baris yang ingin disimpan.</p>
      <details><summary>Semak teks PDF</summary><label>Teks yang dikesan<textarea value={text} onChange={(event) => setText(event.target.value)} rows="8" /></label><button className="secondary" onClick={() => { setDraft(parseScheduleText(text)); setReviewed(false); setError('') }}>Kesan semula</button><p>Isnin CSC210 Struktur Data 09:00–11:00<br />FYP301 Hantar cadangan projek 20/12/2026</p></details>
      {!draft.classes.length && !draft.tasks.length && <p className="import-notice">Tiada kelas atau tugasan dikesan. Semak teks atau tambah secara manual.</p>}
      <div className="import-list-heading"><h4>Kelas mingguan ({draft.classes.length})</h4><button className="secondary" onClick={() => add('classes')}>＋ Tambah kelas</button></div>
      {draft.classes.map((item, index) => <div className="import-draft-row" key={index}><label className="import-check"><input type="checkbox" checked={item.selected} onChange={(event) => update('classes', index, 'selected', event.target.checked)} /> Import kelas {index + 1}</label><div className="import-fields"><label>Nama kelas<input value={item.title} onChange={(event) => update('classes', index, 'title', event.target.value)} /></label><label>Kursus<input value={item.course} onChange={(event) => update('classes', index, 'course', event.target.value)} /></label><label>Hari<select value={item.day} onChange={(event) => update('classes', index, 'day', Number(event.target.value))}>{days.map((day, number) => <option key={day} value={number}>{day}</option>)}</select></label><label>Mula<input type="time" value={item.start} onChange={(event) => update('classes', index, 'start', event.target.value)} /></label><label>Tamat<input type="time" value={item.end} onChange={(event) => update('classes', index, 'end', event.target.value)} /></label></div></div>)}
      <div className="import-list-heading"><h4>Tugasan ({draft.tasks.length})</h4><button className="secondary" onClick={() => add('tasks')}>＋ Tambah tugasan</button></div>
      {draft.tasks.map((item, index) => <div className="import-draft-row" key={index}><label className="import-check"><input type="checkbox" checked={item.selected} onChange={(event) => update('tasks', index, 'selected', event.target.checked)} /> Import tugasan {index + 1}</label><div className="import-fields"><label>Nama tugasan<input value={item.title} onChange={(event) => update('tasks', index, 'title', event.target.value)} /></label><label>Kursus<input required value={item.course} onChange={(event) => update('tasks', index, 'course', event.target.value)} /></label><label>Tarikh akhir<input type="date" value={item.deadline} onChange={(event) => update('tasks', index, 'deadline', event.target.value)} /></label><label>Keutamaan<select value={item.priority} onChange={(event) => update('tasks', index, 'priority', event.target.value)}><option value="high">Tinggi</option><option value="medium">Sederhana</option><option value="low">Rendah</option></select></label><label>Anggaran masa (jam)<input type="number" min="0.5" step="0.5" value={item.estimatedHours} onChange={(event) => update('tasks', index, 'estimatedHours', event.target.value)} /></label></div></div>)}
      <label className="import-check"><input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} /> Saya telah menyemak maklumat yang dipilih.</label>
      <div className="import-review-actions"><button type="button" className="primary import-save" onClick={save}>Simpan dan susun jadual</button><button type="button" className="import-discard" onClick={discardImport}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6m4-6v6" /></svg>Padam import</button></div>
    </div>}
    <div className="saved-classes"><div className="saved-classes-heading"><h3>Jadual kelas ({classes.length})</h3><details className="class-period-info"><summary aria-label="Maklumat tempoh jadual kelas" title="Kelas berulang setiap minggu selama 6 bulan sahaja, bermula minggu yang dimasukkan.">i</summary><p>Kelas berulang setiap minggu selama 6 bulan sahaja, bermula minggu yang dimasukkan.</p></details></div>
      {editing && <form className="import-draft-row" onSubmit={(event) => { event.preventDefault(); try { onSaveClass(editing); setEditing(null); setError('') } catch (failure) { setError(failure.message) } }}><h4>Kemaskini kelas</h4><div className="import-fields">
        <label>Nama kelas<input required value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} /></label>
        <label>Kursus<input value={editing.course} onChange={(event) => setEditing({ ...editing, course: event.target.value })} /></label>
        <label>Hari<select value={editing.day} onChange={(event) => setEditing({ ...editing, day: Number(event.target.value) })}>{days.map((day, index) => <option key={day} value={index}>{day}</option>)}</select></label>
        <label>Mula<input required type="time" value={editing.start} onChange={(event) => setEditing({ ...editing, start: event.target.value })} /></label>
        <label>Tamat<input required type="time" value={editing.end} onChange={(event) => setEditing({ ...editing, end: event.target.value })} /></label>
      </div><div className="class-actions"><button type="button" className="secondary" onClick={() => setEditing(null)}>Batal</button><button className="primary" type="submit">Simpan perubahan</button></div></form>}
      {classes.length ? classes.map((item) => <div className="saved-class" key={item.id}><span><strong>{item.title}</strong><small>{item.course ? item.course + ' · ' : ''}{days[item.day]} · {item.start}–{item.end}</small>
        {item.calendarStartDate && item.calendarEndDate && <small>{formatDate(item.calendarStartDate, { day: 'numeric', month: 'short', year: 'numeric' })} – {formatDate(item.calendarEndDate, { day: 'numeric', month: 'short', year: 'numeric' })}</small>}
        <CalendarStatus status={item.calendarSync} link={item.googleEventLink} deleting={item.calendarDeleteRequested} classError={item.calendarError} />
      </span><div className="class-actions">
        {!item.calendarDeleteRequested && <button type="button" className="class-action class-update" onClick={() => { setEditing({ ...item }); setError('') }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m16 4 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15l-1 6Z" /></svg>Kemaskini</button>}
        {!item.calendarDeleteRequested && item.calendarSync === 'failed' && <button className="secondary" onClick={() => onRetryClass(item.id)}>Cuba lagi</button>}
        <button type="button" className="class-action class-delete" disabled={item.calendarDeleteRequested && item.calendarSync !== 'failed'} onClick={() => onDeleteClass(item.id)} aria-label={`Padam kelas ${item.title} dan siri Google Calendar`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6m4-6v6" /></svg>{item.calendarDeleteRequested ? item.calendarSync === 'failed' ? 'Cuba padam' : '…' : 'Padam'}</button>
      </div></div>) : <p>Belum ada kelas.</p>}
    </div>
  </section>
}
