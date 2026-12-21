# Studyflow — AI Study Tracking Web System

Aplikasi React untuk membantu pelajar mengurus tugasan, menjana pelan belajar berasaskan aturan, merekod sesi dan menyegerakkan sesi yang diterima dengan Google Calendar.

Halaman utama profesional menerangkan aliran Studyflow sebelum pengguna masuk ke dashboard aplikasi.

## Peringatan dan status tugasan

Dalam **Tugasan baharu** atau **Kemaskini tugasan**, pilih kekerapan di bawah **Peringatan tugasan**. Tetapkan tarikh mula dan masa Malaysia. Pilihan yang tersedia ialah setiap hari, hari tertentu dalam seminggu atau tarikh pilihan. Tugasan baharu bermula sebagai aktif dengan peringatan dimatikan.

Studyflow memaparkan amaran semasa aplikasi dibuka. Selepas Google Calendar disambungkan dan penyegerakan berjaya, Google Calendar boleh memberi notifikasi pada peranti yang membenarkannya walaupun Studyflow ditutup. Acara tarikh akhir kekal sepanjang hari. Peringatan menggunakan acara berasingan selama satu minit yang tidak menyekat slot masa.

Tekan tanda ✓ hijau pada tab **Semua** atau **Aktif** untuk menyiapkan tugasan. Untuk membatalkan tanda itu, buka **Selesai**, pilih **Kemaskini**, tukar status kepada **Belum selesai** dan simpan. Peringatan disambung semula jika masih ada waktu yang layak. Untuk menghentikan peringatan sahaja, pilih **Tiada peringatan**. Perubahan pada Google Calendar berkuat kuasa selepas penyegerakan berjaya.

## Struktur projek

```text
FYP_HILMAN/
└── frontend/
    ├── .env
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── hooks/useStudyflowData.js
        ├── lib/googleCalendar.js
        ├── lib/supabase.js
        ├── lib/planner.js
        └── styles.css
```

## Jalankan frontend

Pastikan **Node.js LTS** telah dipasang terlebih dahulu. Tutup dan buka semula PowerShell selepas pemasangan, kemudian semak:

```powershell
node --version
npm --version
```

Jalankan projek menggunakan npm:

```powershell
cd frontend
npm install
npm.cmd run dev



Buka `http://localhost:5173`.

Jika PowerShell memaparkan `npm is not recognized`, Node.js belum dipasang dalam `PATH`. Pasang Node.js LTS daripada `https://nodejs.org/en/download`, pastikan pilihan **Add to PATH** diaktifkan, kemudian buka tetingkap PowerShell baharu.

## Konfigurasi Google Calendar

1. Buka Google Cloud Console dan cipta atau pilih satu projek.
2. Aktifkan **Google Calendar API**.
3. Konfigurasikan **OAuth consent screen**. Semasa aplikasi masih dalam mod Testing, tambah akaun Google anda sebagai test user.
4. Cipta **OAuth Client ID** dengan jenis **Web application**.
5. Tambah kedua-dua URL ini pada **Authorized JavaScript origins** kerana aplikasi boleh dibuka melalui mana-mana satu:
   - `http://localhost:5173`
   - `http://127.0.0.1:5173`
6. Salin Client ID ke fail `frontend/.env`:

```env
VITE_GOOGLE_CLIENT_ID=123456789-example.apps.googleusercontent.com
VITE_GOOGLE_CALENDAR_ID=primary
```

7. Hentikan dan jalankan semula `npm run dev` selepas mengubah `.env`.

Apabila pelajar menerima cadangan dalam Perancangan Jadual, aplikasi meminta kebenaran `calendar.events` dan mencipta acara terus dalam kalendar pengguna. Token OAuth hanya disimpan dalam memori tab pelayar dan akan diminta semula selepas halaman dimuat semula.

### Aliran data sebenar

1. Tugasan, masa lapang, sesi dan cadangan dibaca daripada rekod pengguna dalam jadual Supabase `studyflow_data`.
2. Menyimpan tugasan baharu, menyunting tugasan atau menukar statusnya secara automatik memasukkan deadline ke giliran penyegerakan Google Calendar. Acara sepanjang hari menggunakan tajuk `Deadline: Nama tugasan`. Butang sync manual pada halaman Tugasan telah dibuang.
3. ID dan pautan acara deadline disimpan semula pada objek tugasan dalam payload Supabase. Suntingan mengemas kini acara yang sama. Tugasan baharu menggunakan ID acara stabil supaya percubaan semula tidak mencipta pendua dalam aliran biasa.
4. Perancang menjana cadangan sesi belajar daripada tugasan aktif yang tersimpan dalam database.
5. Butang **Terima & sync** mencipta acara sesi Google Calendar daripada tajuk kursus, tarikh, masa dan tempoh sesi tersebut.
6. `googleEventId`, pautan acara dan masa sync sesi disimpan semula dalam payload Supabase.
7. Butang **Sync semua ke Calendar** dalam Perancangan Jadual mengemas kini sesi yang sudah mempunyai `googleEventId` dan mencipta acara bagi sesi diterima yang belum disegerakkan.

