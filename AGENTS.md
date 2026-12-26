<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# Agent.md — Panduan Pengembangan & Prototipe

Dokumen ini untuk agen AI yang melanjutkan, mengubah, atau memperbaiki prototipe aplikasi **Penilaian FKQ, Tahsin & Tahfidzul Qur'an PKBM Sekolah Imam Malik Bandung**. Baca file ini bersama `PRD.md` (v1.1) sebelum mengubah kode.

## 1. Ringkas Proyek

- **Tujuan**: mockup aplikasi mobile pendukung guru mengajar: absensi, agenda, nilai FKQ 6 level, Tahsin (surat–ayat), Tahfiz (surat–ayat), data siswa export/import, pengguna, dan rapor.
- **Brand**: PKBM Sekolah Imam Malik Bandung.
- **Aturan warna**: biru pendidikan dominan (>70%); oranye hanya aksen yayasan/lembaga.
- **Bahasa konten**: Bahasa Indonesia; teks ayat Arab.
- **Jenis deliverable**: prototipe HTML satu file yang dipublikasikan sebagai halaman web; **bukan** aplikasi backend.

## 2. Lokasi File & Publikasi

| Item              | Nilai                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| File prototipe    | `/home/user/Dola/chats/38418678934238993/aplikasi-tahsin-tahfidzul-quran.html`                                                                                |
| Dokumen kebutuhan | `/home/user/Dola/chats/38418678934238993/PRD.md` (v1.1)                                                                                                       |
| Token publikasi   | `X2ZxhGUcHtalHfm0CY3lbIowgsb`                                                                                                                                 |
| Perintah publish  | `cd /home/user/Dola/chats/38418678934238993 && lark-cli html +publish --file-path ./aplikasi-tahsin-tahfidzul-quran.html --token X2ZxhGUcHtalHfm0CY3lbIowgsb` |
| Output            | `data.link_url` di JSON respons; kirim lewat `present_files`, **jangan tempel URL di balasan teks**                                                           |

Aturan publikasi: perbarui file yang sama dan gunakan `--token` yang ada; jangan membuat halaman baru dari path yang sama. Jika publish gagal, jangan pakai `lark-cli apps`; kirim file `.html` lokal lewat `present_files` dan sampaikan pesan error.

## 3. Batasan Teknis (wajib dipatuhi)

- **Satu file HTML mandiri**: CSS di `<style>`, JS di `<script>`; jangan memisah file `.css`/`.js`.
- **Vanilla JS**, tanpa React/Vue/build tool. State memakai objek/vanilla DOM.
- **Tidak ada `position: fixed`** untuk navigasi; gunakan `position: sticky; top: 0` bila perlu lengket.
- Teks di dalam `flex`/`grid` dibungkus `<span>` (jangan teks langsung di container).
- Font: Google Fonts `Plus Jakarta Sans` (UI) + `Amiri` (Arab), dengan fallback font sistem.
- Gambar: tidak ada gambar eksternal di prototipe ini; ikon memakai SVG inline. Jika menambah gambar, unduh ke `assets/` dan upload melalui `lark-cli drive html-image-upload` (jangan menaruh URL gambar yang kedaluwarsa langsung di `src`).
- Data contoh ditulis langsung di HTML/JS; jangan gunakan `fetch()` ke file lokal (protokol `file://` tidak mendukungnya).
- Navigasi antar-layar memakai anchor hash (`#s1` … `#s11`), bukan router.

## 4. Struktur Kode & Navigasi Prototipe

1. `<head>`: token CSS `:root` (palet), meta, fonts.
2. `header.topbar` lengket: brand + anchor nav.
3. `section.hero`: judul, kalimat pengantar, legenda warna, chip fitur.
4. `main.gallery`: grid responsif berisi 11 `section.block`, masing-masing:
   - `.block-head` (nomor, judul, keterangan)
   - `.phone > .screen` (bingkai ponsel 390 × 792)
5. `section.notes`: palet warna + daftar kebutuhan yang tercakup.
6. `<script>`: blok IIFE per fitur; util `grade()`, `bindSingle()`, dan objek `SURAH_MASTER` di bagian atas.

### Daftar layar (`id`, modul PRD, dan akses navigasi)

| ID     | Layar                      | Modul PRD | Lokasi Akses                 |
| ------ | -------------------------- | --------- | ---------------------------- |
| `#s1`  | Login                      | M1        | Pra-login                    |
| `#s2`  | Beranda/Dashboard          | M2        | Tab 1 (Beranda)              |
| `#s3`  | Jadwal Mengajar            | M3        | Tab 2 (Jadwal)               |
| `#s4`  | Kehadiran Siswa            | M4        | Sub-halaman Jadwal / Beranda |
| `#s5`  | Agenda Kelas               | M5        | Sub-halaman Jadwal           |
| `#s6`  | Penilaian FKQ 6 Level      | M6        | Tab 3 (Penilaian)            |
| `#s7`  | Penilaian Tahsin Qur'an    | M7        | Tab 3 (Penilaian)            |
| `#s8`  | Tahfidzul Qur'an           | M8        | Tab 3 (Penilaian)            |
| `#s9`  | Data Siswa (Export/Import) | M9        | Tab 4 (Siswa)                |
| `#s10` | Pengguna                   | M10       | Tab 5 (Lainnya / Profil)     |
| `#s11` | Buku Rapor Prestasi        | M11       | Detail Siswa (Tab 4)         |

Jangan menghapus layar tanpa persetujuan; penambahan layar baru diberi `id="#s12"` dst. dan nomor `block-num` mengikuti urutan.

## 5. Desain dan Komponen

### Token warna

```css
--blue-900: #0b2557;
--blue-800: #0e2e6e;
--blue-700: #1643a8;
--blue-600: #1e5bd6;
--blue-500: #3b7bf0;
--blue-100: #dbeafe;
--blue-50: #eaf2fe;
--orange-600: #c2570a;
--orange-500: #f97316;
--orange-400: #fb923c;
--orange-100: #ffedd5;
--green-600: #15803d;
--red-600: #dc2626;
--gray-600: #5b6b8c;
--bg: #f4f8ff;
```
