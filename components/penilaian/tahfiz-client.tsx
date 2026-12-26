"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookMarked, Loader2, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  JENIS_SETORAN_OPTIONS,
  SCALE_OPTIONS,
  TAHFIZ_KUALITAS,
  calculateKualitasInteger,
  calculateNilaiAkhir,
  createTahfizInputSchema,
  getPredikat,
  type JenisSetoran,
} from "@/lib/grading";
import type { SurahMaster } from "@/lib/types";

interface SiswaOption {
  id: string;
  nis: string;
  nama: string;
  juz_aktif: number;
}

interface TahfizHistoryItem {
  id: string;
  siswa_id: string;
  jenis: JenisSetoran;
  surah_id: number;
  ayat_mulai: number;
  ayat_akhir: number;
  juz_halaman: string | null;
  nilai_kualitas: number;
  predikat: string;
  catatan: string;
  tanggal: string;
}

interface TahfizClientProps {
  siswaList: SiswaOption[];
  surahList: SurahMaster[];
  activeTahunAjaranId: string | null;
  activeTahunAjaranLabel: string | null;
  initialHistory: TahfizHistoryItem[];
  loadError: string | null;
}

const JENIS_LABEL: Record<JenisSetoran, string> = {
  ziyadah: "Ziyadah",
  murojaah: "Muroja'ah",
  ujian: "Ujian",
};

const JENIS_BADGE: Record<JenisSetoran, string> = {
  ziyadah: "bg-[#FFEDD5] text-[#C2570A]",
  murojaah: "bg-[#EAF2FE] text-[#1E5BD6]",
  ujian: "bg-[#DCFCE7] text-[#15803D]",
};

