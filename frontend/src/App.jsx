import LandingPage from './LandingPage'
import MonthlyReport from './components/MonthlyReport'
import { completionDate } from './lib/monthlyReport'
import CalendarStatus from './components/CalendarStatus'
import StudyflowLogo from './components/StudyflowLogo'
import ScheduleImport from './components/ScheduleImport'
import { ReminderFields, ReminderSummary, TaskAlerts } from './components/TaskReminders'
import { nextReminderDate, reminderClock, reminderError } from './lib/taskReminders'
import { mergeScheduleImport, validateClass } from './lib/scheduleImport'
import { useAutoClassCalendar } from './hooks/useAutoClassCalendar'
import { cacheView, readCachedView } from './lib/localSession'
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { focusTimerReducer, initialFocusTimer, validFocusMinutes } from './lib/focusTimer'
import { recordStudySession } from './lib/studySessions'
import { useAuth } from './hooks/useAuth'
import { useStudyflowData } from './hooks/useStudyflowData'
import { useAutoTaskCalendar } from './hooks/useAutoTaskCalendar'
import { connectGoogleCalendar, createCalendarEvent, disconnectGoogleCalendar, hasGoogleCalendarAccess, isGoogleConfigured, prepareGoogleCalendar, updateCalendarEvent } from './lib/googleCalendar'
import { isSupabaseConfigured, signInWithEmail, signOut, signUpWithEmail } from './lib/supabase'
import { daysUntil, formatDate, isoDate, planStudySessions, rebuildSuggestions, sessionClassConflicts, sortedTasks, uid } from './lib/planner'

const initialData = {
  schemaVersion: 2,
  profile: { name: 'Hilman' },
  tasks: [], classSchedule: [],
  sessions: [], suggestions: [],
  availability: { days: [1, 2, 3, 4, 5], start: '18:00', end: '21:00', length: 45 },
}

