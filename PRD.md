# PRD — Aplikasi Penilaian Tahsin, FKQ & Tahfidzul Qur'an

**PKBM Sekolah Imam Malik Bandung**

| Field          | Isi                                                               |
| -------------- | ----------------------------------------------------------------- |
| Versi          | 1.1 (Revisi siap pengembangan MVP)                                |
| Tanggal        | 26 Desember 2026                                                  |
| Produk         | Aplikasi mobile/web penilaian pengajar (guru ↔ siswa)             |
| Pemilik produk | Pengelola PKBM Sekolah Imam Malik Bandung                         |
| Status         | Finalisasi Spesifikasi & Prototipe Visual                         |
| Branding       | Warna utama **biru pendidikan**; aksen **oranye yayasan/lembaga** |

---

## 1. Latar Belakang

Pengajaran Tahsin, FKQ (_Fathurrahman Fii Ta'limi Kalimatil Qur'an_), dan Tahfidzul Qur'an di PKBM masih mencatat kehadiran, materi, dan nilai secara manual (buku tulis / spreadsheet). Akibatnya: rekap nilai lambat, progres per siswa sulit dipantau, nama surat–ayat setoran tidak terdokumentasi rapi, dan penyusunan rapor memakan waktu.

Produk ini adalah aplikasi pendukung **guru/ustadz di ruang kelas dan sorogan**, dengan tujuan seluruh kebutuhan mengajar tercatat dalam satu sistem: kehadiran, agenda, penilaian, dan laporan prestasi.

## 2. Tujuan & Sasaran

**Tujuan**