export function TahfizClient({
  siswaList,
  surahList,
  activeTahunAjaranId,
  activeTahunAjaranLabel,
  initialHistory,
  loadError,
}: TahfizClientProps) {
  const defaultSurah =
    surahList.find((s) => s.id === 78) ?? surahList[0];

  const [selectedSiswaId, setSelectedSiswaId] = useState(
    siswaList[0]?.id ?? ""
  );
  const [jenis, setJenis] = useState<JenisSetoran>("ziyadah");
  const [surahId, setSurahId] = useState<number>(defaultSurah?.id ?? 1);
  const [ayatMulai, setAyatMulai] = useState("1");
  const [ayatAkhir, setAyatAkhir] = useState(
    defaultSurah ? String(Math.min(5, defaultSurah.jumlah_ayat)) : "5"
  );
  const [juzHalaman, setJuzHalaman] = useState(
    defaultSurah ? `Juz ${defaultSurah.juz_awal} • Hal. -` : "Juz 30"
  );
  const [kualitas, setKualitas] = useState<Record<string, number>>({
    kelancaran_fasahah: 3,
    tajwid_makhraj: 3,
    tartil_irama: 3,
  });
  const [catatan, setCatatan] = useState("");
  const [history, setHistory] = useState<TahfizHistoryItem[]>(initialHistory);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(loadError ? { type: "error", text: loadError } : null);

  const surahMap = useMemo(() => {
    const map = new Map<number, SurahMaster>();
    for (const s of surahList) map.set(s.id, s);
    return map;
  }, [surahList]);

  const selectedSurah = surahMap.get(surahId) ?? defaultSurah;

  const qualityScores = TAHFIZ_KUALITAS.map((q) => kualitas[q.key] ?? 3);
  const nilaiAkhir = calculateNilaiAkhir(qualityScores);
  const predikatInfo = getPredikat(nilaiAkhir);
  const kualitasInt = calculateKualitasInteger(qualityScores);

  const studentStats = useMemo(() => {
    const list = history.filter((h) => h.siswa_id === selectedSiswaId);
    const ziyadahSet = new Set<number>();
    const ayatPerSurah = new Map<number, Set<number>>();

    for (const row of list) {
      if (row.jenis === "ziyadah" || row.jenis === "ujian") {
        ziyadahSet.add(row.surah_id);
        const set = ayatPerSurah.get(row.surah_id) ?? new Set<number>();
        for (let a = row.ayat_mulai; a <= row.ayat_akhir; a++) {
          set.add(a);
        }
        ayatPerSurah.set(row.surah_id, set);
      }
    }

    let totalAyat = 0;
    for (const set of ayatPerSurah.values()) {
      totalAyat += set.size;
    }

    return {
      totalSetoran: list.length,
      totalSurah: ziyadahSet.size,
      totalAyat,
      recent: list.slice(0, 8),
    };
  }, [history, selectedSiswaId]);

  function handleSurahChange(newId: number) {
    setSurahId(newId);
    const s = surahMap.get(newId);
    if (s) {
      setAyatMulai("1");
      setAyatAkhir(String(Math.min(5, s.jumlah_ayat)));
      setJuzHalaman(`Juz ${s.juz_awal} • Hal. -`);
    }
    setFieldErrors({});
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setFieldErrors({});

    if (!activeTahunAjaranId) {
      setMessage({
        type: "error",
        text: "Periode tahun ajaran aktif belum tersedia.",
      });
      return;
    }

    const maxAyat = selectedSurah?.jumlah_ayat ?? 286;
    const schema = createTahfizInputSchema(maxAyat);
    const parsed = schema.safeParse({
      siswa_id: selectedSiswaId,
      jenis,
      surah_id: surahId,
      ayat_mulai: ayatMulai,
      ayat_akhir: ayatAkhir,
      juz_halaman: juzHalaman,
      nilai_kualitas: {
        kelancaran_fasahah: kualitas.kelancaran_fasahah,
        tajwid_makhraj: kualitas.tajwid_makhraj,
        tartil_irama: kualitas.tartil_irama,
      },
      catatan,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      setMessage({
        type: "error",
        text: "Mohon periksa kembali isian setoran Tahfiz.",
      });
      return;
    }

    const values = parsed.data;
    const scores = Object.values(values.nilai_kualitas);
    const scoreFinal = calculateNilaiAkhir(scores);
    const pred = getPredikat(scoreFinal);
    const kInt = calculateKualitasInteger(scores);
    const today = new Date().toISOString().slice(0, 10);

    setIsSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: inserted, error } = await supabase
        .from("setoran_tahfiz")
        .insert({
          tahun_ajaran_id: activeTahunAjaranId,
          siswa_id: values.siswa_id,
          jenis: values.jenis,
          surah_id: values.surah_id,
          ayat_mulai: values.ayat_mulai,
          ayat_akhir: values.ayat_akhir,
          juz_halaman: values.juz_halaman,
          nilai_kualitas: kInt,
          predikat: pred.predikat,
          catatan: values.catatan,
          tanggal: today,
          pencatat_id: user?.id ?? null,
        })
        .select(
          "id, siswa_id, jenis, surah_id, ayat_mulai, ayat_akhir, juz_halaman, nilai_kualitas, predikat, catatan, tanggal"
        )
        .single();

      if (error || !inserted) {
        setMessage({
          type: "error",
          text: `Gagal menyimpan setoran Tahfiz: ${error?.message ?? "Error"}`,
        });
        return;
      }

      setHistory((prev) => [
        { ...inserted, jenis: inserted.jenis as JenisSetoran },
        ...prev,
      ]);
      setCatatan("");
      setMessage({
        type: "success",
        text: `Setoran ${JENIS_LABEL[values.jenis]} QS. ${selectedSurah?.nama_latin ?? ""} ayat ${values.ayat_mulai}–${values.ayat_akhir} berhasil disimpan (${pred.label}).`,
      });
    } catch (err) {
      setMessage({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat menyimpan setoran Tahfiz.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="bg-gradient-to-br from-[#C2570A] to-[#F97316] px-5 pb-5 pt-7 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/penilaian"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Penilaian</span>
          </Link>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
            M8 &bull; Tahfiz
          </span>
        </div>
        <h1 className="mt-3 text-xl font-extrabold">
          Setoran Tahfidzul Qur&apos;an
        </h1>
        <p className="mt-0.5 text-xs text-white/90">
          {activeTahunAjaranLabel ?? "Periode aktif belum diatur"} &bull;
          Ziyadah, Muroja&apos;ah &amp; Ujian
        </p>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Ringkasan Hafalan Siswa */}
        {selectedSiswaId ? (
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-[#FED7AA] bg-white p-3 text-center shadow-sm">
              <span className="block text-xl font-extrabold text-[#C2570A]">
                {studentStats.totalSurah}
              </span>
              <span className="mt-0.5 block text-[10px] font-semibold text-[#5B6B8C]">
                Surah
              </span>
            </div>
            <div className="rounded-2xl border border-[#FED7AA] bg-white p-3 text-center shadow-sm">
              <span className="block text-xl font-extrabold text-[#C2570A]">
                {studentStats.totalAyat}
              </span>
              <span className="mt-0.5 block text-[10px] font-semibold text-[#5B6B8C]">
                Total Ayat
              </span>
            </div>
            <div className="rounded-2xl border border-[#DBEAFE] bg-white p-3 text-center shadow-sm">
              <span className="block text-xl font-extrabold text-[#1E5BD6]">
                {studentStats.totalSetoran}
              </span>
              <span className="mt-0.5 block text-[10px] font-semibold text-[#5B6B8C]">
                Setoran
              </span>
            </div>
          </div>
        ) : null}

        {message ? (
          <div
            role={message.type === "error" ? "alert" : "status"}
            className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
              message.type === "error"
                ? "border-[#DC2626]/20 bg-[#FEF2F2] text-[#DC2626]"
                : "border-[#15803D]/20 bg-[#F0FDF4] text-[#15803D]"
            }`}
          >
            {message.text}
          </div>
        ) : null}

        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <section className="space-y-3 rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
            {/* Pilih Siswa */}
            <div>
              <label
                htmlFor="tahfiz-siswa"
                className="mb-1 block text-xs font-bold text-[#0B2557]"
              >
                Pilih Siswa
              </label>
              <select
                id="tahfiz-siswa"
                value={selectedSiswaId}
                onChange={(e) => {
                  setSelectedSiswaId(e.target.value);
                  setMessage(null);
                }}
                className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm font-semibold text-[#0B2557] focus:border-[#F97316] focus:bg-white focus:outline-none"
              >
                {siswaList.length === 0 ? (
                  <option value="">Belum ada data siswa</option>
                ) : (
                  siswaList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} (NIS {s.nis} &bull; Juz {s.juz_aktif})
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Jenis Setoran */}
            <div>
              <span className="mb-1.5 block text-xs font-bold text-[#0B2557]">
                Jenis Setoran
              </span>
              <div className="grid grid-cols-3 gap-2">
                {JENIS_SETORAN_OPTIONS.map((opt) => {
                  const active = jenis === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setJenis(opt.value)}
                      className={`flex min-h-[42px] items-center justify-center rounded-xl border text-xs font-bold transition-all ${
                        active
                          ? "border-[#F97316] bg-[#F97316] text-white shadow-sm"
                          : "border-[#DBEAFE] bg-[#F4F8FF] text-[#5B6B8C] hover:border-[#F97316]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Surah */}
            <div>
              <label
                htmlFor="tahfiz-surah"
                className="mb-1 block text-xs font-bold text-[#0B2557]"
              >
                Surah Al-Qur&apos;an
              </label>
              <select
                id="tahfiz-surah"
                value={surahId}
                onChange={(e) => handleSurahChange(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#F97316] focus:bg-white focus:outline-none"
              >
                {surahList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}. {s.nama_latin} ({s.jumlah_ayat} ayat)
                  </option>
                ))}
              </select>

              {selectedSurah ? (
                <div className="mt-2 flex items-center justify-between rounded-xl bg-[#FFF7ED] px-3.5 py-2.5 ring-1 ring-[#FED7AA]">
                  <div>
                    <span className="block text-xs font-bold text-[#0B2557]">
                      QS. {selectedSurah.nama_latin}
                    </span>
                    <span className="block text-[11px] text-[#5B6B8C]">
                      {selectedSurah.jumlah_ayat} ayat &bull; Juz awal{" "}
                      {selectedSurah.juz_awal}
                    </span>
                  </div>
                  <span
                    dir="rtl"
                    className="font-arabic text-2xl leading-none text-[#C2570A]"
                  >
                    {selectedSurah.nama_arab}
                  </span>
                </div>
              ) : null}
            </div>

            {/* Ayat Mulai, Akhir, Juz/Halaman */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#0B2557]">
                  Ayat Mulai
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedSurah?.jumlah_ayat ?? 286}
                  value={ayatMulai}
                  onChange={(e) => setAyatMulai(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm font-semibold text-[#0B2557] focus:border-[#F97316] focus:bg-white focus:outline-none"
                />
                {fieldErrors.ayat_mulai ? (
                  <p className="mt-1 text-[10px] text-[#DC2626]">
                    {fieldErrors.ayat_mulai}
                  </p>
                ) : null}
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#0B2557]">
                  Ayat Akhir
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedSurah?.jumlah_ayat ?? 286}
                  value={ayatAkhir}
                  onChange={(e) => setAyatAkhir(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm font-semibold text-[#0B2557] focus:border-[#F97316] focus:bg-white focus:outline-none"
                />
                {fieldErrors.ayat_akhir ? (
                  <p className="mt-1 text-[10px] text-[#DC2626]">
                    {fieldErrors.ayat_akhir}
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-[#0B2557]">
                Juz / Halaman Mushaf
              </label>
              <input
                type="text"
                value={juzHalaman}
                onChange={(e) => setJuzHalaman(e.target.value)}
                placeholder="Contoh: Juz 30 • Hal. 582"
                className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-xs font-semibold text-[#0B2557] focus:border-[#F97316] focus:bg-white focus:outline-none"
              />
              {fieldErrors.juz_halaman ? (
                <p className="mt-1 text-[10px] text-[#DC2626]">
                  {fieldErrors.juz_halaman}
                </p>
              ) : null}
            </div>
          </section>

          {/* Nilai Kualitas */}
          <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#5B6B8C]">
              Kualitas Setoran (Skala 1–4)
            </h2>

            <div className="mt-3 space-y-3.5">
              {TAHFIZ_KUALITAS.map((item) => {
                const current = kualitas[item.key];
                return (
                  <div key={item.key}>
                    <p className="mb-1.5 text-xs font-semibold text-[#0B2557]">
                      {item.label}
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {SCALE_OPTIONS.map((opt) => {
                        const active = current === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setKualitas((prev) => ({
                                ...prev,
                                [item.key]: opt.value,
                              }))
                            }
                            className={`flex min-h-[42px] items-center justify-center rounded-xl border text-sm font-extrabold transition-all active:scale-95 ${
                              active
                                ? "border-[#F97316] bg-[#F97316] text-white shadow-sm"
                                : "border-[#DBEAFE] bg-[#F4F8FF] text-[#0B2557] hover:border-[#F97316]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Predikat Otomatis */}
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#FED7AA] bg-[#FFF7ED] px-3.5 py-3">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#5B6B8C]">
                  Skor / Kualitas
                </span>
                <span className="text-2xl font-extrabold text-[#0B2557]">
                  {nilaiAkhir}
                  <span className="ml-1.5 text-xs font-semibold text-[#5B6B8C]">
                    (Lv {kualitasInt}/4)
                  </span>
                </span>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${predikatInfo.badgeClass}`}
              >
                {predikatInfo.label}
              </span>
            </div>

            {/* Catatan Wajib */}
            <div className="mt-4">
              <label
                htmlFor="tahfiz-catatan"
                className="mb-1 block text-xs font-bold text-[#0B2557]"
              >
                Catatan Setoran <span className="text-[#DC2626]">*</span>
              </label>
              <textarea
                id="tahfiz-catatan"
                rows={3}
                value={catatan}
                onChange={(e) => {
                  setCatatan(e.target.value);
                  if (fieldErrors.catatan) {
                    setFieldErrors((prev) => ({ ...prev, catatan: "" }));
                  }
                }}
                placeholder="Wajib isi minimal 1 kalimat, misal: Lancar, ulangi sambungan ayat 3 ke 4."
                className="w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 py-2.5 text-xs leading-relaxed text-[#0B2557] placeholder:text-[#5B6B8C]/70 focus:border-[#F97316] focus:bg-white focus:outline-none"
              />
              {fieldErrors.catatan ? (
                <p className="mt-1 text-[11px] text-[#DC2626]">
                  {fieldErrors.catatan}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={isSaving || !selectedSiswaId}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#EA660C] active:scale-[0.99] disabled:opacity-70"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan Setoran...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Simpan Setoran Tahfiz</span>
                </>
              )}
            </button>
          </section>
        </form>

        {/* Riwayat Setoran Terbaru */}
        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-[#F97316]" />
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#0B2557]">
              Riwayat Setoran Terbaru
            </h2>
          </div>

          {studentStats.recent.length === 0 ? (
            <p className="mt-3 text-xs text-[#5B6B8C]">
              Belum ada riwayat setoran Tahfiz untuk siswa ini.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {studentStats.recent.map((item) => {
                const s = surahMap.get(item.surah_id);
                const pred = getPredikat(item.nilai_kualitas * 25);
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${JENIS_BADGE[item.jenis]}`}
                        >
                          {JENIS_LABEL[item.jenis]}
                        </span>
                        <span className="text-xs font-bold text-[#0B2557]">
                          QS. {s?.nama_latin ?? item.surah_id} :{" "}
                          {item.ayat_mulai}–{item.ayat_akhir}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${pred.badgeClass}`}
                      >
                        {item.predikat}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#5B6B8C]">
                      {item.catatan}
                    </p>
                    <span className="mt-1 block text-[10px] text-[#5B6B8C]/80">
                      {item.tanggal}
                      {item.juz_halaman ? ` • ${item.juz_halaman}` : ""}
                    </span>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
