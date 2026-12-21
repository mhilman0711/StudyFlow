# Product Requirements Document (PRD)

## 1. Maklumat dokumen

| Perkara | Butiran |
| --- | --- |
| Nama produk | Studyflow |
| Tajuk projek | AI Study Tracking Web System with Google Calendar Integration |
| Jenis projek | Projek Tahun Akhir (FYP) — aplikasi web pengurusan pembelajaran kendiri |
| Versi dokumen | 1.1 |
| Tarikh penyediaan | 14 Disember 2026 |
| Bahasa antara muka | Bahasa Melayu |
| Status | Draf keperluan berdasarkan kod projek semasa |
| Pengguna utama | Pelajar universiti dan institusi pengajian tinggi |

Dokumen ini menerangkan tujuan produk, skop, keperluan dan kriteria penerimaan Studyflow. Status **Sedia ada** bermaksud fungsi ditemui dalam kod, bukan pengesahan bahawa semua senario telah lulus ujian. Status **Penambahbaikan** merujuk keperluan yang masih perlu dilaksanakan atau diperkukuh.

## 2. Ringkasan produk

Studyflow membantu pelajar mengurus tugasan akademik, menyusun waktu belajar, merekod aktiviti pembelajaran dan memantau kemajuan dalam satu aplikasi. Pelajar memasukkan tugasan serta masa lapang, kemudian sistem mencadangkan sesi belajar berdasarkan keutamaan dan tarikh akhir.

Pelajar boleh menyunting cadangan dan menyegerakkan sesi yang dipilih ke Google Calendar. Pemasa fokus dan kemasukan sesi secara manual membolehkan pelajar merekod masa sebenar, menulis refleksi dan membandingkan usaha dengan rancangan mingguan.

**Pernyataan nilai:** Cipta cara pengurusan waktu belajar dengan lebih bermakna.

### 2.1 Penjelasan istilah AI

Tajuk asal projek menggunakan istilah AI. Menu aplikasi kini dinamakan Perancangan Jadual. Pelaksanaan semasa ialah **sistem cadangan berasaskan aturan dan heuristik**, bukan model pembelajaran mesin atau model bahasa besar. Sistem menggunakan keutamaan, deadline, anggaran masa dan hari lapang sebagai input. PRD ini tidak mendakwa sistem belajar secara automatik daripada prestasi pelajar.

## 3. Pernyataan masalah dan objektif

### 3.1 Masalah yang ingin ditangani

- Pelajar mempunyai beberapa tugasan dengan deadline dan keutamaan berbeza tanpa satu senarai rujukan yang tersusun.
- Pelajar sukar menukar senarai tugasan kepada sesi belajar yang boleh dilaksanakan.
- Masa belajar sebenar dan refleksi tidak direkod secara konsisten.
- Rancangan belajar dan aplikasi kalendar digunakan secara berasingan, menyebabkan kemasukan data berulang.
- Pelajar kurang mempunyai gambaran jelas tentang perbezaan antara masa dirancang dengan masa sebenar.

Pernyataan ini ialah hipotesis masalah produk. Dapatan soal selidik atau temu bual pelajar perlu digunakan untuk menyokongnya dalam laporan akademik.

### 3.2 Objektif projek

1. Membangunkan aplikasi web untuk mengurus tugasan akademik dan tetapan waktu belajar secara berpusat.
2. Menghasilkan cadangan sesi belajar berasaskan aturan yang mengambil kira keutamaan, deadline dan masa lapang.
3. Mengintegrasikan deadline tugasan dan sesi belajar dengan Google Calendar atas tindakan pengguna.
4. Menyediakan pemasa fokus, rekod sesi dan refleksi untuk menyokong pemantauan pembelajaran kendiri.
5. Menyediakan dashboard kemajuan dan penyimpanan data berasingan bagi setiap akaun.

## 4. Pengguna dan keperluan pengguna

| Pengguna | Keperluan utama | Senario |
| --- | --- | --- |
| Pelajar dengan banyak tugasan | Mengetahui tugasan yang perlu didahulukan | Menyemak deadline terdekat dan keutamaan tinggi sebelum belajar |
| Pelajar dengan waktu lapang terhad | Menetapkan sesi mengikut rutin sendiri | Memilih hari dan waktu yang sesuai serta tempoh sesi |
| Pelajar yang mahu membina konsistensi | Merekod usaha dan mengenal pasti kemajuan | Menjalankan sesi fokus dan menulis refleksi |
| Pelajar pengguna Google Calendar | Melihat rancangan belajar dalam kalendar harian | Menerima cadangan dan menyegerakkannya ke kalendar |

Sistem semasa mempunyai satu peranan aplikasi, iaitu pengguna pelajar. Penyelia atau penilai FYP boleh menggunakan akaun demonstrasi, tetapi tiada dashboard penyelia atau pentadbir khusus.

### 4.1 Cerita pengguna

