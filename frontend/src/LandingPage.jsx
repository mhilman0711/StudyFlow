import { useState } from 'react'
import StudyflowLogo from './components/StudyflowLogo'
import './homepage.css'

const features = [
  { id: 'plan', number: '01', category: 'PERANCANGAN', title: 'Susun tugasan', description: 'Isih tugasan mengikut tarikh akhir atau keutamaan.', tags: 'jadual deadline ai perancang masa lapang pelan', label: 'Mula merancang' },
  { id: 'focus', number: '02', category: 'FOKUS & REFLEKSI', title: 'Rekod sesi belajar', description: 'Tetapkan pemasa dan catat refleksi selepas belajar.', tags: 'timer sesi masa refleksi fokus kemajuan', label: 'Mulakan sesi' },
  { id: 'calendar', number: '03', category: 'GOOGLE CALENDAR', title: 'Import jadual kelas', description: 'Muat naik PDF dan semak waktu kelas sebelum menyimpan.', tags: 'integrasi google calendar kalendar sync ocr kuliah peringatan tarikh akhir', label: 'Susun jadual' },
]

function FeaturePreview({ type }) {
  if (type === 'focus') return <div className="hp-preview hp-preview-focus" aria-hidden="true"><div className="hp-timer"><span>25:00<small>SESI FOKUS</small></span></div></div>
  if (type === 'calendar') return <div className="hp-preview hp-preview-calendar" aria-hidden="true"><div className="hp-mini-window"><div className="hp-window-title"><b>Jadual belajar</b><span>•••</span></div><div className="hp-calendar-days">{['ISN', 'SEL', 'RAB', 'KHA', 'JUM'].map((day) => <span key={day}>{day}</span>)}</div><div className="hp-calendar-slots"><span>18:00</span><b>Projek FYP</b><span>19:00</span><i>Ulang kaji</i><span>20:00</span><b>Sesi fokus</b></div></div></div>
  return <div className="hp-preview hp-preview-plan" aria-hidden="true"><div className="hp-mini-window"><div className="hp-window-title"><b>Keutamaan anda</b><span>✧</span></div><div className="hp-mini-task"><i></i><span>Cadangan projek akhir<small>FYP301 · Keutamaan tinggi</small></span><b>01</b></div><div className="hp-mini-task"><i></i><span>Ulang kaji pangkalan data<small>CSC204 · Sesi seterusnya</small></span><b>02</b></div><div className="hp-mini-task"><i></i><span>Latihan mingguan<small>STA201 · Dalam rancangan</small></span><b>03</b></div></div></div>
}