const nav = [
  ['dashboard', '◫', 'Halaman Utama'], ['tasks', '▤', 'Tugasan'],
  ['planner', '✳', 'Perancangan Jadual'], ['sessions', '◷', 'Sesi belajar'],
  ['reports', '▥', 'Laporan'],
]
const priorityText = { high: 'Tinggi', medium: 'Sederhana', low: 'Rendah' }
const dayNames = ['Aha', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab']

function App() {
  const [screen, setScreen] = useState(() => window.location.hash === '#app' ? 'app' : 'home')
  const { user, loading } = useAuth()

  const openApp = () => {
    window.location.hash = 'app'
    setScreen('app')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const backHome = () => {
    window.location.hash = ''
    setScreen('home')
    window.scrollTo({ top: 0 })
  }

  if (screen === 'home') return <LandingPage openApp={openApp} />
  if (loading) return <AuthLoading backHome={backHome} />
  if (!user) return <AuthPage backHome={backHome} />
  return <StudyflowApp key={user.id} user={user} />
}

function StudyflowApp({ user }) {
  const userInitialData = useMemo(() => ({
    ...initialData,
    profile: { name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Pelajar' },
  }), [user])
  const [data, setData, cloudStatus, cloudError, retryCloud] = useStudyflowData(userInitialData, user.id)
  const [view, setView] = useState(() => readCachedView(user.id))
  useEffect(() => { cacheView(user.id, view) }, [user.id, view])
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState(null)
  const [googleConnected, setGoogleConnected] = useState(false)
  const [syncing, setSyncing] = useState(null)
  const activeTasks = data.tasks.filter((task) => task.status === 'active')

  const notify = (message, error = false) => {
    setToast({ message, error })
    window.setTimeout(() => setToast(null), 3600)
  }

  const updateData = (patch) => setData((current) => ({ ...current, ...patch }))
  const taskById = (id) => data.tasks.find((task) => task.id === id)
  const planningReport = useMemo(() => planStudySessions(data.tasks, data.availability, {
    accepted: data.suggestions.filter((item) => item.status === 'accepted'),
    allowOverdue: Boolean(data.planner?.allowOverdue), classes: data.classSchedule || [],
  }), [data.tasks, data.availability, data.suggestions, data.planner?.allowOverdue, data.classSchedule])
  const refreshPlan = (allowOverdue = Boolean(data.planner?.allowOverdue)) => {
    setData((current) => ({
      ...current, planner: { ...current.planner, allowOverdue },
      suggestions: rebuildSuggestions(current.tasks, current.availability, current.suggestions, { allowOverdue, classes: current.classSchedule || [] }),
    }))
    notify(allowOverdue ? 'Jadual susulan dijana. Tarikh akhir asal dikekalkan.' : 'Jadual belajar telah dikemas kini.')
  }
  useEffect(() => {
    if (view !== 'planner' || !['synced', 'syncing'].includes(cloudStatus)) return
    if (data.suggestions.length || !planningReport.suggestions.length) return
    setData((current) => current.suggestions.length ? current : {
      ...current,
      suggestions: rebuildSuggestions(current.tasks, current.availability, current.suggestions, { allowOverdue: Boolean(current.planner?.allowOverdue), classes: current.classSchedule || [] }),
    })
  }, [view, cloudStatus, data.suggestions.length, planningReport, setData])
  useEffect(() => { prepareGoogleCalendar().catch(() => {}) }, [])
  useAutoTaskCalendar({
    tasks: data.tasks, suggestions: data.suggestions, calendarSessionBusy: Boolean(syncing), setData, userId: user.id, connected: googleConnected,
    setConnected: setGoogleConnected, ready: cloudStatus === 'synced' || cloudStatus === 'syncing', notify,
  })

  useAutoClassCalendar({
    classes: data.classSchedule || [], setData, userId: user.id, connected: googleConnected,
    setConnected: setGoogleConnected, ready: cloudStatus === 'synced' || cloudStatus === 'syncing', notify,
  })

  const requestTaskCalendarAccess = () => {
    if (hasGoogleCalendarAccess()) setGoogleConnected(true)
    else void connectGoogle()
  }
  const importSchedule = (imported) => {
    if (!['synced', 'syncing'].includes(cloudStatus)) throw new Error('Tunggu sehingga akaun disambungkan sebelum menyimpan.')
    setData((current) => mergeScheduleImport(current, imported))
    if (imported.tasks.length || imported.classes.length) requestTaskCalendarAccess()
  }
  const deleteClass = (id) => {
    setData((current) => ({ ...current, classSchedule: (current.classSchedule || []).map((item) => item.id === id ? { ...item, calendarDeleteRequested: true, calendarSync: 'pending', calendarError: null } : item) }))
    notify('Memadam kelas daripada Google Calendar…')
    requestTaskCalendarAccess()
  }
  const saveClass = (lesson) => {
    const error = validateClass(lesson)
    if (error) throw new Error(error)
    setData((current) => {
      const classes = (current.classSchedule || []).map((item) => item.id === lesson.id ? {
        ...item, title: lesson.title.trim(), course: lesson.course.trim(), day: Number(lesson.day), start: lesson.start, end: lesson.end,
        calendarSync: 'pending', calendarError: null,
      } : item)
      return { ...current, classSchedule: classes, suggestions: rebuildSuggestions(current.tasks, current.availability, current.suggestions, { classes, allowOverdue: Boolean(current.planner?.allowOverdue) }) }
    })
    notify('Kelas dikemas kini.')
    requestTaskCalendarAccess()
  }
  const retryClass = (id) => {
    setData((current) => ({ ...current, classSchedule: (current.classSchedule || []).map((item) => item.id === id ? { ...item, calendarSync: 'pending', calendarError: null } : item) }))
    requestTaskCalendarAccess()
  }
  const saveTask = (task) => {
    setData((current) => {
      const existing = current.tasks.find((item) => item.id === task.id)
      const savedTask = {
        ...existing, ...task,
        completedAt: completionDate(task, existing),
        googleEventId: existing?.googleEventId || task.googleEventId,
        googleEventLink: existing?.googleEventLink || task.googleEventLink,
        reminderEventId: existing?.reminderEventId,
        taskCalendarFingerprint: existing?.taskCalendarFingerprint,
        taskCalendarSync: 'pending', taskSyncError: null,
      }
      const tasks = existing ? current.tasks.map((item) => item.id === task.id ? savedTask : item) : [...current.tasks, savedTask]
      return {
        ...current, tasks,
        suggestions: rebuildSuggestions(tasks, current.availability, current.suggestions, { allowOverdue: Boolean(current.planner?.allowOverdue), classes: current.classSchedule || [] }),
      }
    })
    setModal(null)
    notify('Tugasan disimpan.')
    requestTaskCalendarAccess()
  }
  const deleteTask = (id) => {
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) => task.id === id ? {
        ...task, taskCalendarDeleteRequested: true, taskCalendarSync: 'pending', taskSyncError: null,
      } : task),
    }))
    notify('Memadam tugasan dan acara Google Calendar…')
    requestTaskCalendarAccess()
  }
  const completeTask = (id) => {
    setData((current) => {
      const tasks = current.tasks.map((task) => task.id === id && task.status === 'active' && !task.taskCalendarDeleteRequested ? {
        ...task, status: 'completed', completedAt: new Date().toISOString(),
        taskCalendarSync: 'pending', taskSyncError: null,
      } : task)
      return {
        ...current, tasks,
        suggestions: rebuildSuggestions(tasks, current.availability, current.suggestions, { allowOverdue: Boolean(current.planner?.allowOverdue), classes: current.classSchedule || [] }),
      }
    })
    notify('Tugasan ditandakan selesai.')
    requestTaskCalendarAccess()
  }
  const connectGoogle = async () => {
    try { await connectGoogleCalendar(); setGoogleConnected(true); notify('Google Calendar disambungkan.') }
    catch (error) { setGoogleConnected(false); notify(calendarConnectionMessage(error), true) }
  }
  const disconnectGoogle = () => { disconnectGoogleCalendar(); setGoogleConnected(false); notify('Google Calendar diputuskan.') }
  const syncSuggestion = async (suggestion) => {
    const task = taskById(suggestion.taskId)
    if (!task || task.taskCalendarDeleteRequested) throw new Error('Tugasan ini telah dipadam atau sedang dipadam.')
    if (sessionClassConflicts(suggestion, data.classSchedule || []).length) throw new Error('Sesi bertindih dengan kelas. Pilih masa lain.')
    const calendarData = {
      title: task.title,
      course: task.course,
      taskId: task.id,
      suggestionId: suggestion.id,
      date: suggestion.date,
      time: suggestion.time,
      duration: suggestion.duration,
    }
    const event = suggestion.googleEventId
      ? await updateCalendarEvent(suggestion.googleEventId, calendarData)
      : await createCalendarEvent(calendarData)
    return {
      status: 'accepted',
      googleEventId: event.id,
      htmlLink: event.htmlLink,
      calendarSync: 'synced',
      calendarSyncedAt: new Date().toISOString(),
      syncError: null,
    }
  }
  const acceptSuggestion = async (suggestion) => {
    setSyncing(suggestion.id)
    try {
      const calendarPatch = await syncSuggestion(suggestion)
      setGoogleConnected(true)
      setData((current) => ({ ...current, suggestions: current.suggestions.map((item) => item.id === suggestion.id ? { ...item, ...calendarPatch } : item) }))
      notify(suggestion.googleEventId ? 'Acara Google Calendar dikemas kini.' : 'Sesi ditambah ke Google Calendar.')
    } catch (error) {
      setData((current) => ({ ...current, suggestions: current.suggestions.map((item) => item.id === suggestion.id ? { ...item, calendarSync: 'failed', syncError: error.message } : item) }))
      notify(error.message, true)
    }
    finally { setSyncing(null) }
  }
  const syncAllCalendarSessions = async () => {
    const accepted = data.suggestions.filter((item) => item.status === 'accepted')
    if (!accepted.length) { notify('Belum ada sesi diterima untuk dikemaskini.', true); return }
    setSyncing('all')
    try {
      await connectGoogleCalendar()
      setGoogleConnected(true)
    } catch (error) {
      setSyncing(null)
      notify(error.message, true)
      return
    }
    const patches = new Map()
    let failed = 0
    for (const suggestion of accepted) {
      try { patches.set(suggestion.id, await syncSuggestion(suggestion)) }
      catch (error) { failed += 1; patches.set(suggestion.id, { calendarSync: 'failed', syncError: error.message }) }
    }
    setData((current) => ({ ...current, suggestions: current.suggestions.map((item) => patches.has(item.id) ? { ...item, ...patches.get(item.id) } : item) }))
    setSyncing(null)
    notify(failed ? `${accepted.length - failed} sesi berjaya, ${failed} sesi gagal disegerakkan.` : `${accepted.length} sesi disegerakkan ke Google Calendar.`, failed > 0)
  }
  const updateSuggestion = (id, patch) => setData((current) => ({ ...current, suggestions: current.suggestions.map((item) => item.id === id ? { ...item, ...patch } : item) }))
  const addSession = (session, { reflection = false } = {}) => {
    if (!Number.isInteger(Number(session.duration)) || Number(session.duration) < 1 || Number(session.duration) > 1440) {
      notify('Masukkan tempoh antara 1 hingga 1440 minit.', true)
      return
    }
    const record = { ...session, duration: Number(session.duration), id: uid(), date: isoDate(), createdAt: Date.now(), source: reflection ? 'reflection' : 'focus' }
    setData((current) => recordStudySession(current, record, { completeTask: reflection }))
    setModal(null)
    notify(reflection ? session.completed && session.taskId ? 'Refleksi disimpan. Tugasan selesai.' : 'Refleksi disimpan.' : 'Sesi belajar direkodkan.')
    if (reflection && session.completed && session.taskId) requestTaskCalendarAccess()
  }
  const deleteSession = (id) => {
    if (!window.confirm('Padam rekod sesi ini?')) return
    setData((current) => ({ ...current, sessions: current.sessions.filter((session) => session.id !== id) }))
    notify('Rekod sesi dipadam.')
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" aria-label="Studyflow, halaman utama" onClick={() => setView('dashboard')}><StudyflowLogo sidebar /></button>
      <nav aria-label="Ruang kerja">{nav.map(([id, icon, label]) => <button key={id} aria-label={label} aria-current={view === id ? 'page' : undefined} className={view === id ? 'active' : ''} onClick={() => setView(id)}><i>{icon}</i><span>{label}</span>{id === 'tasks' && <b>{activeTasks.length}</b>}</button>)}</nav>
      <button className="profile" aria-label="Profil pelajar" onClick={() => setModal({ type: 'profile' })}><span className="avatar">{data.profile.name[0]}</span><span><strong>{data.profile.name}</strong><small>Pelajar</small></span></button>
    </aside>

    <main>
      <header className="topbar">
        <div className="workspace-heading">
          {view === 'dashboard' && <strong>Halaman Utama</strong>}
          <time>{new Date().toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</time>
        </div>
        <div className="workspace-tools">
          <button className={`cloud-status ${cloudStatus}`} onClick={cloudStatus === 'error' ? retryCloud : undefined} title={cloudStatus === 'error' ? 'Cuba lagi' : 'Status simpanan'}>
            ● {cloudStatus === 'synced' ? 'Disimpan' : cloudStatus === 'syncing' ? 'Menyimpan…' : cloudStatus === 'connecting' ? 'Menyambung…' : cloudStatus === 'error' ? 'Gagal disegerakkan' : 'Mod tempatan'}
          </button>
          <button className={`calendar-state ${googleConnected ? 'connected' : ''}`} onClick={googleConnected ? disconnectGoogle : connectGoogle} aria-label={googleConnected ? 'Putuskan sambungan Google Calendar' : 'Sambung Google Calendar'}>
            <span>G</span>{googleConnected ? 'Google Calendar disambungkan' : 'Sambung Google Calendar'}
          </button>
          <button className="topbar-profile" aria-label="Tetapan akaun" onClick={() => setModal({ type: 'profile' })}><span>{data.profile.name.slice(0, 2).toUpperCase()}</span><strong>{data.profile.name}</strong><i>⌄</i></button>
        </div>
      </header>
      {cloudStatus === 'error' && <div className="cloud-alert" role="alert">
        <span><strong>Data akaun belum disegerakkan.</strong><small>{cloudError?.includes('Sesi tamat') ? 'Sesi tamat. Log masuk semula.' : 'Semak sambungan internet dan cuba lagi.'}</small></span>
        <button onClick={retryCloud}>Cuba lagi</button>
      </div>}
      {view === 'dashboard' && <Dashboard data={data} tasks={activeTasks} taskById={taskById} openTask={() => setModal({ type: 'task' })} changeView={setView} connectGoogle={connectGoogle} googleConnected={googleConnected} />}
      {view === 'tasks' && <Tasks tasks={data.tasks} googleConnected={googleConnected} openTask={(task) => setModal({ type: 'task', task })} completeTask={completeTask} deleteTask={deleteTask} />}
      {view === 'planner' && <Planner data={data} onImport={importSchedule} onDeleteClass={deleteClass} onSaveClass={saveClass} onRetryClass={retryClass} />}
      {view === 'sessions' && <Sessions tasks={activeTasks} sessions={data.sessions} taskById={taskById} addSession={addSession} deleteSession={deleteSession} openManual={() => setModal({ type: 'session' })} />}
      {view === 'reports' && <MonthlyReport data={data} email={user.email} cloudStatus={cloudStatus} />}
    </main>
    {modal?.type === 'task' && <TaskModal task={modal.task} close={() => setModal(null)} save={saveTask} />}
    {modal?.type === 'availability' && <AvailabilityModal value={data.availability} close={() => setModal(null)} save={(availability) => { setData((current) => ({ ...current, availability, suggestions: rebuildSuggestions(current.tasks, availability, current.suggestions, { allowOverdue: Boolean(current.planner?.allowOverdue), classes: current.classSchedule || [] }) })); setModal(null); notify('Tetapan masa lapang disimpan.') }} />}
    {modal?.type === 'session' && <SessionModal tasks={data.tasks.filter((task) => !task.taskCalendarDeleteRequested)} close={() => setModal(null)} save={(reflection) => addSession(reflection, { reflection: true })} />}
    {modal?.type === 'suggestion' && <SuggestionModal value={modal.suggestion} task={taskById(modal.suggestion.taskId)} close={() => setModal(null)} save={(patch) => { updateSuggestion(modal.suggestion.id, patch); setModal(null); notify('Cadangan dikemas kini.') }} />}
    {modal?.type === 'profile' && <ProfileModal profile={data.profile} email={user.email} configured={isGoogleConfigured()} connected={googleConnected} close={() => setModal(null)} save={(profile) => { updateData({ profile }); setModal(null); notify('Profil disimpan.') }} connect={connectGoogle} disconnect={disconnectGoogle} logout={async () => { disconnectGoogleCalendar(); await signOut() }} />}
    <TaskAlerts tasks={data.tasks} userId={user.id} ready={cloudStatus !== 'connecting'} />
    {toast && modal?.type !== 'task' && <div role={toast.error ? 'alert' : 'status'} className={`toast ${toast.error ? 'error' : ''}`}>{toast.message}</div>}
  </div>
}

function calendarConnectionMessage(error) {
  if (!isGoogleConfigured()) return 'Sambungan Google Calendar belum tersedia.'
  if (error?.message === 'popup_closed') return 'Sambungan Google Calendar dibatalkan.'
  if (error?.message === 'popup_failed_to_open') return 'Benarkan tetingkap timbul untuk menyambungkan Google Calendar.'
  return 'Google Calendar tidak dapat disambungkan. Semak kebenaran akaun Google dan cuba lagi.'
}

function friendlyAuthError(message) {
  const value = String(message || '')
  if (value.includes('Invalid login credentials')) return 'E-mel atau kata laluan tidak betul.'
  if (value.includes('Email not confirmed')) return 'Sahkan e-mel anda dahulu sebelum log masuk.'
  if (value.includes('User already registered')) return 'Akaun dengan e-mel ini sudah wujud.'
  if (value.includes('Password should be')) return 'Gunakan sekurang-kurangnya 6 aksara.'
  if (value.includes('rate limit')) return 'Terlalu banyak percubaan. Sila cuba sebentar lagi.'
  if (value.includes('Failed to fetch')) return 'Semak sambungan internet dan cuba lagi.'
  return 'Pengesahan gagal. Cuba lagi.'
}

function AuthLoading({ backHome }) {
  return <main className="auth-page"><button className="auth-back" onClick={backHome}>← Kembali</button><div className="auth-loading"><img src="/images/studyflow-icon.svg" alt="Studyflow" width="56" height="56" /><i></i><p>Menyemak sesi anda…</p></div></main>
}

function AuthPage({ backHome }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const field = (name) => ({ value: form[name], onChange: (event) => setForm({ ...form, [name]: event.target.value }) })

  const changeMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setNotice('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'login') {
        await signInWithEmail(form.email.trim(), form.password)
      } else {
        const result = await signUpWithEmail(form.name.trim(), form.email.trim(), form.password)
        if (!result.session) {
          setNotice('Sahkan akaun melalui e-mel sebelum log masuk.')
          setMode('login')
          setForm((current) => ({ ...current, password: '' }))
        }
      }
    } catch (authError) {
      setError(friendlyAuthError(authError.message))
    } finally {
      setSubmitting(false)
    }
  }

  return <main className="auth-page">
    <button className="auth-back" onClick={backHome}>← Kembali ke laman utama</button>
    <section className="auth-shell">
      <aside className="auth-story">
        <button className="auth-brand" aria-label="Studyflow, halaman utama" onClick={backHome}><StudyflowLogo /></button>
        <div className="auth-story-copy"><h1>Rancang dengan jelas.<br /><em>Belajar dengan tenang.</em></h1></div>
        <figure className="auth-student-photo"><img src="/images/student-login-male.png" alt="Pelajar lelaki sedang belajar dengan komputer riba dan buku nota" /></figure>
      </aside>
      <div className="auth-card">
        <button className="auth-mobile-brand" aria-label="Studyflow, halaman utama" onClick={backHome}><StudyflowLogo /></button>
        <header><h2>{mode === 'login' ? 'Selamat kembali' : 'Cipta akaun Studyflow'}</h2></header>
        <div className="auth-tabs" role="group" aria-label="Pilihan log masuk atau daftar akaun"><button type="button" aria-pressed={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => changeMode('login')}>Log masuk</button><button type="button" aria-pressed={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => changeMode('signup')}>Daftar akaun</button></div>
        {!isSupabaseConfigured && <div role="alert" className="auth-message error">Perkhidmatan akaun belum tersedia. Hubungi pentadbir.</div>}
        {notice && <div role="status" className="auth-message success">✓ {notice}</div>}
        {error && <div role="alert" className="auth-message error">! {error}</div>}
        <form onSubmit={submit}>
          {mode === 'signup' && <label>Nama penuh<input required autoComplete="name" {...field('name')} /></label>}
          <label>Alamat e-mel<input required type="email" autoComplete="email" {...field('email')} placeholder="nama@pelajar.edu.my" /></label>
          <label>Kata laluan<div className="password-field"><input required minLength="6" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} {...field('password')} placeholder={mode === 'signup' ? 'Sekurang-kurangnya 6 aksara' : undefined} /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Sembunyikan kata laluan' : 'Tunjukkan kata laluan'}>{showPassword ? 'Sembunyi' : 'Lihat'}</button></div></label>
          <button className="auth-submit" disabled={submitting || !isSupabaseConfigured}>{submitting ? 'Memproses…' : mode === 'login' ? 'Log masuk →' : 'Cipta akaun →'}</button>
        </form>
      </div>
    </section>
  </main>
}