| ID | Cerita pengguna |
| --- | --- |
| US-01 | Sebagai pelajar, saya mahu mendaftar dan log masuk supaya data pembelajaran saya disimpan dalam akaun sendiri. |
| US-02 | Sebagai pelajar, saya mahu menambah, menyunting dan menandakan tugasan selesai supaya senarai saya sentiasa terkini. |
| US-03 | Sebagai pelajar, saya mahu menetapkan masa lapang supaya cadangan belajar bersesuaian dengan rutin saya. |
| US-04 | Sebagai pelajar, saya mahu menerima cadangan yang mempunyai sebab supaya saya memahami keutamaannya. |
| US-05 | Sebagai pelajar, saya mahu menyegerakkan sesi dan deadline supaya dapat merujuknya dalam Google Calendar. |
| US-06 | Sebagai pelajar, saya mahu menggunakan pemasa atau merekod sesi manual supaya usaha sebenar saya dapat dijejaki. |
| US-07 | Sebagai pelajar, saya mahu melihat ringkasan mingguan supaya dapat menilai rancangan dan kemajuan saya. |

## 5. Skop produk

### 5.1 Dalam skop versi semasa

- Homepage yang memperkenalkan produk dan menyediakan carian fungsi.
- Import jadual kuliah dan tugasan daripada PDF digital atau imbasan melalui OCR, dengan semakan pengguna.
- Pendaftaran, log masuk, log keluar dan tetapan nama paparan.
- Dashboard ringkasan tugasan, masa belajar, sesi selesai dan cadangan.
- Pengurusan tugasan, penapisan status dan pengisihan.
- Tetapan hari lapang, waktu mula, waktu tamat dan tempoh sesi.
- Penjanaan, penyuntingan, penangguhan dan penolakan cadangan belajar.
- Penyegerakan deadline dan sesi belajar ke Google Calendar.
- Pemasa fokus dengan tempoh boleh diubah (1–240 minit) serta Refleksi pembelajaran yang menghubungkan status selesai dengan tugasan.
- Sejarah sesi pembelajaran dan ringkasan rancangan berbanding realiti.
- Penyimpanan Supabase dengan salinan tempatan khusus mengikut pengguna.
- Seed data untuk demonstrasi menggunakan akaun yang telah didaftarkan.

### 5.2 Di luar skop versi semasa

- Aplikasi mudah alih natif Android atau iOS.
- Pengurusan kelas, pensyarah, pelajar lain atau tugasan berkumpulan.
- Integrasi LMS dan import automatik jadual universiti.
- Chatbot, penjanaan nota, latihan model AI atau ramalan gred.
- Pembayaran, langganan atau marketplace kursus.
- Penyegerakan dua hala yang membaca perubahan Google Calendar ke Studyflow.
- Pengesanan semua acara kalendar untuk mengelakkan pertembungan.
- E-mel, SMS atau push notification tersuai daripada Studyflow.

## 6. Keperluan fungsi

Keutamaan **P0** ialah fungsi teras demonstrasi; **P1** ialah fungsi sokongan; **P2** ialah pengembangan masa depan. Kriteria penerimaan perlu disahkan melalui ujian, walaupun fungsi telah ada dalam kod.