Data contoh lama dibuang secara automatik semasa migrasi payload versi 2. Pengguna baharu bermula dengan database kosong dan perlu menambah tugasan sebenar sendiri.

### Sync tugasan automatik

- Kali pertama pengguna menyimpan tugasan tanpa sambungan Google yang aktif, aplikasi meminta kebenaran Google Calendar. Tugasan tetap disimpan jika permintaan dibatalkan.
- Selepas sambungan berjaya, tugasan menanti disegerakkan satu demi satu, termasuk tugasan lama yang belum mempunyai acara. Perubahan semasa permintaan sedang berjalan akan dihantar semula menggunakan data terkini.
- Kad tugasan memaparkan status menanti, sedang sync, berjaya atau gagal. Kegagalan Calendar tidak memadam tugasan.
- Tugasan gagal dicuba semula selepas Google Calendar disambungkan semula atau apabila sambungan internet kembali. Ralat tidak menyebabkan permintaan berulang tanpa henti.
- Memadam tugasan turut memadam acara deadline dan sesi Google Calendar yang berkaitan. Rekod tugasan ditandakan untuk pemadaman dan dikekalkan sehingga operasi Calendar berjaya; jika gagal, pengguna boleh memilih **Cuba padam**. Giliran yang sama menghalang sync sedang berjalan daripada mencipta semula acara selepas pemadaman. Sejarah sesi belajar yang direkod kekal.
- Pembetulan ini terpakai pada pemadaman seterusnya. Acara bagi tugasan yang sudah dipadam menggunakan versi lama mungkin perlu dibuang sekali dalam Google Calendar kerana rekod asal sudah tiada dalam Studyflow.
- Token Google hanya berada dalam memori tab. Selepas muat semula atau tamat token, pengguna mungkin perlu menekan **Sambung Calendar** atau menyimpan tugasan untuk membenarkan sambungan semula. Sync berjalan semasa aplikasi dibuka; penyegerakan tanpa pelayar atau pembaharuan token sepenuhnya di latar memerlukan backend dengan OAuth authorization code flow.
- Cadangan sesi pada Perancangan Jadual masih menggunakan **Terima & sync**; automasi ini khusus untuk deadline tugasan.

Ujian automasi Calendar menggunakan respons API tiruan dan tidak menulis acara sebenar:

```powershell
cd frontend
node --test tests/taskCalendar.test.mjs
```

## Konfigurasi Supabase

1. Cipta projek baharu di Supabase.
2. Buka **SQL Editor**, salin kandungan `frontend/supabase/schema.sql`, kemudian jalankan skrip tersebut. Skrip mencipta jadual `studyflow_data` dan polisi Row Level Security.
3. Buka **Authentication → Sign In / Providers → Email** dan pastikan provider Email diaktifkan.
4. Untuk pembangunan tempatan, pilih sama ada mahu menggunakan **Confirm email**. Jika diaktifkan, pengguna mesti membuka pautan pengesahan sebelum log masuk. Tetapkan **Site URL** kepada `http://127.0.0.1:5173` dalam **Authentication → URL Configuration**.
5. Buka **Project Settings → API** dan salin Project URL serta anon/publishable key.
6. Masukkan nilai tersebut dalam `frontend/.env`:

```env
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=SUPABASE_ANON_OR_PUBLISHABLE_KEY
```

7. Jalankan semula `npm run dev`.

Pengguna mendaftar dan log masuk menggunakan e-mel serta kata laluan. Semua data aplikasi disimpan dalam satu rekod JSON bagi setiap akaun dan dilindungi oleh polisi `auth.uid() = user_id`. Data `localStorage` turut menggunakan ID pengguna sebagai sebahagian daripada kunci supaya data akaun berbeza tidak bercampur.

## Tingkah laku data

- Jika Supabase dikonfigurasi, data disegerakkan secara automatik selepas perubahan.
- Sesi pengguna dikekalkan oleh Supabase Auth. Salinan tempatan menggunakan `localStorage` khusus bagi ID pengguna tersebut.
- Status penyegerakan dipaparkan pada bar atas dashboard.

### Seed data untuk demo