function PageTitle({ title, action }) {
  return <div className="page-title"><h1>{title}</h1>{action}</div>
}

function Dashboard({ data, tasks, taskById, openTask, changeView, connectGoogle, googleConnected }) {
  const weekStart = useMemo(() => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); d.setHours(0, 0, 0, 0); return d }, [])
  const sessions = data.sessions.filter((item) => new Date(`${item.date}T12:00:00`) >= weekStart)
  const actual = sessions.reduce((sum, item) => sum + Number(item.duration), 0)
  const planned = data.suggestions.filter((item) => item.status === 'accepted' && new Date(`${item.date}T12:00:00`) >= weekStart).reduce((sum, item) => sum + Number(item.duration), 0)
  const percent = planned ? Math.min(100, Math.round(actual / planned * 100)) : 0
  const overdue = tasks.filter((task) => daysUntil(task.deadline) < 0).length
  const dueToday = tasks.filter((task) => daysUntil(task.deadline) === 0).length
  const completedTasks = data.tasks.filter((task) => task.status === 'completed').length
  const taskCompletionRate = data.tasks.length ? Math.round(completedTasks / data.tasks.length * 100) : 0
  const days = Array.from({ length: 7 }, (_, index) => { const d = new Date(weekStart); d.setDate(d.getDate() + index); return d })
  const todayItems = data.suggestions.filter((item) => item.status === 'accepted' && item.date === isoDate() && taskById(item.taskId)?.status === 'active' && !taskById(item.taskId)?.taskCalendarDeleteRequested)
  return <section className="view dashboard-view">
    <div className="welcome-banner"><div className="welcome-copy"><h1>Hai, {data.profile.name}!</h1><button onClick={openTask}>＋ Tugasan baharu <span>↗</span></button></div><StudyIllustration /></div>
    <div className="overview-heading"><h2>Gambaran keseluruhan</h2></div>
    <div className="stats">
      <Stat title="Tugasan aktif" icon="▤" value={tasks.length} foot={overdue ? `${overdue} melepasi tarikh akhir` : dueToday ? `${dueToday} perlu dihantar hari ini` : 'Tiada tarikh akhir hari ini'} />
      <Stat title="Masa belajar minggu ini" icon="◷" value={`${Math.floor(actual / 60)}j ${String(actual % 60).padStart(2, '0')}m`} foot={`${sessions.length} sesi`} />
      <Stat title="Tugasan selesai" icon="✓" value={completedTasks} foot={`${taskCompletionRate}% daripada semua tugasan`} />
    </div>
    <div className="dashboard-grid">
      <article className="panel priority-panel"><PanelHead title="Keutamaan anda" action={<button className="link" onClick={() => changeView('tasks')}>Lihat semua ↗</button>} /><div className="priority-list">{sortedTasks(tasks).slice(0, 4).map((task, index) => <button className="priority-row" key={task.id} onClick={() => changeView('tasks')}><span className={`task-thumbnail thumb-${index % 4}`} aria-hidden="true">{['▤', '◇', '⌘', '✳'][index % 4]}</span><span className="priority-description"><strong>{task.title}</strong><small>{task.course} · Anggaran {task.estimatedHours} jam</small><em className={task.priority}>{priorityText[task.priority]}</em></span><time className={daysUntil(task.deadline) <= 2 ? 'urgent' : ''}>{daysUntil(task.deadline) === 0 ? 'Hari ini' : daysUntil(task.deadline) === 1 ? 'Esok' : formatDate(task.deadline)}</time><span className="row-arrow" aria-hidden="true">↗</span></button>)}{!tasks.length && <div className="dashboard-empty"><Empty text="Tiada tugasan aktif." /><button className="link" onClick={openTask}>＋ Tugasan baharu</button></div>}</div></article>
      <article className="panel week-panel"><PanelHead title="Minggu ini" /><div className="week-days">{days.map((day) => <div className={isoDate(day) === isoDate() ? 'today' : ''} key={day.toISOString()}><small>{dayNames[day.getDay()]}</small><span>{day.getDate()}</span></div>)}</div><div className="agenda">{todayItems.map((item) => <div key={item.id}><time>{item.time}</time><i></i><span><strong>{taskById(item.taskId)?.title}</strong><small>{item.duration} minit</small></span></div>)}{!todayItems.length && <Empty text="Tiada sesi hari ini." />}</div><button className="google-row" onClick={connectGoogle}><b>G</b><span><strong>{googleConnected ? 'Google Calendar disambungkan' : 'Sambung Google Calendar'}</strong></span><i>→</i></button></article>
    </div>
    {planned > 0 && <article className="panel progress"><PanelHead title="Masa sebenar berbanding rancangan minggu ini" /><div><strong>{(actual / 60).toFixed(actual % 60 ? 1 : 0)} <small>/ {(planned / 60).toFixed(planned % 60 ? 1 : 0)} jam</small></strong><span><i style={{ width: `${percent}%` }} /></span><b>{percent}%</b></div></article>}
  </section>
}