| ID | Keperluan | Keutamaan | Status | Kriteria penerimaan |
| --- | --- | --- | --- | --- |
| FR-01 | Homepage menerangkan fungsi dan membuka aplikasi | P1 | Sedia ada | Pengguna boleh melihat maklumat produk, mencari fungsi dan memilih tindakan untuk masuk ke aplikasi. |
| FR-02 | Pendaftaran menggunakan nama, e-mel dan kata laluan | P0 | Sedia ada | Borang mewajibkan maklumat asas; kata laluan minimum enam aksara; arahan pengesahan dipaparkan jika pengesahan e-mel diaktifkan. |
| FR-03 | Log masuk, pemulihan sesi dan log keluar | P0 | Sedia ada | Akaun sah boleh masuk; pengguna tanpa sesi dibawa ke borang log masuk; log keluar menamatkan akses kepada ruang aplikasi. |
| FR-04 | Nama paparan boleh disunting | P1 | Sedia ada | Nama baharu dipaparkan selepas disimpan; alamat e-mel dipaparkan sebagai medan tidak boleh disunting. |
| FR-05 | Pengguna boleh mencipta dan menyunting tugasan | P0 | Sedia ada | Tugasan baharu bermula sebagai aktif. Borang menyimpan nama, kursus, tarikh akhir, keutamaan, anggaran masa dalam gandaan 0.5 jam dan tetapan peringatan. |
| FR-06 | Pengguna boleh memadam dan menukar status tugasan | P0 | Sedia ada | Tanda ✓ hijau dalam Semua atau Aktif melengkapkan tugasan. Pilih Kemaskini pada tugasan selesai dan simpan status Belum selesai untuk mengaktifkannya semula. Pemadaman turut membuang acara tarikh akhir, peringatan dan sesi Calendar berkaitan. Rekod dan cadangan hanya dibuang selepas operasi Calendar berjaya. |
| FR-07 | Penapisan dan pengisihan tugasan | P1 | Sedia ada | Pilihan Semua, Aktif dan Selesai berfungsi; senarai boleh diisih mengikut deadline atau keutamaan. |
| FR-08 | Tetapan pembelajaran boleh disimpan | P0 | Sedia ada | Hari, waktu mula, waktu tamat dan tempoh 25, 45, 60 atau 90 minit boleh dipilih. Pengesahan kesesuaian waktu ialah FR-18. |
| FR-09 | Sistem menjana cadangan daripada tugasan aktif | P0 | Sedia ada | Cadangan mengandungi tugasan, tarikh, waktu, tempoh dan sebab; tugasan selesai tidak dipilih dalam penjanaan baharu. |
| FR-10 | Cadangan boleh disunting, ditangguh atau ditolak | P1 | Sedia ada | Tarikh, waktu dan tempoh boleh disunting; tindakan Tangguh atau tolak mengeluarkan cadangan daripada senarai menanti tanpa memindahkannya secara automatik. |
| FR-11 | Pengguna boleh menerima dan menyegerakkan cadangan | P0 | Sedia ada | Kejayaan Google Calendar menyimpan status diterima, ID acara dan pautan; kegagalan memaparkan ralat serta membenarkan percubaan semula. |
| FR-12 | Deadline tugasan disegerakkan secara automatik selepas simpan, sunting atau perubahan status | P0 | Sedia ada | Selepas kebenaran Google diberi, tugasan menanti diproses tanpa butang sync manual; acara sepanjang hari dicipta pada deadline dan acara sedia ada dikemas kini. Status gagal tidak memadam tugasan. |
| FR-13 | Sesi diterima boleh disegerakkan secara pukal | P1 | Sedia ada | Setiap sesi diproses; sistem melaporkan bilangan kejayaan dan kegagalan tanpa menyembunyikan kegagalan separa. |
| FR-14 | Pemasa fokus menyokong mula, rehat, sambung dan reset | P0 | Sedia ada | Butang Mula sesi, Rehat sebentar, Sambung dan reset berfungsi; tempoh 1–240 minit boleh ditetapkan dan sesi tamat merekod tempoh pilihan pengguna. Tamat pemasa sahaja tidak melengkapkan keseluruhan tugasan. Ketahanan pemasa ialah FR-20. |
| FR-15 | Refleksi pembelajaran mengemas kini status tugasan | P0 | Sedia ada | Pengguna memilih tugasan atau pembelajaran umum, tempoh 1–1440 minit, status dan refleksi. Menyimpan refleksi Selesai bagi tugasan menandakan tugasan selesai, mengemas kini dashboard dan perancangan serta memasukkan kemas kini deadline ke giliran sync Calendar. Refleksi Tidak selesai tidak membuka semula tugasan yang sudah selesai. |
| FR-16 | Dashboard dan sejarah memaparkan data pengguna | P0 | Sedia ada | Bilangan tugasan aktif, cadangan menanti, tempoh sesi, status siap dan sejarah berubah mengikut rekod pengguna. |
| FR-17 | Data disimpan dan status cloud dipaparkan | P0 | Sedia ada | Pengguna melihat status menyambung, menyimpan, tersimpan atau gagal; data boleh dimuat semula; pengasingan akaun diuji melalui UAT-03. |
| FR-18 | Validasi masa lapang dan tempoh cadangan | P0 | Sedia ada | Waktu tamat mesti selepas waktu mula; sesi mesti muat dalam julat lapang; tiada slot menghasilkan penjelasan kepada pengguna. |
| FR-19 | Konsistensi cadangan semasa tetapan atau status berubah | P0 | Sedia ada | Sesi diterima kekal apabila tetapan disimpan; cadangan tidak lagi sah bagi tugasan selesai dibatalkan atau dikemas kini dengan jelas. |
| FR-20 | Pemasa tahan perubahan paparan dan kelewatan tab | P1 | Penambahbaikan | Masa baki berdasarkan masa sebenar; menukar halaman tidak memadam kemajuan; tamat pemasa merekod tepat satu sesi. |
| FR-21 | Pemulihan kata laluan | P2 | Belum tersedia | Pengguna boleh meminta pautan pemulihan dan menetapkan kata laluan baharu melalui aliran pengesahan yang sah. |
| FR-22 | Muat naik dan baca PDF | P1 | Sedia ada | PDF digital atau imbasan maksimum 20 MB dan 10 halaman boleh diproses; fail rosak, terlalu besar atau dilindungi kata laluan menghasilkan ralat jelas. |
| FR-23 | Semakan hasil OCR dan import | P1 | Sedia ada | Kelas dan tugasan dipisahkan, boleh disunting atau dinyahpilih; pengguna mesti mengesahkan semakan sebelum simpan. Baris yang tidak dikesan boleh ditambah manual. |
| FR-24 | Jadual belajar mengambil kira kelas | P0 | Sedia ada | Sesi baharu tidak bertindih dengan kelas mingguan diimport; sesi diterima dikekalkan dan pertindihan baharu dipaparkan untuk semakan. |
| FR-25 | Pengasingan fail dan medan import | P1 | Sedia ada | Fail PDF asal serta teks OCR kekal dalam pelayar; hanya medan disahkan dan nama fail sumber disimpan. Import berulang tidak menambah pendua dengan nama, kursus dan slot/deadline yang sama. |
| FR-26 | Peringatan tugasan | P0 | Sedia ada | Pengguna menetapkan tarikh mula, masa Malaysia dan kekerapan harian, hari mingguan atau tarikh khusus. Studyflow memaparkan amaran semasa dibuka. Selepas penyegerakan, Google Calendar boleh memberi notifikasi walaupun Studyflow ditutup. Peringatan berakhir selepas tarikh akhir atau apabila tugasan selesai, dipadam atau peringatan dimatikan. |

