import { z } from "zod";

export type Predikat = "Mumtaz" | "Jayyid Jiddan" | "Jayyid" | "Maqbul";
export type GradeLetter = "A" | "B+" | "B" | "C";
export type StatusLevel = "Lulus" | "Dalam Proses" | "Belum";
export type JenisSetoran = "ziyadah" | "murojaah" | "ujian";

export interface PredikatInfo {
  predikat: Predikat;
  grade: GradeLetter;
  label: string;
  badgeClass: string;
}

export const FKQ_PASS_THRESHOLD = 75;

export const SCALE_OPTIONS = [
  { value: 1, label: "1", desc: "Perlu Bimbingan" },
  { value: 2, label: "2", desc: "Perlu Perbaikan" },
  { value: 3, label: "3", desc: "Baik" },
  { value: 4, label: "4", desc: "Sangat Baik" },
] as const;

export const FKQ_LEVELS = [
  {
    level: 1,
    title: "Level 1",
    materi: "Pengenalan nama huruf hijaiyah (bentuk & nama)",
    komponen: [
      { key: "bentuk_huruf", label: "Mengenal bentuk huruf" },
      { key: "nama_huruf", label: "Ketepatan nama huruf" },
      { key: "kelancaran", label: "Kelancaran & ketertiban" },
    ],
  },
  {
    level: 2,
    title: "Level 2",
    materi: "Bunyi huruf & harakat dasar (fathah, kasrah, dammah)",
    komponen: [
      { key: "bunyi_huruf", label: "Ketepatan bunyi huruf" },
      { key: "harakat_dasar", label: "Penguasaan harakat dasar" },
      { key: "kelancaran", label: "Kelancaran sambung bunyi" },
    ],
  },
  {
    level: 3,
    title: "Level 3",
    materi: "Sukun, tasydid, dan tanwin",
    komponen: [
      { key: "sukun", label: "Ketepatan bacaan sukun" },
      { key: "tasydid", label: "Penekanan tasydid" },
      { key: "tanwin", label: "Ketepatan tanwin" },
    ],
  },
  {
    level: 4,
    title: "Level 4",
    materi: "Mad Thabi'i (huruf mad & panjang–pendek)",
    komponen: [
      { key: "huruf_mad", label: "Pengenalan huruf mad" },
      { key: "panjang_pendek", label: "Konsistensi panjang 2 harakat" },
      { key: "kelancaran", label: "Kelancaran bacaan kata" },
    ],
  },
  {
    level: 5,
    title: "Level 5",
    materi:
      "Mad Far'i serta hukum nun sukun/tanwin & mim sukun (Izhar, Ikhfa, Idgham, Iqlab)",
    komponen: [
      { key: "mad_fari", label: "Mad Far'i" },
      { key: "nun_sukun_tanwin", label: "Hukum nun sukun / tanwin" },
      { key: "mim_sukun", label: "Hukum mim sukun" },
    ],
  },
  {
    level: 6,
    title: "Level 6",
    materi:
      "Bacaan ayat: qalqalah, ghunnah, tafkhim–tarqiq, waqaf–ibtida', tartil",
    komponen: [
      { key: "qalqalah_ghunnah", label: "Qalqalah & ghunnah" },
      { key: "tafkhim_tarqiq", label: "Tafkhim & tarqiq" },
      { key: "waqaf_tartil", label: "Waqaf–ibtida' & tartil" },
    ],
  },
] as const;

export const TAHSIN_RUBRIK = [
  { key: "makharijul_huruf", label: "Makharijul Huruf" },
  { key: "sifat_tafkhim_tarqiq", label: "Sifat / Tafkhim–Tarqiq" },
  { key: "mad_thabii_fari", label: "Mad Thabi'i & Mad Far'i" },
  { key: "nun_mim_qalqalah_ghunnah", label: "Nun/Mim sukun, qalqalah, ghunnah" },
  { key: "kelancaran_waqaf_tartil", label: "Kelancaran, waqaf–ibtida', tartil" },
] as const;

export const TAHFIZ_KUALITAS = [
  { key: "kelancaran_fasahah", label: "Kelancaran / Fasahah" },
  { key: "tajwid_makhraj", label: "Tajwid & Makhraj" },
  { key: "tartil_irama", label: "Tartil & Irama" },
] as const;

export const JENIS_SETORAN_OPTIONS: Array<{
  value: JenisSetoran;
  label: string;
}> = [
  { value: "ziyadah", label: "Ziyadah" },
  { value: "murojaah", label: "Muroja'ah" },
  { value: "ujian", label: "Ujian" },
];

/**
 * Menghitung nilai akhir (rentang efektif 25–100) dari daftar skor skala 1–4.
 * Rumus: rata-rata * 25, dibulatkan ke 2 angka desimal (aman untuk NUMERIC(5,2)).
 */
export function calculateNilaiAkhir(scores: number[]): number {
  if (scores.length === 0) return 0;
  const total = scores.reduce((sum, val) => sum + Math.round(val), 0);
  const raw = (total * 2500) / scores.length;
  return Math.round(raw) / 100;
}

/**
 * Menghitung predikat sesuai aturan PRD & AGENTS.md:
 * - >= 85 : Mumtaz (A)
 * - 75–84 : Jayyid Jiddan (B+)
 * - 65–74 : Jayyid (B)
 * - < 65  : Maqbul (C)
 */