- Mencatat kehadiran, agenda, dan penilaian setiap pertemuan secara cepat dari HP guru.
- Menjadikan progres tiap siswa terukur: level FKQ, bacaan Tahsin per surat/ayat, dan hafalan Tahfiz per surat/ayat.
- Menghasilkan Buku Laporan Prestasi (Rapor Qur'ani) tanpa penyusunan manual.

**Sasaran terukur (Fase 1 & MVP)**

- Waktu absen 8 siswa ≤ 2 menit.
- Nilai FKQ, Tahsin, dan Tahfiz terisi pada pertemuan yang sama hari itu juga.
- Rapor satu siswa dapat diterbitkan ≤ 1 menit dari data yang sudah ada.
- Data siswa dapat dipindahkan lewat Export/Import Excel tanpa kehilangan atau duplikasi data.

## 3. Pengguna (Persona)

| Persona                     | Kebutuhan utama                                                                        | Akses                                           |
| --------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Admin PKBM / Kepala Lembaga | Kelola pengguna, tahun ajaran/semester, data siswa, kelas, lihat seluruh nilai & rapor | Semua modul                                     |
| Ustadz / Ustadzah (Guru)    | Absensi, agenda, input nilai FKQ/Tahsin/Tahfiz, catatan siswa                          | Modul mengajar & nilai sesuai kelas yang diampu |
| Operator Rapor              | Menyusun, mencetak, dan mengirim rapor ke wali                                         | Data siswa, Laporan (read-only nilai)           |
| Wali Murid (Fase 3)         | Melihat kehadiran, nilai, dan progres hafalan anak                                     | Aplikasi/portal orang tua (read-only)           |

## 4. Ruang Lingkup

**Dalam lingkup Fase 1 (Prototipe) & Fase 2 (MVP)**

1. Login pengguna berdasarkan peran.
2. Beranda/Dashboard ringkasan mengajar.
3. Jadwal mengajar mingguan.
4. Kehadiran siswa (Hadir/Izin/Sakit/Alpa).
5. Agenda kelas per pertemuan.
6. Penilaian FKQ — **6 level** berjenjang.
7. Penilaian Tahsin Qur'an — dilengkapi **nama surat dan rentang ayat** (tervalidasi master data Al-Qur'an).
8. Penilaian Tahfidzul Qur'an — dilengkapi **nama surat dan rentang ayat**, jenis setoran, juz/halaman.
9. Data siswa dengan tombol **Export / Import Excel (.xlsx)**.
10. Pengguna dan hak akses peran.
11. Buku Laporan Prestasi (Rapor Qur'ani) dengan fitur Cetak/PDF dan **kirim manual via WhatsApp (`wa.me` click-to-chat / salin ringkasan)**.

**Di luar lingkup Fase 1 & 2 (rencana lanjutan Fase 3+)**

- Akun wali murid dan notifikasi **WhatsApp Gateway otomatis**.
- Pembayaran/SPP, perpustakaan, dan mata pelajaran umum.
- Ujian online, video tilawah, dan pengaturan kurikulum tingkat lanjut.

## 5. Kebutuhan Fungsional per Modul

> Status prioritas: **M** = Must (wajib Fase 1/2), **S** = Should, **C** = Could.

### M1. Autentikasi (Login) — M

- Pengguna memasukkan nama pengguna/email dan kata sandi.
- Tombol **Masuk**.
- Opsi **"Login Cepat (Mode Demo)"** sebagai Guru/Ustadz atau Admin Lembaga — **catatan keamanan: hanya aktif di Fase 1 (Prototipe) dan wajib dihapus pada Fase 2 (MVP/Produksi)**.
- Opsi "Ingat saya" dan tautan "Lupa kata sandi".
- Hak akses modul mengikuti peran (Admin, Guru, Operator).

**Acceptance criteria**

- Pengguna tanpa peran tidak dapat membuka modul nilai.
- Setelah login, beranda menampilkan nama, lembaga, periode semester aktif, dan jadwal hari ini.

### M2. Beranda / Dashboard — M

- Salam guru, tanggal, badge lembaga "PKBM Sekolah Imam Malik Bandung", dan indikator Semester/Tahun Ajaran aktif.
- Jadwal kelas hari ini (waktu, kelas, pengampu, ruang).
- Statistik: jumlah hadir, rata-rata nilai FKQ, jumlah setoran, progres surah.
- Menu cepat: Kehadiran, Jadwal, Penilaian, Data Siswa.
- Umpan aktivitas terbaru (setoran, nilai, ketidakhadiran).

### M3. Jadwal Mengajar — M

- Tampilan per hari (Senin–Jumat/Sabtu) berisi: jam mulai–selesai, nama kelas/program, level FKQ atau juz, pengampu, ruang, jumlah siswa.
- Penanda warna: biru = FKQ/Tahsin; oranye = Tahfidzul Qur'an.

**Acceptance criteria**

- Jadwal guru hanya menampilkan kelas yang diampunya pada tampilan produksi (mode prototipe boleh menampilkan semua).

### M4. Kehadiran Siswa — M

- Status per siswa: **Hadir, Izin, Sakit, Alpa** (satu ketukan).
- Rekap jumlah dan persentase kehadiran otomatis (batang bertumpuk berwarna).
- Catatan keterangan (mis. izin sakit) dapat dilampirkan.

**Acceptance criteria**

- Mengubah satu status langsung memperbarui angka rekap dan persentase.
- Kehadiran menjadi sumber data bagian "Disiplin/Adab" di rapor pada semester terkait.

### M5. Agenda Kelas — M

- Tanggal, kelas, pengampu, dan daftar agenda checklist:
  - Amaliyah pembuka (tilawah/doa).
  - Materi FKQ per level (ruang kitab & halaman).
  - Materi Tahsin (surat/ayat yang dilatihkan).
  - Target Tahfiz: surat–ayat hafalan baru dan muroja'ah.
  - Tes lisan dan pencatatan nilai.
- Catatan bebas guru (kendala siswa, tugas rumah).

### M6. Penilaian FKQ — Fathurrahman Fii Ta'limi Kalimatil Qur'an, 6 Level — M

Enam level berjenjang:

| Level   | Materi utama                                                                     |
| ------- | -------------------------------------------------------------------------------- |
| Level 1 | Pengenalan nama huruf hijaiyah (bentuk & nama)                                   |
| Level 2 | Bunyi huruf & harakat dasar (fathah, kasrah, dammah)                             |
| Level 3 | Sukun, tasydid, dan tanwin                                                       |
| Level 4 | Mad Thabi'i (huruf mad & panjang–pendek)                                         |
| Level 5 | Mad Far'i serta hukum nun sukun/tanwin & mim sukun (Izhar, Ikhfa, Idgham, Iqlab) |
| Level 6 | Bacaan ayat: qalqalah, ghunnah, tafkhim–tarqiq, waqaf–ibtida', tartil            |

- Tiap level diberi nilai komponen skala **4 = Sangat Baik, 3 = Baik, 2 = Perlu Perbaikan, 1 = Perlu Bimbingan**.
- Nilai level dikonversi ke skala **25–100** (`rata-rata × 25`).
- Status level: **Lulus / Dalam Proses / Belum**.
- Naik level bila rata-rata ≥ **75 (Jayyid Jiddan / B+)** — dapat disesuaikan kebijakan lembaga.

**Acceptance criteria**

- Mengubah nilai satu level memperbarui rata-rata keseluruhan dan predikat.
- Rapor menampilkan nilai dan predikat keenam level.

### M7. Penilaian Tahsin Qur'an (Surat & Ayat) — M

- Memilih **nama surat**, **ayat mulai**, **ayat selesai**, dan juz/halaman mushaf. Pilihan ayat tervalidasi otomatis oleh master data 114 surah (tidak bisa melebihi jumlah ayat asli surat tersebut).
- Tampilan referensi ayat yang dinilai (contoh: QS. Al-Fatihah ayat 1–7).
- Rubrik: Makharijul Huruf; Sifat/Tafkhim–Tarqiq; Mad Thabi'i & Mad Far'i; Nun/Mim sukun, qalqalah, ghunnah; Kelancaran, waqaf–ibtida', tartil.
- Nilai 1–4 per komponen → rata-rata dikonversi (`rata-rata × 25`).
- **Umpan balik kualitatif**: wajib mengisi minimal 1 catatan ringkas per sesi penilaian (mencatat ayat/bagian yang perlu diperbaiki agar input tetap cepat saat sorogan).

**Acceptance criteria**

- Setiap nilai Tahsin tersimpan melekat pada **surat dan rentang ayat** yang valid, bukan nilai lepas.

### M8. Penilaian Tahfidzul Qur'an (Surat & Ayat) — M

- Jenis setoran: **Hafalan Baru (Ziyadah)**, **Muroja'ah**, **Ujian/Test**.
- **Nama surat**, **ayat mulai–ayat selesai** (tervalidasi master data surah), juz, dan halaman mushaf.
- Kualitas: kelancaran/fasahah, tajwid–makhraj, tartil–irama.
- Predikat: **Mumtaz, Jayyid Jiddan, Jayyid, Maqbul**.
- Progres per surah (lulus / berjalan / target) dan total surah/ayat yang dihafal.

**Acceptance criteria**

- Riwayat setoran menampilkan surat, ayat, jenis, predikat, dan catatan ayat yang diperbaiki.
- Rapor memuat setoran terakhir, total hafalan, dan predikat Tahfiz.

### M9. Data Siswa + Export/Import — M

- Data: NIS, nama, program/kelas yang diikuti, level FKQ, juz aktif, persentase kehadiran, status.
- Pencarian nama/NIS; tombol **Export Excel (.xlsx)** dan **Import Excel (.xlsx)**; tambah siswa.
- Kolom ekspor minimal: NIS, nama, kelas, level FKQ, juz aktif, kehadiran, status aktif.
- **Aturan Import duplikasi NIS:** Jika ditemukan NIS yang sudah terdaftar di database, sistem menyediakan opsi/default **Lewati (_Skip_)** atau **Perbarui (_Update/Upsert_)** tanpa membuat baris duplikat, dan menampilkan ringkasan hasil import (misal: _"15 ditambahkan, 2 dilewati, 0 gagal"_).

**Acceptance criteria**

- Export menghasilkan berkas terbuka rapi di Excel; Import memproses baris siswa tanpa menggandakan NIS.

### M10. Pengguna & Hak Akses — M

- Daftar akun: nama, jabatan, role (Admin PKBM, Guru, Operator), daftar menu yang boleh diakses, status aktif/nonaktif.
- Tombol tambah pengguna; pengaturan/reset kata sandi oleh admin.

### M11. Buku Laporan Prestasi (Rapor Qur'ani) — M

- Identitas: nama, NIS, kelas/program, level FKQ, ustadz wali, periode semester/tahun ajaran, kehadiran.
- Bagian A: nilai 6 level FKQ.
- Bagian B: nilai Tahsin per surat–ayat (fasahah, tajwid, tartil).
- Bagian C: Tahfiz: setoran terakhir (surat–ayat), total hafalan, muroja'ah, predikat.
- Bagian D: kehadiran dan akhlak/adab.
- Catatan guru; kolom tanda tangan ustadz wali dan kepala PKBM.
- Aksi:
  - **Cetak / Unduh PDF**.
  - **Kirim ke Wali (WA Click-to-Chat):** membuka aplikasi WhatsApp di perangkat guru menuju nomor wali (`wa.me`) dengan draf pesan ringkasan rapor (bukan otomatisasi WhatsApp Gateway).

## 6. Model Data Ringkas (Relasional)

| Entitas         | Field utama & Relasi                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TahunAjaran`   | `id`, `nama` (mis. 2026/2027), `semester` (Ganjil/Genap), `is_active`                                                                                                                                   |
| `SurahMaster`   | `id` (1–114), `nama_latin`, `nama_arab`, `jumlah_ayat`, `juz_awal`                                                                                                                                      |
| `User`          | `id`, `nama`, `email`, `password_hash`, `role` (admin/guru/operator), `aktif`                                                                                                                           |
| `Siswa`         | `id`, `nis` (UNIQUE), `nama`, `tgl_lahir`, `jenis_kelamin`, `alamat`, `nama_wali`, `wa_wali`, `level_fkq`, `juz_aktif`, `status`                                                                        |
| `Kelas`         | `id`, `tahun_ajaran_id`, `nama`, `program` (FKQ/Tahsin/Tahfiz), `level_juz`, `guru_id`, `ruang`                                                                                                         |
| `KelasSiswa`    | `id`, `kelas_id`, `siswa_id` _(relasi Many-to-Many agar 1 siswa bisa ikut FKQ sekaligus Tahfidz)_                                                                                                       |
| `Jadwal`        | `id`, `kelas_id`, `hari`, `jam_mulai`, `jam_selesai`, `ruang`                                                                                                                                           |
| `Kehadiran`     | `id`, `tahun_ajaran_id`, `kelas_id`, `siswa_id`, `tanggal`, `status` (H/I/S/A), `keterangan`, `pencatat_id`                                                                                             |
| `AgendaItem`    | `id`, `kelas_id`, `tanggal`, `jenis` (FKQ/Tahsin/Tahfiz/Amaliyah), `materi`, `surah_id`, `ayat_mulai`, `ayat_akhir`, `selesai`, `catatan`                                                               |
| `NilaiFKQ`      | `id`, `tahun_ajaran_id`, `siswa_id`, `level` (1–6), `nilai_komponen` (JSON/int 1–4), `nilai_akhir` (numeric 25–100), `predikat`, `status_level`, `tanggal`, `pencatat_id`                               |
| `NilaiTahsin`   | `id`, `tahun_ajaran_id`, `siswa_id`, `surah_id`, `ayat_mulai`, `ayat_akhir`, `juz`, `nilai_rubrik`, `nilai_akhir`, `umpan_balik` (wajib), `tanggal`, `pencatat_id`                                      |
| `SetoranTahfiz` | `id`, `tahun_ajaran_id`, `siswa_id`, `jenis` (ziyadah/murojaah/ujian), `surah_id`, `ayat_mulai`, `ayat_akhir`, `juz_halaman`, `nilai_kualitas`, `predikat`, `catatan` (wajib), `tanggal`, `pencatat_id` |
| `Rapor`         | `id`, `tahun_ajaran_id`, `siswa_id`, `ringkasan_data` (snapshot JSON), `catatan_guru`, `ttd_wali_url`, `ttd_kepala_url`, `tanggal_terbit`                                                               |

## 7. Aturan Penilaian

- Skala input komponen adalah **1–4** dan dikonversi ke skor akhir dengan rumus: **`nilai akhir = rata-rata × 25`** (rentang efektif **25–100**).
- Tabel Predikat:
  - **≥ 85** : **Mumtaz (A)**
  - **75 – 84** : **Jayyid Jiddan (B+)**
  - **65 – 74** : **Jayyid (B)**
  - **< 65** : **Maqbul (C)**
- Naik level FKQ: rata-rata level **≥ 75 (Jayyid Jiddan / B+)** _(kebijakan final mengikuti kurikulum lembaga)_.
- Nilai Tahsin dan Tahfiz wajib mencantumkan **surat dan rentang ayat** yang valid (tidak melebihi `jumlah_ayat` di `SurahMaster`).
- **Catatan kualitatif / umpan balik wajib diisi** minimal 1 kalimat ringkas per sesi penilaian.

## 8. Kebutuhan Non-Fungsional

- **Platform**: mobile-first (lebar baca ≈ 390 px), responsif di browser HP dan laptop.
- **Bahasa**: antarmuka Bahasa Indonesia; teks ayat berbahasa Arab dengan font terbaca.
- **Keamanan**: kata sandi ter-hash; hak akses peran (_Row-Level Security_ pada database di Fase 2); tidak menampilkan data siswa lintas lembaga; fitur demo login wajib dinonaktifkan di produksi.
- **Privasi anak**: data hanya untuk pengelolaan pembelajaran; ekspor dilindungi akses admin/guru.
- **Kinerja**: input absen dan nilai dapat disimpan cepat; dukungan kondisi sinyal lemah (antrean simpan offline menjadi opsi Fase 3).
- **Keterbacaan**: kontras warna cukup, ukuran sentuh tombol minimal 40 px.

## 9. Desain & Branding

| Elemen               | Nilai                                                          |
| -------------------- | -------------------------------------------------------------- |
| Biru utama           | `#1E5BD6` (tombol, header, status aktif)                       |
| Biru tua             | `#0B2557` / `#0E2E6E` (judul, bingkai, teks)                   |
| Oranye aksen yayasan | `#F97316` (badge lembaga, tombol Nilai, grade, progres Tahfiz) |
| Latar                | `#F4F8FF` / kartu putih `#FFFFFF`                              |
| Font UI              | Plus Jakarta Sans                                              |
| Font Arab            | Amiri                                                          |
| Bentuk               | Kartu membulat, bingkai ponsel pada prototipe                  |

**Struktur Navigasi Bawah (_Bottom Navigation_ — 5 Tab Utama):**

1. **Beranda** (M2)
2. **Jadwal** (M3 & akses ke M4/M5)
3. **Penilaian** (Tombol aksi tengah/oranye untuk M6, M7, M8)
4. **Siswa** (M9 & akses ke M11 Rapor)
5. **Lainnya / Profil** (M10 Pengguna, ganti semester, & Logout)

Prinsip: biru mendominasi lebih dari 70% antarmuka; oranye hanya sebagai penanda aksen dan identitas lembaga.

## 10. Alur Pengguna Utama

1. Guru **login** → beranda menampilkan jadwal hari ini & semester aktif.
2. Membuka **Jadwal** → memilih kelas → mencatat **Kehadiran**.
3. Mengisi **Agenda Kelas** (materi, target Tahfiz, catatan).
4. Selama sorogan: klik tab **Penilaian** → input **Nilai FKQ per level**, **Nilai Tahsin per surat–ayat**, atau **Setoran Tahfiz per surat–ayat** beserta catatan wajib.
5. Admin/guru mengelola **Data Siswa** (Export/Import) dan **Pengguna**.
6. Akhir semester: menerbitkan **Rapor**, meninjau, lalu **Cetak/PDF** atau **Kirim WA Click-to-Chat** ke wali.

## 11. Prioritas & Roadmap

| Fase               | Isi                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fase 1 (Prototipe) | 11 layar mockup interaktif sesuai dokumen ini (dengan opsi Login Cepat Demo)                                                                            |
| Fase 2 (MVP)       | Login nyata (demo login dihapus), simpan database relasional, validasi `SurahMaster`, absen + nilai + rapor PDF + WA click-to-chat, Export/Import Excel |
| Fase 3             | Akun wali murid, notifikasi WhatsApp Gateway otomatis, grafik progres, dukungan offline                                                                 |
| Fase 4             | Multi-angkatan, ujian semester terpadu, arsip rapor tahunan                                                                                             |

## 12. Metrik Keberhasilan Fase 2

- ≥ 90% pertemuan tercatat kehadirannya pada hari yang sama.
- ≥ 80% siswa memiliki nilai FKQ/Tahsin/Tahfiz terkini (≤ 14 hari).
- Waktu penyusunan rapor turun ≥ 60% dibanding cara manual.
- Tidak ada laporan data siswa hilang atau duplikat saat Export/Import.

## 13. Kriteria Penerimaan Umum

- [ ] Seluruh 11 modul pada Bab 5 tampil dan dapat diuji pada prototipe.
- [ ] Warna biru dominan; oranye hanya sebagai aksen; 5 tab navigasi bawah konsisten.
- [ ] Setiap nilai Tahsin dan Tahfiz menyertakan surat + rentang ayat tervalidasi.
- [ ] FKQ menampilkan 6 level dengan status dan syarat naik level konsisten (≥ 75 = Jayyid Jiddan).
- [ ] Data siswa memiliki tombol Export dan Import dengan penanganan duplikasi NIS.
- [ ] Rapor memuat FKQ, Tahsin, Tahfiz, kehadiran, dan catatan guru serta tombol WA click-to-chat.
- [ ] Teks antarmuka menggunakan Bahasa Indonesia yang baku dan ramah guru.

## Lampiran A — Peta Layar Prototipe

| Layar                        | Modul | Lokasi Akses                 |
| ---------------------------- | ----- | ---------------------------- |
| 1 Login                      | M1    | Pra-login                    |
| 2 Beranda                    | M2    | Tab 1 (Beranda)              |
| 3 Jadwal Mengajar            | M3    | Tab 2 (Jadwal)               |
| 4 Kehadiran Siswa            | M4    | Sub-halaman Jadwal / Beranda |
| 5 Agenda Kelas               | M5    | Sub-halaman Jadwal           |
| 6 Penilaian FKQ 6 Level      | M6    | Tab 3 (Penilaian)            |
| 7 Penilaian Tahsin Qur'an    | M7    | Tab 3 (Penilaian)            |
| 8 Tahfidzul Qur'an           | M8    | Tab 3 (Penilaian)            |
| 9 Data Siswa (Export/Import) | M9    | Tab 4 (Siswa)                |
| 10 Pengguna                  | M10   | Tab 5 (Lainnya / Profil)     |
| 11 Buku Rapor Prestasi       | M11   | Detail Siswa (Tab 4)         |