## 7. Aturan perancangan dan ukuran kemajuan

### 7.1 Aturan penjanaan semasa

Pelaksanaan boleh dirujuk dalam `frontend/src/lib/planner.js`.

1. Pilih tugasan aktif yang tidak sedang dipadam; susun mengikut keutamaan dan deadline.
2. Sahkan sekurang-kurangnya satu hari dipilih, waktu tamat selepas mula dan ruang minimum 25 minit.
3. Cari slot dalam 14 hari dari hari semasa, sebelum atau pada deadline. Slot hari ini yang telah berlalu tidak dipilih.
4. Gunakan waktu mula dan tamat. Tempoh sesi dihadkan oleh pilihan pengguna, anggaran usaha dan panjang ruang lapang; satu sesi minimum 25 minit.
5. Benarkan beberapa sesi pada hari yang sama tanpa pertindihan dengan kelas mingguan diimport, sesi diterima atau cadangan baharu dalam aplikasi. Jadual acara luar Google Calendar belum dibaca.
6. Jana maksimum enam cadangan. Tugasan lewat yang tidak layak tidak menggunakan kuota enam cadangan.
7. Kekalkan sesi diterima semasa tetapan, tugasan atau jadual dikemas kini; tugasan dengan sesi diterima yang masih akan datang tidak dicadangkan semula.
8. Jika deadline telah lepas, paparkan sebab serta tindakan sunting tugasan atau **Jana jadual susulan**. Pilihan susulan disimpan dalam `planner.allowOverdue` dan membenarkan sesi selepas deadline asal, dengan label susulan yang jelas; deadline tugasan tidak berubah.
9. Jika data cadangan kosong, buka Perancangan Jadual untuk menjana cadangan yang layak secara automatik selepas data cloud siap dimuatkan. Jika tiada slot, paparkan sebab bagi setiap tugasan dan tindakan pembetulan.

Sistem masih menghasilkan paling banyak satu cadangan bagi setiap tugasan dalam satu penjanaan, bukan membahagikan keseluruhan anggaran jam kepada semua sesi. Menangguh tidak memindahkan sesi ke tarikh baharu secara automatik.

### 7.2 Metrik dashboard

| Metrik | Definisi produk |
| --- | --- |
| Tugasan aktif | Bilangan tugasan berstatus `active` |
| Cadangan pintar | Bilangan cadangan berstatus `suggested` |
| Masa belajar minggu ini | Jumlah minit semua sesi yang direkod dalam minggu semasa |
| Tugasan selesai | Bilangan tugasan berstatus `completed` daripada semua tugasan, tanpa mengira tarikh deadline |
| Kadar siap tugasan | Bilangan tugasan selesai dibahagi jumlah tugasan, didarab 100 dan dibundarkan; 0% jika tiada tugasan |
| Masa dirancang | Jumlah tempoh cadangan diterima yang dijadualkan dalam minggu semasa |
| Rancangan berbanding realiti | Masa sebenar dibahagi masa dirancang, dengan paparan maksimum 100%; jika tiada rancangan, paparkan 0% |

Minggu bermula pada Isnin. Kod semasa menapis tarikh dari permulaan minggu tanpa had akhir minggu. Penambahbaikan diperlukan untuk mengehadkan pengiraan hingga permulaan minggu berikutnya supaya sesi diterima pada minggu akan datang tidak termasuk dalam rancangan minggu semasa.

Masa sebenar semasa turut mengira tempoh sesi tidak selesai. Metrik ini menunjukkan masa direkod, bukannya markah akademik atau bukti peningkatan pencapaian.

## 8. Aliran pengguna utama

### 8.1 Akaun baharu hingga cadangan pertama

1. Buka homepage dan pilih Mula sekarang.
2. Daftar akaun; sahkan e-mel jika diwajibkan oleh konfigurasi Supabase.
3. Log masuk dan buka dashboard yang pada asalnya kosong.
4. Tambah tugasan dengan kursus, deadline, keutamaan dan anggaran masa.
5. Buka Perancangan Jadual dan Tetapan masa lapang.
6. Simpan Tetapan Pembelajaran dan semak cadangan yang dihasilkan.

### 8.2 Cadangan hingga Google Calendar