Skrip `frontend/supabase/seed.sql` menyediakan **8 tugasan** (6 aktif, 2 selesai), **8 rekod sesi belajar** (6 selesai, 2 tidak selesai), dan **5 cadangan perancang** (2 diterima, 3 menanti). Tarikh dijana berdasarkan hari skrip dijalankan dalam zon masa Malaysia.

1. Jalankan `frontend/supabase/schema.sql` dan daftar akaun melalui aplikasi Studyflow terlebih dahulu.
2. Tutup semua tab aplikasi supaya autosave tidak menulis semula data lama semasa seed dijalankan.
3. Buka `frontend/supabase/seed.sql`, gantikan `GANTI_EMAIL_ANDA` pada `target_email` dengan e-mel akaun tersebut.
4. Salin keseluruhan skrip ke **Supabase → SQL Editor** dan jalankan.
5. Buka semula aplikasi dan log masuk menggunakan akaun yang sama.

Seed menambah rekod tanpa memadam data, mengubah profil atau tetapan masa lapang sedia ada. Menjalankan semula skrip akan melangkau ID seed yang sudah ada, termasuk rekod seed yang telah disunting; tarikhnya juga kekal. Deadline tugasan demo turut disync secara automatik selepas Google Calendar disambungkan; gunakan kalendar ujian untuk demonstrasi. Cadangan sesi demo masih memerlukan tindakan Terima & sync atau Sync semua ke Calendar.

Untuk akaun baharu yang belum mempunyai rekod `studyflow_data`, seed menyediakan masa lapang setiap hari, 18:00–21:00 dengan sesi 45 minit. Akaun lain kekal kosong sehingga data ditambah sendiri atau seed dijalankan khusus untuk akaun tersebut.


## Perancang dan jadual kosong

- Cadangan dijana automatik apabila Perancangan Jadual dibuka dengan data cadangan kosong dan terdapat tugasan yang layak.
- Tugasan selesai tidak menghasilkan cadangan. Tugasan aktif yang deadline sudah lepas diterangkan dalam senarai perhatian; pilih **Jana jadual susulan** untuk menjadualkan pembelajaran seterusnya tanpa mengubah deadline asal, atau sunting deadline tugasan.
- Tetapan masa lapang mewajibkan sekurang-kurangnya satu hari dan ruang sekurang-kurangnya 25 minit. Penjana menggunakan waktu tamat dan mengelakkan slot lampau serta pertindihan dalaman.
- Sesi diterima dikekalkan apabila tetapan atau tugasan dikemas kini. Rekod yang sudah hilang sebelum pembaikan ini tidak dipulihkan secara automatik.
- Uji penjana dan Calendar menggunakan `node --test tests/planner.test.mjs tests/taskCalendar.test.mjs` dari folder frontend.

## Import PDF dan OCR — Perancangan Jadual

1. Buka **Perancangan Jadual → Muat naik PDF**.
2. Pilih PDF jadual kuliah, senarai tugasan atau dokumen gabungan, maksimum 20 MB dan 10 halaman.
3. Teks digital dibaca dengan PDF.js. Halaman imbasan atau halaman tanpa baris yang dapat dikesan diproses dengan Tesseract.js OCR Bahasa Melayu dan Inggeris. Pilih **Guna OCR pada semua halaman** jika PDF mempunyai lapisan teks yang tidak lengkap.
4. Semak nama kelas/tugasan, kursus, hari, waktu, deadline, keutamaan dan anggaran jam. Nyahpilih rekod yang tidak diperlukan. Tambah baris manual jika pengesanan tidak lengkap.
5. Tandakan pengesahan semakan dan pilih **Simpan & susun jadual**. Kelas mingguan disimpan sebagai waktu sibuk; tugasan diimport ke senarai Tugasan dan menyertai sync deadline automatik Google Calendar.
6. Sesi belajar dijana di luar waktu kelas, masa yang sudah ditempah dan batas masa lapang pengguna. Sesi diterima dikekalkan; pertindihan selepas import dipaparkan sebagai amaran dan boleh disunting sebelum sync semula.

Format pengesanan baris yang disokong, contohnya:

```text
Isnin CSC210 Struktur Data 09:00 - 11:00
Tuesday WEB202 Web Design 2:00 PM - 4:00 PM
FYP301 Hantar proposal 20/12/2026
CSC204 Siapkan ERD 22 Disember 2026
```

Hari ringkas BM/Inggeris, waktu 24 jam/AM-PM dan tarikh ISO atau hari/bulan/tahun disokong. Tarikh tanpa tahun tidak diteka. Jadual grid yang kompleks, tulisan tangan dan imbasan kabur mungkin memerlukan pembetulan manual melalui skrin semakan dan teks OCR. Pengesanan ialah heuristik; tiada jaminan semua format PDF dapat ditafsir secara automatik.