function StudyIllustration() {
  return <svg className="study-illustration" viewBox="0 0 370 240" fill="none" aria-hidden="true">
    <circle cx="225" cy="112" r="96" fill="#D4C3FA"/><circle cx="322" cy="55" r="7" stroke="#A18AD6" strokeWidth="2"/><circle cx="54" cy="101" r="5" stroke="#A18AD6" strokeWidth="2"/>
    <path d="M79 53h21m-10-10v20M312 118h14m-7-7v14" stroke="#AF99DD" strokeWidth="2"/>
    <path d="M126 195c-16-37-35-87-8-98 28-11 74 6 89 46l10 52" fill="#7350AB"/>
    <path d="M177 120c-28-6-33-29-20-49 3-31 15-52 43-50 30 2 40 25 38 49 13 19 25 34 9 55l-70-5Z" fill="#39205E"/>
    <path d="M185 91c-25 7-35 21-40 49l-12 43 105 4-6-54c-2-24-14-36-33-42" fill="#F8CF4D"/>
    <path d="m187 84-1 21 12 13 12-14-9-22" fill="#EAA48D"/>
    <path d="M177 53c-6 25 3 43 18 44 17 1 27-20 22-41-15 3-24-3-30-12l-10 9Z" fill="#F5B9A0"/>
    <path d="m163 123-5 41 39 13 7-10-29-17 4-24M224 126l12 28 27 4-2 13-40-5-13-25" fill="#F5B9A0"/>
    <path d="m183 109 13 65 11-64-9 8-15-9Z" fill="#FFF8E8"/>
    <path d="m88 196 199 6 56 17-197 12-58-20v-15Z" fill="#FFF" stroke="#9470CD" strokeWidth="2"/>
    <path d="m88 196 195-6 60 17-197 11-58-22Z" fill="#EEE5FC" stroke="#9470CD" strokeWidth="2"/>
    <path d="m146 218 1 13m-39-35 165-4" stroke="#9470CD" strokeWidth="2"/>
    <path d="m212 182 22-67c1-5 5-7 10-7h87c7 0 10 4 8 10l-23 66-104-2Z" fill="#63369A"/>
    <path d="m199 182 117 2-11 8-106-2c-5 0-5-7 0-8Z" fill="#A88AD1"/>
    <ellipse cx="280" cy="147" rx="8" ry="6" transform="rotate(-25 280 147)" fill="#C4AAE9"/>
    <path d="m116 174 5 24h18l5-24" fill="#FFF"/><ellipse cx="130" cy="174" rx="14" ry="4" fill="#AA89CE"/><path d="M144 177c15-3 11 14-3 12" stroke="#FFF" strokeWidth="3"/>
    <path d="m128 173-4-22" stroke="#664291" strokeWidth="2"/><path d="m124 158-8-6m9 10 7-9" stroke="#664291" strokeWidth="2"/>
    <path d="M68 159h30v26H68z" fill="#B79ADD"/><path d="M74 165h18m-18 5h12" stroke="#EEE5FC" strokeWidth="2"/>
  </svg>
}