1. Semak atau sunting tarikh, waktu dan tempoh cadangan.
2. Pilih Terima & sync.
3. Berikan kebenaran Google Calendar melalui aliran Google jika diperlukan.
4. Selepas berjaya, lihat cadangan dalam Sesi diterima dan buka pautan acara jika perlu.
5. Jika gagal, semak mesej, sambung semula jika token tamat dan cuba lagi.

Dalam kod semasa, status `accepted` hanya ditetapkan selepas API berjaya. Kegagalan penyegerakan tidak dianggap sebagai penerimaan yang berjaya.

### 8.3 Sesi fokus dan refleksi

1. Buka Sesi belajar dan pilih tugasan atau pembelajaran umum.
2. Mulakan sesi 25 minit; gunakan Rehat sebentar dan Sambung apabila diperlukan.
3. Sesi tamat direkod secara automatik sebagai sesi selesai.
4. Gunakan Refleksi pembelajaran untuk memasukkan tempoh, status tugasan dan refleksi. Status Selesai turut mengemas kini senarai Tugasan, dashboard dan perancangan. Acara deadline Calendar dikemas kini apabila disambungkan.
5. Semak Sejarah sesi pembelajaran dan ringkasan dashboard.

## 9. Model data dan seni bina

### 9.1 Komponen sistem

| Komponen | Tanggungjawab |
| --- | --- |
| React dan Vite | Antara muka, borang, navigasi, pemasa dan binaan frontend |
| `planner.js` | Pengisihan tugasan dan penjanaan cadangan berasaskan aturan |
| Supabase Auth | Akaun dan sesi pengesahan pengguna |
| Supabase PostgreSQL | Penyimpanan payload pembelajaran |
| Row Level Security | Mengehadkan akses rekod mengikut pengguna yang disahkan |
| Google Identity Services | Mendapatkan kebenaran dan access token Google Calendar |
| Google Calendar API | Mencipta, mengemas kini dan memadam acara deadline serta sesi |
| PDF.js dan Tesseract.js | Membaca PDF dan menjalankan OCR Bahasa Melayu/Inggeris dalam pelayar |
| `localStorage` | Salinan data aplikasi khusus bagi ID pengguna dalam pelayar |

Tiada pelayan backend tersuai dalam repositori semasa. Frontend berhubung terus dengan Supabase dan Google Calendar.

### 9.2 Jadual pangkalan data sebenar

Jadual aplikasi ialah `public.studyflow_data`:

| Medan | Jenis | Peranan |
| --- | --- | --- |
| `user_id` | UUID, primary key dan foreign key | Merujuk `auth.users(id)`; satu rekod bagi setiap pengguna |
| `payload` | JSONB | Menyimpan profil, tetapan, tugasan, sesi dan cadangan |
| `updated_at` | Timestamp dengan zon masa | Masa kemas kini rekod cloud |

Pemadaman pengguna pada peringkat pangkalan data memadam rekod berkaitan melalui `on delete cascade`. Tiada fungsi pemadaman akaun dalam UI semasa.

### 9.3 Objek dalam payload

| Objek | Medan utama |
| --- | --- |
| Metadata | `schemaVersion`, kini versi 2 |
| `profile` | `name` |
| `availability` | `days`, `start`, `end`, `length` |
| `classSchedule[]` | `id`, `title`, `course`, `day`, `start`, `end`, `sourceFile`; kelas berulang mingguan |
| Metadata import tugasan | `sourceFile` sebagai nama fail asal; tiada kandungan PDF/OCR disimpan |
| `tasks[]` | `id`, `title`, `course`, `deadline`, `priority`, `estimatedHours`, `status`, `reminder`, `reminderEventId` |
| `reminder` | `null` jika dimatikan. Jika aktif, simpan `startDate`, `time`, `frequency` dan `days` atau `dates` mengikut pilihan. |
| `sessions[]` | `id`, `taskId`, `date`, `duration`, `completed`, `note`, `createdAt` |
| `suggestions[]` | `id`, `taskId`, `date`, `time`, `duration`, `status`, `reason` |
| Metadata calendar tugasan | `googleEventId`, `googleEventLink`, `taskCalendarSync`, `taskCalendarSyncedAt`, `taskSyncError` |
| Metadata calendar cadangan | `googleEventId`, `htmlLink`, `calendarSync`, `calendarSyncedAt`, `syncError` |

`tasks`, `sessions` dan `suggestions` ialah objek logik dalam JSONB, bukan jadual relasi berasingan. Hubungan melalui `taskId` dikendalikan oleh aplikasi dan tidak mempunyai foreign key dalaman PostgreSQL.

### 9.4 Penyegerakan dan masa