export function getPredikat(nilaiAkhir: number): PredikatInfo {
  if (nilaiAkhir >= 85) {
    return {
      predikat: "Mumtaz",
      grade: "A",
      label: "Mumtaz (A)",
      badgeClass: "bg-[#DCFCE7] text-[#15803D]",
    };
  }
  if (nilaiAkhir >= 75) {
    return {
      predikat: "Jayyid Jiddan",
      grade: "B+",
      label: "Jayyid Jiddan (B+)",
      badgeClass: "bg-[#EAF2FE] text-[#1E5BD6]",
    };
  }
  if (nilaiAkhir >= 65) {
    return {
      predikat: "Jayyid",
      grade: "B",
      label: "Jayyid (B)",
      badgeClass: "bg-[#FFEDD5] text-[#C2570A]",
    };
  }
  return {
    predikat: "Maqbul",
    grade: "C",
    label: "Maqbul (C)",
    badgeClass: "bg-[#FEE2E2] text-[#DC2626]",
  };
}

/**
 * Menentukan status kelulusan level FKQ (naik level bila >= 75).
 */
export function getFkqStatusLevel(
  nilaiAkhir: number,
  hasInput: boolean
): StatusLevel {
  if (!hasInput) return "Belum";
  return nilaiAkhir >= FKQ_PASS_THRESHOLD ? "Lulus" : "Dalam Proses";
}

/**
 * Membulatkan rata-rata skor kualitas ke integer 1–4 untuk kolom `nilai_kualitas`.
 */
export function calculateKualitasInteger(scores: number[]): number {
  if (scores.length === 0) return 1;
  const avg = scores.reduce((sum, val) => sum + Math.round(val), 0) / scores.length;
  return Math.max(1, Math.min(4, Math.round(avg)));
}

// =============================================================================
// SKEMA VALIDASI ZOD (hanya integer 1–4 untuk komponen nilai, tanpa float bebas)
// =============================================================================

const skalaIntSchema = z
  .number()
  .int("Nilai komponen harus bilangan bulat 1–4.")
  .min(1, "Skor minimal 1.")
  .max(4, "Skor maksimal 4.");

export const fkqInputSchema = z.object({
  siswa_id: z.string().uuid("Pilih siswa terlebih dahulu."),
  level: z.number().int().min(1).max(6),
  nilai_komponen: z.record(z.string(), skalaIntSchema).refine(
    (obj) => Object.keys(obj).length >= 1,
    "Isi minimal 1 komponen nilai."
  ),
  catatan: z.string().trim().max(500, "Catatan maksimal 500 karakter.").optional(),
});

export function createTahsinInputSchema(maxAyat: number) {
  return z
    .object({
      siswa_id: z.string().uuid("Pilih siswa terlebih dahulu."),
      surah_id: z.number().int().min(1, "Pilih surah terlebih dahulu.").max(114),
      ayat_mulai: z.coerce
        .number()
        .int("Ayat mulai harus bilangan bulat.")
        .min(1, "Ayat mulai minimal 1."),
      ayat_akhir: z.coerce
        .number()
        .int("Ayat akhir harus bilangan bulat.")
        .min(1, "Ayat akhir minimal 1."),
      juz: z.coerce
        .number()
        .int("Juz harus bilangan bulat.")
        .min(1, "Juz minimal 1.")
        .max(30, "Juz maksimal 30."),
      nilai_rubrik: z.object({
        makharijul_huruf: skalaIntSchema,
        sifat_tafkhim_tarqiq: skalaIntSchema,
        mad_thabii_fari: skalaIntSchema,
        nun_mim_qalqalah_ghunnah: skalaIntSchema,
        kelancaran_waqaf_tartil: skalaIntSchema,
      }),
      umpan_balik: z
        .string()
        .trim()
        .min(5, "Umpan balik wajib diisi minimal 1 kalimat ringkas.")
        .max(600, "Umpan balik maksimal 600 karakter."),
    })
    .refine((data) => data.ayat_mulai <= data.ayat_akhir, {
      path: ["ayat_akhir"],
      message: "Ayat akhir harus lebih besar atau sama dengan ayat mulai.",
    })
    .refine((data) => data.ayat_akhir <= maxAyat, {
      path: ["ayat_akhir"],
      message: `Ayat akhir tidak boleh melebihi jumlah ayat surah (${maxAyat}).`,
    });
}

export function createTahfizInputSchema(maxAyat: number) {
  return z
    .object({
      siswa_id: z.string().uuid("Pilih siswa terlebih dahulu."),
      jenis: z.enum(["ziyadah", "murojaah", "ujian"]),
      surah_id: z.number().int().min(1, "Pilih surah terlebih dahulu.").max(114),
      ayat_mulai: z.coerce
        .number()
        .int("Ayat mulai harus bilangan bulat.")
        .min(1, "Ayat mulai minimal 1."),
      ayat_akhir: z.coerce
        .number()
        .int("Ayat akhir harus bilangan bulat.")
        .min(1, "Ayat akhir minimal 1."),
      juz_halaman: z
        .string()
        .trim()
        .min(1, "Juz / halaman mushaf wajib diisi.")
        .max(60, "Maksimal 60 karakter."),
      nilai_kualitas: z.object({
        kelancaran_fasahah: skalaIntSchema,
        tajwid_makhraj: skalaIntSchema,
        tartil_irama: skalaIntSchema,
      }),
      catatan: z
        .string()
        .trim()
        .min(5, "Catatan setoran wajib diisi minimal 1 kalimat ringkas.")
        .max(600, "Catatan maksimal 600 karakter."),
    })
    .refine((data) => data.ayat_mulai <= data.ayat_akhir, {
      path: ["ayat_akhir"],
      message: "Ayat akhir harus lebih besar atau sama dengan ayat mulai.",
    })
    .refine((data) => data.ayat_akhir <= maxAyat, {
      path: ["ayat_akhir"],
      message: `Ayat akhir tidak boleh melebihi jumlah ayat surah (${maxAyat}).`,
    });
}