function Stat({ title, icon, value, foot, onClick }) { const content = <><span>{title}<i aria-hidden="true">{icon}</i></span><strong>{value}</strong><small>{foot}</small></>; return onClick ? <button className="stat clickable" onClick={onClick}>{content}</button> : <article className="stat">{content}</article> }
function PanelHead({ title, action }) { return <header className="panel-head"><div><h2>{title}</h2></div>{action}</header> }
function Empty({ text }) { return <div className="empty">✦<span>{text}</span></div> }

function TaskDeadline({ task }) {
  const days = daysUntil(task.deadline)
  const relative = days < 0 ? `${-days} hari lewat` : days === 0 ? 'Hari ini' : days === 1 ? 'Esok' : `${days} hari lagi`
  return <time dateTime={task.deadline}>
    <strong>{formatDate(task.deadline, { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
    {task.status === 'active' && <small>{relative}</small>}
  </time>
}

function Tasks({ tasks, googleConnected, openTask, completeTask, deleteTask }) {
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('deadline')
  const visible = sortedTasks(tasks.filter((task) => filter === 'all' || task.status === filter), sort)
  return <section className="view">
    <PageTitle title="Tugasan" action={<button className="primary" onClick={() => openTask()}>＋ Tugasan baharu</button>} />
    {!googleConnected && <div className="task-calendar-note"><b aria-hidden="true">G</b><strong>Sambungkan Google Calendar untuk menyegerakkan tarikh akhir dan peringatan.</strong></div>}
    <div className="filters"><div>{[['all', 'Semua'], ['active', 'Aktif'], ['completed', 'Selesai']].map(([id, label]) => <button aria-pressed={filter === id} className={filter === id ? 'active' : ''} key={id} onClick={() => setFilter(id)}>{label}</button>)}</div><select aria-label="Susun tugasan" value={sort} onChange={(e) => setSort(e.target.value)}><option value="deadline">Tarikh akhir terdekat</option><option value="priority">Keutamaan tertinggi</option></select></div>
    <div className="task-list">{visible.map((task) => <article className="task-card" key={task.id}>
      <span><strong>{task.title}</strong><small>{task.course} · Anggaran {task.estimatedHours} jam</small>
        <ReminderSummary task={task} />
        <CalendarStatus status={task.taskCalendarSync || (task.googleEventId ? 'synced' : 'pending')}
          link={task.googleEventLink} deleting={task.taskCalendarDeleteRequested} />
      </span>
      <em className={task.priority}>{priorityText[task.priority]}</em>
      <TaskDeadline task={task} />
      <div>
        <button className="task-edit" title="Kemaskini tugasan" aria-label={`Kemaskini ${task.title}`} disabled={Boolean(task.taskCalendarDeleteRequested)} onClick={() => openTask(task)}>✎</button>
        {filter !== 'completed' && (
          <button type="button" className={`task-check${task.status === 'completed' ? ' is-done' : ''}`}
            disabled={task.status === 'completed' || Boolean(task.taskCalendarDeleteRequested)}
            title={task.status === 'completed' ? 'Selesai' : 'Tandakan selesai'}
            aria-label={task.status === 'completed' ? `${task.title} selesai` : `Tandakan ${task.title} sebagai selesai`}
            onClick={() => completeTask(task.id)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7" /></svg>
          </button>
        )}
        <button className="task-delete" title="Padam tugasan dan jadual daripada Google Calendar" aria-label={`Padam ${task.title} dan acara Google Calendar`} disabled={task.taskCalendarDeleteRequested && task.taskCalendarSync !== 'failed'} onClick={() => deleteTask(task.id)}>{task.taskCalendarDeleteRequested ? (task.taskCalendarSync === 'failed' ? 'Cuba padam' : '…') : '×'}</button>
      </div>
    </article>)}{!visible.length && <div className="panel"><Empty text={filter === 'completed' ? 'Belum ada tugasan selesai.' : filter === 'active' ? 'Tiada tugasan aktif.' : 'Belum ada tugasan.'} /></div>}</div>
  </section>
}

function Planner({ data, onImport, onDeleteClass, onSaveClass, onRetryClass }) {
  return <section className="view">
    <PageTitle title="Perancangan Jadual" />
    <ScheduleImport classes={data.classSchedule || []} onImport={onImport} onDeleteClass={onDeleteClass} onSaveClass={onSaveClass} onRetryClass={onRetryClass} />
  </section>
}

function Sessions({ tasks, sessions, taskById, addSession, deleteSession, openManual }) {
  const [selected, setSelected] = useState('')
  const [durationInput, setDurationInput] = useState('25')
  const [timer, dispatch] = useReducer(focusTimerReducer, initialFocusTimer)
  const completionHandled = useRef(false)
  const { seconds, minutes, running } = timer
  const inProgress = seconds < minutes * 60
  const validDuration = validFocusMinutes(durationInput)
  const durationHelp = !validDuration ? 'Masukkan 1 hingga 240 minit.'
    : running ? 'Pilih “Rehat sebentar” untuk mengubah tempoh.'
      : inProgress ? 'Mengubah tempoh akan memulakan semula pemasa.' : ''
  useEffect(() => {
    if (!running) return
    const interval = window.setInterval(() => dispatch({ type: 'tick' }), 1000)
    return () => window.clearInterval(interval)
  }, [running])
  useEffect(() => {
    if (seconds > 0) { completionHandled.current = false; return }
    if (completionHandled.current) return
    completionHandled.current = true
    dispatch({ type: 'reset' })
    addSession({ taskId: selected, duration: minutes, completed: true, note: `Sesi fokus ${minutes} minit` })
  }, [seconds, minutes, selected, addSession])
  const reset = () => { dispatch({ type: 'reset' }); setDurationInput(String(minutes)) }
  return <section className="view sessions-view">
    <PageTitle title="Sesi belajar" action={<button className="primary" onClick={openManual}>＋ Refleksi pembelajaran</button>} />
    <div className="timer-panel"><span><h2>Sesi fokus</h2>
      <div className="focus-settings"><label>Tugasan<select value={selected} disabled={running || inProgress} onChange={(e) => setSelected(e.target.value)}><option value="">Pembelajaran umum</option>{tasks.map((task) => <option value={task.id} key={task.id}>{task.title}</option>)}</select></label>
        <label>Tempoh (minit)<input type="number" min="1" max="240" step="1" value={durationInput} disabled={running} aria-invalid={!validDuration} aria-describedby={durationHelp ? 'focus-duration-help' : undefined} onChange={(event) => { setDurationInput(event.target.value); dispatch({ type: 'duration', value: event.target.value }) }} /></label></div>
      {durationHelp && <p className="focus-duration-help" id="focus-duration-help">{durationHelp}</p>}
    </span><div><strong aria-label={`Baki masa ${Math.floor(seconds / 60)} minit ${seconds % 60} saat`}>{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</strong><span><button type="button" className="primary small" disabled={!validDuration} onClick={() => dispatch({ type: 'toggle' })}>{running ? 'Rehat sebentar' : inProgress ? 'Sambung' : 'Mula sesi'}</button>{(running || inProgress) && <button type="button" title="Tetapkan semula pemasa" aria-label="Tetapkan semula pemasa" onClick={reset}>↺</button>}</span></div></div>
    <article className="panel"><PanelHead title="Senarai Refleksi Pembelajaran" /><div className="history">{sessions.map((session) => <div key={session.id}><i className={session.completed ? '' : 'incomplete'}>{session.completed ? '✓' : '◷'}</i><span><strong>{taskById(session.taskId)?.title || 'Pembelajaran umum'}</strong><small>{formatDate(session.date, { weekday: 'short', day: 'numeric', month: 'short' })} {session.note && !(session.source === 'focus' && session.note === `Sesi fokus ${session.duration} minit`) && `· ${session.note}`}</small></span><div className="history-actions"><b>{session.duration} minit</b><button type="button" className="delete-session" onClick={() => deleteSession(session.id)} aria-label={`Padam sesi ${taskById(session.taskId)?.title || 'Pembelajaran umum'} pada ${session.date}`}>Padam</button></div></div>)}{!sessions.length && <Empty text="Belum ada sesi direkodkan." />}</div></article>
  </section>
}

function Modal({ children, close, title, eyebrow, className = '' }) { return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}><div className={`modal ${className}`}><header><span>{eyebrow && <small>{eyebrow}</small>}<h2>{title}</h2></span><button aria-label="Tutup" onClick={close}>×</button></header>{children}</div></div> }
function Actions({ close, label = 'Simpan' }) { return <div className="modal-actions"><button type="button" className="secondary" onClick={close}>Batal</button><button className="primary" type="submit">{label}</button></div> }

function TaskModal({ task, close, save }) {
  const [form, setForm] = useState(() => task || {
    id: uid(), title: '', course: '', deadline: reminderClock().date,
    priority: 'medium', estimatedHours: 2, status: 'active', reminder: null,
  })
  const [error, setError] = useState('')
  const field = (name) => ({
    value: form[name],
    onChange: (e) => {
      setError('')
      setForm({ ...form, [name]: e.target.value })
    },
  })
  const submit = (event) => {
    event.preventDefault()
    let reminder = form.reminder
    if (reminder && form.status === 'active') {
      const problem = reminderError(reminder, form.deadline)
      if (problem) { setError(problem); return }
      if (reminder.frequency === 'dates') reminder = { ...reminder, dates: [...new Set(reminder.dates)].sort() }
      const changed = task?.deadline !== form.deadline || JSON.stringify(task?.reminder) !== JSON.stringify(reminder)
      if (changed && !nextReminderDate(reminder, form.deadline)) {
        setError('Pilih waktu peringatan yang belum berlalu.')
        return
      }
    }
    save({ ...form, estimatedHours: Number(form.estimatedHours), reminder })
  }
  return <Modal close={close} title={task ? 'Kemaskini tugasan' : 'Tugasan baharu'} className="task-modal">
    <form onSubmit={submit}>
      <label>Nama tugasan<input required {...field('title')} placeholder="Siapkan laporan projek" /></label>
      <div className="form-grid">
        <label>Kursus<input required {...field('course')} placeholder="FYP301" /></label>
        <label>Tarikh akhir<input required type="date" {...field('deadline')} /></label>
      </div>
      <div className="form-grid">
        <label>Keutamaan<select {...field('priority')}><option value="high">Tinggi</option><option value="medium">Sederhana</option><option value="low">Rendah</option></select></label>
        <label>Anggaran masa (jam)<input required type="number" min="0.5" step="0.5" {...field('estimatedHours')} /></label>
      </div>
      {task?.status === 'completed' && <label>Status tugasan<select {...field('status')}>
        <option value="completed">Selesai</option>
        <option value="active">Belum selesai</option>
      </select></label>}
      {form.status === 'active'
        ? <ReminderFields value={form.reminder} deadline={form.deadline} error={error}
            onChange={(reminder) => { setError(''); setForm({ ...form, reminder }) }} />
        : form.reminder && <p className="reminder-paused">Peringatan dihentikan apabila tugasan selesai.</p>}
      <Actions close={close} />
    </form>
  </Modal>
}
function AvailabilityModal({ value, close, save }) {
  const [form, setForm] = useState(value); const [error, setError] = useState(''); const toggle = (day) => setForm({ ...form, days: form.days.includes(day) ? form.days.filter((item) => item !== day) : [...form.days, day] })
  return <Modal close={close} title="Masa lapang anda" eyebrow="TETAPAN PEMBELAJARAN" className="availability-modal"><form onSubmit={(e) => { e.preventDefault(); if (!form.days.length) { setError('Pilih sekurang-kurangnya satu hari belajar.'); return } if (!form.start || !form.end || form.end <= form.start) { setError('Waktu tamat mesti selepas waktu mula.'); return } const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3)); if (minutes(form.end) - minutes(form.start) < 25) { setError('Sediakan sekurang-kurangnya 25 minit masa lapang.'); return } save(form) }}>{error && <p className="auth-message error" role="alert">{error}</p>}<p className="description">Pilih hari dan waktu belajar.</p><div className="day-picker">{dayNames.map((name, index) => <button type="button" className={form.days.includes(index) ? 'active' : ''} onClick={() => toggle(index)} key={name}>{name}</button>)}</div><div className="form-grid"><label>Mula<input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></label><label>Tamat<input type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></label></div><label>Tempoh sesi<select value={form.length} onChange={(e) => setForm({ ...form, length: Number(e.target.value) })}><option value="25">25 minit</option><option value="45">45 minit</option><option value="60">60 minit</option><option value="90">90 minit</option></select></label><Actions close={close} /></form></Modal>
}
function SessionModal({ tasks, close, save }) {
  const [form, setForm] = useState({ taskId: '', duration: 45, completed: false, note: '' })
  return <Modal close={close} title="Refleksi pembelajaran" className="session-modal"><form onSubmit={(e) => { e.preventDefault(); save(form) }}><label>Tugasan<select value={form.taskId} onChange={(e) => setForm({ ...form, taskId: e.target.value, completed: tasks.find((task) => task.id === e.target.value)?.status === 'completed' })}><option value="">Pembelajaran umum</option>{tasks.map((task) => <option value={task.id} key={task.id}>{task.title}</option>)}</select></label><div className="form-grid"><label>Tempoh (minit)<input required type="number" min="1" max="1440" step="1" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></label><label>{form.taskId ? 'Status tugasan' : 'Status pembelajaran'}<select value={String(form.completed)} onChange={(e) => setForm({ ...form, completed: e.target.value === 'true' })}><option value="true">Selesai</option><option value="false">Belum selesai</option></select></label></div>
    {form.taskId && <p className="reflection-status-help">Pilih “Selesai” untuk menutup tugasan ini.</p>}
    <label>Refleksi<textarea rows="3" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Apa yang berjaya? Apa yang menghalang?" /></label><Actions close={close} label="Simpan refleksi" /></form></Modal>
}
function SuggestionModal({ value, task, close, save }) {
  const [form, setForm] = useState({ date: value.date, time: value.time, duration: value.duration })
  return <Modal close={close} title="Sunting sesi cadangan"><form onSubmit={(e) => { e.preventDefault(); save(form) }}><p className="description">{task?.title}</p><div className="form-grid"><label>Tarikh<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label><label>Masa<input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></label></div><label>Tempoh (minit)<input type="number" min="15" step="15" value={form.duration} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })} /></label><Actions close={close} /></form></Modal>
}
function ProfileModal({ profile, email, configured, connected, close, save, connect, disconnect, logout }) {
  const [name, setName] = useState(profile.name)
  return <Modal close={close} title="Tetapan akaun" className="profile-modal"><form onSubmit={(e) => { e.preventDefault(); save({ name }) }}><label>Nama paparan<input required value={name} onChange={(e) => setName(e.target.value)} /></label><label>Alamat e-mel<input value={email || ''} disabled /></label><div className="integration"><b>G</b><span><strong>Google Calendar</strong><small>{!configured ? 'Belum tersedia' : connected ? 'Disambungkan untuk sesi ini' : 'Belum disambungkan'}</small></span><button type="button" className="link" onClick={connected ? disconnect : connect}>{connected ? 'Putuskan' : 'Sambung'}</button></div><button type="button" className="logout-button" onClick={logout}>Log keluar</button><Actions close={close} label="Simpan profil" /></form></Modal>
}

export default App