- Aplikasi memuatkan data cloud selepas sesi pengguna disahkan.
- Perubahan data mempunyai sela menunggu sekitar 700 ms sebelum permintaan simpan cloud.
- Salinan tempatan menggunakan kunci `studyflow-react-v2:<userId>`.
- Tarikh dan masa aplikasi bergantung pada zon masa pelayar; acara sesi menggunakan zon masa yang dilaporkan pelayar. Pengujian asas menggunakan `Asia/Kuala_Lumpur`.
- Token Google Calendar disimpan dalam memori tab. Ia tidak disimpan dalam payload aplikasi; sambungan semula diperlukan selepas muat semula atau tamat token.
- Deadline tugasan mempunyai giliran sync automatik semasa aplikasi dibuka. Tugasan gagal dicuba semula selepas sambungan Google dibenarkan semula atau internet kembali. Tiada popup kebenaran dibuka oleh proses latar tanpa tindakan pengguna.
- Paparan mod tempatan bukan jaminan aplikasi boleh digunakan sepenuhnya tanpa internet, kerana log masuk dan perkhidmatan cloud bergantung pada sambungan.

## 10. Keperluan bukan fungsi

Semua ukuran berikut ialah sasaran penerimaan, bukan keputusan ujian yang telah dicapai.

| ID | Aspek | Sasaran penerimaan |
| --- | --- | --- |
| NFR-01 | Kebolehbacaan | Teks kandungan dan input lazimnya 14–16 px; label kecil sekurang-kurangnya 12 px; teks tindakan jelas pada latarnya. |
| NFR-02 | Responsif | Aliran utama boleh digunakan pada lebar 360, 768 dan 1366 px tanpa borang atau tindakan utama terpotong. |
| NFR-03 | Maklum balas | Kejayaan, kegagalan, sedang diproses dan data kosong mempunyai mesej yang boleh difahami. |
| NFR-04 | Prestasi tempatan | Penapisan dan pengisihan 100 tugasan memberikan respons bawah satu saat pada peranti ujian yang direkodkan. |
| NFR-05 | Penyimpanan | Perubahan kekal selepas muat semula apabila status cloud menunjukkan kejayaan; kegagalan rangkaian tidak dipaparkan sebagai kejayaan. |
| NFR-06 | Pengasingan data | Akaun A tidak boleh membaca atau mengubah rekod akaun B melalui permintaan terus dengan sesi A. |
| NFR-07 | Pengurusan rahsia | Tiada service-role key atau rahsia server dalam frontend; log dan dokumentasi tidak mengandungi kata laluan atau access token. |
| NFR-08 | Kebolehcapaian | Medan mempunyai label; butang boleh digunakan melalui papan kekunci; fokus kelihatan; status tidak bergantung pada warna sahaja. |
| NFR-09 | Keserasian | Aliran teras diuji pada versi Chrome dan Edge yang digunakan semasa penilaian; versi dan peranti direkodkan. |
| NFR-10 | Kebolehselenggaraan | `npm.cmd run build` berjaya; konfigurasi menggunakan pemboleh ubah persekitaran; aturan perancang boleh dirujuk dengan jelas. |

Tema visual menggunakan ungu, lavender dan merah jambu yang konsisten antara homepage, pengesahan dan dashboard. Pembesaran font perlu disertakan pelarasan ruang supaya teks tidak bertindih.

## 11. Pelan pengujian penerimaan

Ujian ini dicadangkan untuk penilaian FYP dan belum dianggap lulus melalui penyediaan dokumen ini. Gunakan akaun serta kalendar ujian untuk operasi yang mencipta acara.

| ID | Senario | Hasil yang diharapkan |
| --- | --- | --- |
| UAT-01 | Daftar akaun baharu dan log masuk | Pendaftaran berjaya; pengesahan e-mel dipatuhi mengikut konfigurasi; dashboard pengguna baharu kosong. |
| UAT-02 | Kata laluan salah atau e-mel belum disahkan | Akses ditolak dan mesej yang sesuai dipaparkan. |
| UAT-03 | Dua akaun berbeza dan permintaan terus ke rekod pengguna lain | Setiap akaun hanya melihat datanya; RLS menolak bacaan atau perubahan silang akaun. |
| UAT-04 | Cipta, sunting, tandakan selesai dan padam tugasan | Senarai serta penapis dikemas kini; perubahan kekal selepas muat semula yang berjaya. |
| UAT-05 | Jana cadangan daripada campuran tugasan aktif dan selesai | Hanya tugasan aktif dipilih, maksimum enam; tarikh mematuhi hari lapang dan tidak melepasi deadline. |
| UAT-06 | Semua deadline sudah berlalu atau tiada slot sesuai | Tiada cadangan tidak sah dijana; keperluan penjelasan tiada slot dinilai di bawah FR-18. |
| UAT-07 | Sunting cadangan, tangguh dan tolak | Medan dikemas kini dan status berubah mengikut tindakan pengguna. |
| UAT-08 | Terima cadangan dan semak Google Calendar | Tajuk, tarikh, waktu dan tempoh acara sepadan; ID serta pautan disimpan selepas kejayaan. |
| UAT-09 | Sync semula acara yang mempunyai ID | Acara yang sama dikemas kini; tiada acara baharu dalam keadaan operasi biasa. |
| UAT-10 | Tolak kebenaran Google atau uji token tamat | Mesej ralat dipaparkan; tindakan tidak dilaporkan berjaya; sambungan semula boleh dicuba. |
| UAT-11 | Simpan, sunting dan tandakan tugasan selesai tanpa menekan butang sync | Acara sepanjang hari dicipta atau dikemas kini secara automatik selepas sambungan Google; deadline tepat termasuk sempadan bulan dan tahun; percubaan semula menggunakan ID stabil. |
| UAT-12 | Pemasa mula, rehat, sambung, reset dan tamat | Kawalan berfungsi; tamat normal merekod tepat satu sesi 25 minit. |
| UAT-13 | Rekod sesi manual lengkap dan tidak lengkap | Tempoh dan status disimpan; refleksi serta tugasan dipaparkan dengan betul. |
| UAT-14 | Semak ringkasan menggunakan data yang dikira manual | Tugasan, masa sebenar, sesi selesai dan peratus sepadan; sempadan minggu diuji. |
| UAT-15 | Simpan tetapan ketika ada sesi diterima | Sesi diterima kekal selepas FR-19 dilaksanakan; jurang semasa direkod sebagai isu. |
| UAT-16 | Internet terputus semasa simpan atau sync | Kegagalan jelas dan data tidak disalah anggap tersimpan di cloud. |
| UAT-17 | Paparan telefon, tablet dan desktop | Teks boleh dibaca, butang boleh ditekan dan semua borang boleh dilengkapkan. |

