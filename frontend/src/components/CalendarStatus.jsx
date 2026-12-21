export default function CalendarStatus({ status, link, deleting, classError }) {
  if (status === 'failed') {
    const help = deleting ? 'Pemadaman gagal. Pilih “Cuba padam”.'
      : classError === 'Tempoh jadual kelas telah tamat.' ? classError
      : classError?.startsWith('Semak nama') ? 'Semak nama, hari dan masa kelas.'
      : 'Gagal disegerakkan. Semak sambungan Google Calendar.'
    return <small className="task-sync-error" role="alert">{help}</small>
  }
  if (deleting) return <small className="task-sync-pending" role="status">Menunggu pemadaman di Google Calendar…</small>
  if (status === 'synced') {
    return link
      ? <a className="task-sync-ok" href={link} target="_blank" rel="noreferrer" aria-label="Lihat acara di Google Calendar">✓ Google Calendar ↗</a>
      : <small>✓ Google Calendar</small>
  }
  return <small className="task-sync-pending" role="status">{status === 'syncing' ? 'Menyegerakkan…' : 'Menunggu penyegerakan'}</small>
}