Fail asal dan teks OCR tidak dimuat naik ke pelayan. Hanya medan yang disahkan serta nama fail sumber disimpan dalam payload pengguna. Model bahasa, worker dan WASM disediakan secara tempatan oleh `scripts/prepare-ocr.mjs` ketika `npm.cmd run dev`, `npm.cmd run build` dan `npm.cmd test`. Fail terjana berada di `public/ocr` dan tidak perlu dikomit. Tiada API key OCR atau CDN diperlukan semasa pemprosesan PDF.

Kelas diimport berulang setiap minggu selama maksimum 6 bulan dari minggu import. Tarikh mula dan tamat disimpan supaya kemas kini tidak melanjutkan tempoh; cuti belum disokong. Kelas digunakan sebagai kekangan penjadualan Studyflow dan kini disync secara automatik sebagai siri acara mingguan Google Calendar bermula minggu semasa, menggunakan zon masa Asia/Kuala_Lumpur. Cadangan sesi masih menggunakan tindakan Terima & sync. Jika tetapan masa lapang hanya pada waktu malam sedangkan kelas pada waktu pagi, sesi akan kekal mengikut pilihan masa malam pengguna.

`npm.cmd test` merangkumi ujian PDF digital, rendering PDF imbasan dan OCR sebenar dengan data bahasa tempatan, selain ujian penjana, import, validasi serta API Calendar tiruan. Ujian OCR menggunakan PDF sintetik; dokumen sebenar pengguna perlu disemak sebelum disimpan.

## Cache localStorage dan sesi pengguna

- Sesi Supabase menggunakan adapter localStorage melalui `auth.storage`, `persistSession: true` dan `autoRefreshToken: true`. Kunci auth lalai Supabase dikekalkan supaya sesi sedia ada tidak perlu dipindahkan. Tiada salinan token kedua atau kata laluan disimpan oleh aplikasi.
- Selepas refresh pada URL aplikasi, sesi dipulihkan oleh Supabase dan halaman terakhir dipulihkan daripada `studyflow-view:<userId>`.
- Tugasan, sesi belajar, tetapan, cadangan dan kelas diimport kekal menggunakan cache `studyflow-react-v2:<userId>`; akaun berlainan menggunakan kunci berasingan.
- Log keluar menggunakan Supabase Auth untuk membuang sesi autentikasi. Cache data dan halaman terakhir kekal berasingan mengikut akaun dan hanya digunakan selepas akaun yang sepadan log masuk.
- JSON rosak dipulihkan menggunakan nilai lalai. Jika localStorage disekat atau penuh, adapter menggunakan memori untuk tab semasa supaya aplikasi tidak crash; ketahanan selepas refresh tidak dijamin apabila storage pelayar tidak tersedia.
- Cache tempatan mempercepat paparan; ia bukan pengesahan autorisasi atau jaminan penyegerakan offline. Cloud dan polisi RLS masih menentukan akses data. Token Google Calendar kekal di memori dan tidak dimasukkan ke cache sesi Supabase.

Ujian khusus: `node --test tests/localSession.test.mjs` dalam folder frontend.

## Sync automatik jadual kelas ke Google Calendar

- Import kelas turut meminta sambungan Google apabila diperlukan. Kelas yang sudah diimport sebelum kemas kini ini akan diproses selepas **Sambung Calendar** berjaya; tidak perlu muat naik PDF semula.
- Setiap kelas mempunyai siri mingguan, ID stabil dan status menanti/sedang sync/berjaya/gagal. Pautan acara ditunjukkan selepas kejayaan API.
- Pilih **Sunting** untuk membetulkan hari atau masa OCR. Menyimpan perubahan mengemas kini siri acara yang sama. Jam 01:00 ialah jam 1 pagi; aplikasi tidak menukar masa OCR kepada waktu petang secara andaian.
- **Padam** memadam siri kelas di Calendar dahulu, kemudian rekod tempatan. Jika gagal, rekod kekal dan pengguna boleh memilih Cuba padam.
- Kelas berulang mingguan selama maksimum 6 bulan. Siri lama tanpa had dipilih semula untuk kemas kini pada ID acara yang sama selepas Google Calendar disambungkan. Pastikan waktu di skrin semakan betul sebelum menyimpan import.
- Operasi Calendar memerlukan kebenaran Google dan aplikasi dibuka. Selepas refresh, sambungkan semula Google Calendar jika diminta.