### 11.1 Penilaian pengguna

Cadangan kajian awal ialah lima hingga sepuluh pelajar yang melengkapkan aliran daftar/log masuk, tambah tugasan, jana jadual, rekod sesi dan semak kemajuan. Rekod kadar penyelesaian, masa setiap tugasan, kesilapan dan maklum balas kebolehgunaan.

Sasaran awal yang dicadangkan ialah sekurang-kurangnya 80% peserta melengkapkan aliran teras tanpa bantuan. Saiz sampel dan sasaran ini perlu diselaraskan dengan penyelia. Keputusan sebenar hanya dimasukkan selepas kajian dilaksanakan; tiada peningkatan prestasi akademik didakwa tanpa bukti.

## 12. Batasan dan risiko yang diketahui

| Perkara | Kesan | Tindakan dicadangkan |
| --- | --- | --- |
| Acara luar aplikasi belum dibaca | Slot yang sah dalam Studyflow masih boleh bertembung dengan acara Google lain | Waktu tamat dan slot dalaman kini disahkan; semakan kesibukan Calendar kekal pengembangan masa depan. |
| Sesi diterima yang sudah hilang dalam versi lama | Pembaikan tidak memulihkan rekod yang tiada dalam payload | Tetapan baharu kini mengekalkan sesi diterima; pemulihan sejarah lama memerlukan data sandaran atau import Calendar. |
| Penjanaan jadual berubah selepas status tugasan dikemas kini | Cadangan belum diterima mungkin mendapat slot baharu | Cadangan dijana semula apabila status berubah; sesi diterima dikekalkan. |
| Pemasa disimpan dalam state komponen | Menukar halaman atau muat semula menghilangkan keadaan pemasa; tab latar boleh melambatkan sela | Gunakan cap masa tamat dan persistensi yang sesuai. |
| Satu payload bagi setiap pengguna | Simpanan serentak daripada beberapa tab atau peranti boleh menimpa perubahan | Tambah kawalan versi atau pecahkan data kepada jadual apabila diperlukan. |
| API Calendar berjaya tetapi penyimpanan metadata gagal | Status aplikasi mungkin belum menggambarkan kejayaan Calendar | ID stabil bagi penciptaan deadline baharu membolehkan percubaan semula mengemas kini acara sama; uji pemulihan selepas muat semula. |
| Tugasan yang dipadam oleh versi lama mungkin meninggalkan acara Google | Rekod tempatan asal sudah tiada untuk menjalankan giliran pemadaman | Pemadaman baharu kini merangkumi acara Google; acara lama yang tiada lagi rekod perlu dibersihkan sekali. Sejarah sesi dikekalkan tetapi tajuk boleh menjadi pembelajaran umum apabila rujukan tugasan tiada. |
| Tiada bacaan kesibukan Calendar | Cadangan boleh bertembung dengan acara lain | Kekalkan semakan pengguna; integrasi semakan pertembungan sebagai fasa masa depan. |
| Pengiraan dashboard tiada had akhir minggu | Rancangan minggu hadapan boleh termasuk dalam angka minggu semasa | Gunakan julat tarikh mula inklusif hingga akhir eksklusif. |
| Perkhidmatan luaran dan konfigurasi OAuth | Gangguan, sekatan akaun ujian atau konfigurasi origin menjejaskan demonstrasi | Sahkan akaun ujian, origin dan sambungan sebelum pembentangan. |

## 13. Pelan penyampaian FYP

| Fasa | Hasil utama | Syarat selesai |
| --- | --- | --- |
| 1. Pengesahan keperluan | PRD dan skop yang dipersetujui | Semakan bersama penyelia dan penetapan kriteria penilaian |
| 2. Pemantapan fungsi | Tugasan, tetapan dan perancang yang konsisten | FR-18 dan FR-19 diselesaikan serta diuji |
| 3. Pengesahan integrasi | Bukti simpanan dan penyegerakan Calendar | UAT pengasingan data, penyegerakan dan ralat direkodkan |
| 4. Penilaian kebolehgunaan | Maklum balas peserta dan pembaikan UI | Aliran utama boleh digunakan pada peranti sasaran |
| 5. Penyerahan | Kod, laporan, bukti ujian dan demonstrasi | Build berjaya; batasan diterangkan; data demo bersedia |