export default function LandingPage({ openApp }) {
  const [query, setQuery] = useState('')
  const visibleFeatures = features.filter((feature) => `${feature.title} ${feature.description} ${feature.tags}`.toLocaleLowerCase('ms-MY').includes(query.trim().toLocaleLowerCase('ms-MY')))
  return <div className="study-home">
    <header className="hp-nav hp-container">
      <a className="hp-brand" href="#" aria-label="Studyflow, halaman utama"><StudyflowLogo /></a>
      <nav aria-label="Navigasi utama"><a href="#features">Fungsi</a><a href="#workflow">Panduan</a><a href="#integration">Google Calendar</a></nav>
      <div className="hp-nav-actions"><button className="hp-button" onClick={openApp}>Mula sekarang <span>↗</span></button></div>
    </header>

    <main className="hp-main">
      <section className="hp-hero hp-container">
        <div className="hp-hero-copy"><h1>Cipta cara pengurusan waktu belajar dengan lebih <span>bermakna.<svg viewBox="0 0 350 17" aria-hidden="true"><path d="M4 13Q170-5 346 9" stroke="currentColor" strokeWidth="6" strokeLinecap="round" fill="none" /></svg></span></h1><p>Susun jadual kelas, tetapkan peringatan tugasan dan rekod masa belajar di satu tempat.</p><div className="hp-hero-actions"><button className="hp-button" onClick={openApp}>Rancang minggu anda <span>↗</span></button><a className="hp-watch" href="#workflow">Lihat panduan</a></div></div>
        <div className="hp-hero-art"><div className="hp-arch-outline"></div><div className="hp-portrait-arch"><img src="/images/student-hero.png" alt="Pelajar universiti dengan buku dan beg galas, bersedia untuk belajar" fetchPriority="high" /></div><span className="hp-spark spark-one" aria-hidden="true">✧</span><span className="hp-spark spark-two" aria-hidden="true">✦</span><div className="hp-float hp-float-plan"><span className="hp-float-icon">▤</span><span><strong>Senarai tugasan</strong></span><i>✓</i></div><div className="hp-float hp-float-focus"><span className="hp-float-icon">◷</span><span><strong>Fokus masa</strong></span></div><div className="hp-float hp-float-calendar"><span className="hp-google-letter">G</span><span><strong>Google Calendar</strong></span></div></div>
      </section>

      <div className="hp-ribbon" aria-label="Aliran pembelajaran"><div className="hp-container"><span>✧ <b>Rancang</b></span><i>✦</i><span>◷ <b>Fokus</b></span><i>✦</i><span>▤ <b>Rekod</b></span><i>✦</i><span>↗ <b>Refleksi</b></span></div></div>

      <section className="hp-explore hp-container" aria-labelledby="explore-heading"><div className="hp-section-title"><h2 id="explore-heading">Cari fungsi Studyflow</h2></div><form className="hp-search" role="search" onSubmit={(event) => { event.preventDefault(); document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }) }}><label htmlFor="feature-search" className="hp-sr-only">Cari fungsi Studyflow</label><span aria-hidden="true">⌕</span><input id="feature-search" type="search" placeholder="Tugasan, fokus atau kalendar" value={query} onChange={(event) => setQuery(event.target.value)} /><button className="hp-button" type="submit">Cari <span>→</span></button></form></section>

      <section className="hp-benefits hp-container" id="workflow">
        <div className="hp-mosaic" aria-hidden="true"><div className="hp-mosaic-photo"><img src="/images/student-hero.png" alt="" loading="lazy" /></div><div className="hp-mosaic-focus"><span>Fokus</span><strong>25<small>minit</small></strong><i>✳</i></div><div className="hp-mosaic-quote"><span>“</span><strong>Satu langkah<br />pada satu masa.</strong></div><div className="hp-mosaic-plan"><span>Pelan hari ini</span><p><i>✓</i> Tetapkan keutamaan</p><p><i>✓</i> Cari masa lapang</p><p><i>↗</i> Mula belajar</p></div></div>
        <div className="hp-benefits-copy"><h2>Cara menggunakan <span>Studyflow</span></h2><div className="hp-benefit-list">{[
          ['✧', 'Tambah tugasan', 'Masukkan tarikh akhir, keutamaan dan anggaran masa.'],
          ['◷', 'Tetapkan masa belajar', 'Pilih hari dan waktu lapang mengikut jadual kelas.'],
          ['▤', 'Mulakan sesi fokus', 'Pilih tugasan dan tetapkan tempoh sesi.'],
          ['↗', 'Semak kemajuan', 'Catat refleksi dan lihat jumlah masa belajar minggu ini.'],
        ].map(([icon, title, description]) => <div className="hp-benefit" key={title}><span>{icon}</span><div><h3>{title}</h3><p>{description}</p></div></div>)}</div></div>
      </section>

      <section className="hp-features" id="features"><div className="hp-container"><div className="hp-section-title"><h2>{query.trim() ? 'Hasil carian' : 'Fungsi utama'}</h2></div><p className="hp-sr-only" role="status">{visibleFeatures.length} fungsi ditemui.</p><div className="hp-feature-cards">{visibleFeatures.map((feature) => <article className="hp-feature-card" key={feature.id}><FeaturePreview type={feature.id} /><div className="hp-card-body"><div className="hp-card-meta"><span>{feature.category}</span><b>{feature.number}</b></div><h3>{feature.title}</h3><p>{feature.description}</p><button onClick={openApp}>{feature.label}<span>↗</span></button></div></article>)}</div>{!visibleFeatures.length && <div className="hp-no-results"><h3>Tiada fungsi sepadan dengan “{query}”.</h3><p>Cuba cari tugasan, fokus atau kalendar.</p><button onClick={() => setQuery('')}>Lihat semua fungsi →</button></div>}</div></section>

      <section className="hp-integration hp-container" id="integration"><div className="hp-integration-copy">
        <h2>Jadual anda di <span>Google Calendar</span></h2>
        <p>Sambungkan akaun Google Calendar untuk mengemas kini jadual pembelajaran secara automatik.</p>
        <ul><li>Tarikh akhir tugasan</li><li>Peringatan tugasan</li><li>Kelas mingguan</li><li>Perubahan jadual</li></ul>
      </div><div className="hp-integration-art" aria-label="Studyflow dihubungkan dengan Google Calendar"><div className="hp-integration-dots"></div><div className="hp-sync-card"><div className="hp-sync-brand"><StudyflowLogo /><i>✧</i></div><div className="hp-sync-path"><span></span><b aria-hidden="true">↓</b><span></span></div><div className="hp-sync-calendar"><span className="hp-google-letter">G</span><div><strong>Google Calendar</strong></div><span>✓</span></div></div></div></section>

      <section className="hp-final"><div className="hp-container"><h2>Sedia merancang minggu ini?</h2><button className="hp-button" onClick={openApp}>Mula sekarang <span>↗</span></button><span className="hp-final-star" aria-hidden="true">✳</span></div></section>
    </main>
  </div>
}