Tarikh setiap fasa perlu diisi mengikut jadual FYP yang disahkan. Dokumen ini tidak menetapkan tarikh penyerahan universiti yang belum diberikan.

### 13.1 Senarai hasil penyerahan

- Kod sumber aplikasi dan panduan menjalankan projek.
- PRD, reka bentuk sistem dan penerangan aturan perancang.
- Skrip skema serta polisi RLS Supabase.
- Seed data demonstrasi yang diasingkan daripada akaun sebenar.
- Matriks ujian dengan bukti keputusan dan senarai isu terbuka.
- Keputusan penilaian pengguna, jika dijalankan.
- Slaid pembentangan dan aliran demonstrasi hujung ke hujung.

## 14. Rujukan dalaman projek

| Fail | Tujuan rujukan |
| --- | --- |
| `README.md` | Pemasangan dan konfigurasi projek |
| `frontend/src/App.jsx` | Aliran aplikasi, pengesahan, tugasan, perancang, sesi dan modal |
| `frontend/src/LandingPage.jsx` | Kandungan dan tindakan homepage |
| `frontend/src/lib/planner.js` | Logik perancangan, tarikh dan pengisihan |
| `frontend/src/lib/googleCalendar.js` | OAuth serta penciptaan dan kemas kini acara |
| `frontend/src/lib/supabase.js` | Klien Supabase dan operasi pengesahan |
| `frontend/src/hooks/useStudyflowData.js` | Migrasi payload, salinan tempatan dan penyegerakan cloud |
| `frontend/supabase/schema.sql` | Jadual, geran akses dan polisi RLS |
| `frontend/supabase/seed.sql` | Data contoh demonstrasi |
| `frontend/src/homepage.css`, `auth.css`, `dashboard.css` | Gaya visual dan kebolehbacaan |

PRD ini perlu dikemas kini apabila skop, aturan perancang atau model data berubah. Sebarang keputusan pengujian dan kajian pengguna hendaklah dilaporkan sebagai bukti berasingan daripada sasaran keperluan.


## 15. Tambahan import PDF/OCR (versi 1.1)

Menu **Perancangan Jadual** menyokong jadual kuliah dan senarai tugasan dalam satu PDF. PDF berteks dibaca terus; halaman imbasan atau halaman tanpa baris yang dikenal pasti diproses melalui OCR tempatan. Semua hasil perlu disemak dan disahkan pengguna.

Aturan pengesanan menggunakan baris hari/kursus/julat waktu atau kursus/nama tugasan/deadline. Jadual berpetak kompleks yang kehilangan hubungan lajur melalui OCR tidak diberi hari rekaan; pengguna boleh melihat teks dan melengkapkan baris manual. Tarikh tanpa tahun juga tidak diteka.

Kelas berulang mingguan selama maksimum 6 bulan dari minggu import. Import kini menambah siri kelas ke Google Calendar secara automatik selepas kebenaran sambungan, di samping mengehadkan slot belajar dalam Studyflow. Kelas lama yang belum mempunyai ID acara turut diproses selepas sambungan berjaya. Sesi belajar diterima yang sudah ada tidak dipindahkan secara senyap; konflik selepas import dipaparkan dan pengguna boleh menyunting masa.

Ujian penerimaan tambahan: import PDF digital dan PDF imbasan, betulkan kesilapan OCR, tolak medan tidak sah, import dokumen sama dua kali, sahkan sesi di luar kelas dan simpan/muat semula data akaun. Ujian automatik menggunakan PDF sintetik; kesesuaian dengan dokumen pelajar sebenar masih perlu diuji.


### 15.1 Penyegerakan kelas mingguan

Kelas menggunakan `googleEventId`, `googleEventLink`, `calendarSync`, `calendarFingerprint`, `calendarError` dan `calendarDeleteRequested` untuk giliran penciptaan, kemas kini dan pemadaman. Hari serta waktu boleh disunting selepas import. Tarikh siri bermula pada hari yang sepadan dalam minggu semasa dengan zon masa lalai Asia/Kuala_Lumpur. `calendarStartDate` dan `calendarEndDate` menetapkan tempoh maksimum 6 bulan yang kekal merentas suntingan dan percubaan semula. RRULE menggunakan COUNT berdasarkan bilangan kejadian mingguan dalam tempoh tersebut. Siri lama tanpa had dikemas kini pada ID acara sama selepas sambungan Google berjaya. Kelas yang tamat tidak lagi menyekat slot belajar. Siri yang gagal dipadam dikekalkan untuk percubaan semula. Kebenaran Google kekal diperlukan; tiada popup dibuka oleh proses latar tanpa tindakan pengguna.
