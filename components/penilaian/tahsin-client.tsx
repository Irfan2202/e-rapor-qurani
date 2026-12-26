"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpenCheck, Loader2, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  SCALE_OPTIONS,
  TAHSIN_RUBRIK,
  calculateNilaiAkhir,
  createTahsinInputSchema,
  getPredikat,
} from "@/lib/grading";
import type { SurahMaster } from "@/lib/types";

interface SiswaOption {
  id: string;
  nis: string;
  nama: string;
}

interface TahsinHistoryItem {
  id: string;
  siswa_id: string;
  surah_id: number;
  ayat_mulai: number;
  ayat_akhir: number;
  juz: number | null;
  nilai_akhir: number;
  predikat: string | null;
  umpan_balik: string;
  tanggal: string;
}

interface TahsinClientProps {
  siswaList: SiswaOption[];
  surahList: SurahMaster[];
  activeTahunAjaranId: string | null;
  activeTahunAjaranLabel: string | null;
  initialHistory: TahsinHistoryItem[];
  loadError: string | null;
}

export function TahsinClient({
  siswaList,
  surahList,
  activeTahunAjaranId,
  activeTahunAjaranLabel,
  initialHistory,
  loadError,
}: TahsinClientProps) {
  const defaultSurah = surahList[0];

  const [selectedSiswaId, setSelectedSiswaId] = useState(
    siswaList[0]?.id ?? ""
  );
  const [surahId, setSurahId] = useState<number>(defaultSurah?.id ?? 1);
  const [ayatMulai, setAyatMulai] = useState("1");
  const [ayatAkhir, setAyatAkhir] = useState(
    defaultSurah ? String(Math.min(7, defaultSurah.jumlah_ayat)) : "7"
  );
  const [juz, setJuz] = useState(
    defaultSurah ? String(defaultSurah.juz_awal) : "1"
  );
  const [rubrik, setRubrik] = useState<Record<string, number>>({
    makharijul_huruf: 3,
    sifat_tafkhim_tarqiq: 3,
    mad_thabii_fari: 3,
    nun_mim_qalqalah_ghunnah: 3,
    kelancaran_waqaf_tartil: 3,
  });
  const [umpanBalik, setUmpanBalik] = useState("");
  const [history, setHistory] = useState<TahsinHistoryItem[]>(initialHistory);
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

  const nilaiAkhir = calculateNilaiAkhir(
    TAHSIN_RUBRIK.map((r) => rubrik[r.key] ?? 3)
  );
  const predikatInfo = getPredikat(nilaiAkhir);

  const studentHistory = useMemo(
    () =>
      history
        .filter((h) => h.siswa_id === selectedSiswaId)
        .slice(0, 8),
    [history, selectedSiswaId]
  );

  function handleSurahChange(newId: number) {
    setSurahId(newId);
    const s = surahMap.get(newId);
    if (s) {
      setAyatMulai("1");
      setAyatAkhir(String(Math.min(7, s.jumlah_ayat)));
      setJuz(String(s.juz_awal));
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
    const schema = createTahsinInputSchema(maxAyat);
    const parsed = schema.safeParse({
      siswa_id: selectedSiswaId,
      surah_id: surahId,
      ayat_mulai: ayatMulai,
      ayat_akhir: ayatAkhir,
      juz,
      nilai_rubrik: {
        makharijul_huruf: rubrik.makharijul_huruf,
        sifat_tafkhim_tarqiq: rubrik.sifat_tafkhim_tarqiq,
        mad_thabii_fari: rubrik.mad_thabii_fari,
        nun_mim_qalqalah_ghunnah: rubrik.nun_mim_qalqalah_ghunnah,
        kelancaran_waqaf_tartil: rubrik.kelancaran_waqaf_tartil,
      },
      umpan_balik: umpanBalik,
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
        text: "Mohon periksa kembali isian penilaian Tahsin.",
      });
      return;
    }

    const values = parsed.data;
    const score = calculateNilaiAkhir(Object.values(values.nilai_rubrik));
    const pred = getPredikat(score);
    const today = new Date().toISOString().slice(0, 10);

    setIsSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: inserted, error } = await supabase
        .from("nilai_tahsin")
        .insert({
          tahun_ajaran_id: activeTahunAjaranId,
          siswa_id: values.siswa_id,
          surah_id: values.surah_id,
          ayat_mulai: values.ayat_mulai,
          ayat_akhir: values.ayat_akhir,
          juz: values.juz,
          nilai_rubrik: values.nilai_rubrik,
          nilai_akhir: score,
          predikat: pred.predikat,
          umpan_balik: values.umpan_balik,
          tanggal: today,
          pencatat_id: user?.id ?? null,
        })
        .select(
          "id, siswa_id, surah_id, ayat_mulai, ayat_akhir, juz, nilai_akhir, predikat, umpan_balik, tanggal"
        )
        .single();

      if (error || !inserted) {
        setMessage({
          type: "error",
          text: `Gagal menyimpan nilai Tahsin: ${error?.message ?? "Error"}`,
        });
        return;
      }

      setHistory((prev) => [
        { ...inserted, nilai_akhir: Number(inserted.nilai_akhir) },
        ...prev,
      ]);
      setUmpanBalik("");
      setMessage({
        type: "success",
        text: `Nilai Tahsin QS. ${selectedSurah?.nama_latin ?? ""} ayat ${values.ayat_mulai}–${values.ayat_akhir} berhasil disimpan (${score} • ${pred.label}).`,
      });
    } catch (err) {
      setMessage({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat menyimpan nilai Tahsin.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="bg-[#1E5BD6] px-5 pb-5 pt-7 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/penilaian"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Penilaian</span>
          </Link>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
            M7 &bull; Tahsin
          </span>
        </div>
        <h1 className="mt-3 text-xl font-extrabold">
          Penilaian Tahsin Qur&apos;an
        </h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          {activeTahunAjaranLabel ?? "Periode aktif belum diatur"} &bull;
          Tervalidasi 114 surah Al-Qur&apos;an
        </p>
      </header>

      <div className="space-y-4 px-4 pt-4">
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
          {/* Pilih Siswa & Surah */}
          <section className="space-y-3 rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
            <div>
              <label
                htmlFor="tahsin-siswa"
                className="mb-1 block text-xs font-bold text-[#0B2557]"
              >
                Pilih Siswa
              </label>
              <select
                id="tahsin-siswa"
                value={selectedSiswaId}
                onChange={(e) => {
                  setSelectedSiswaId(e.target.value);
                  setMessage(null);
                }}
                className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm font-semibold text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
              >
                {siswaList.length === 0 ? (
                  <option value="">Belum ada data siswa</option>
                ) : (
                  siswaList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} (NIS {s.nis})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="tahsin-surah"
                className="mb-1 block text-xs font-bold text-[#0B2557]"
              >
                Surah Al-Qur&apos;an
              </label>
              <select
                id="tahsin-surah"
                value={surahId}
                onChange={(e) => handleSurahChange(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
              >
                {surahList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}. {s.nama_latin} ({s.jumlah_ayat} ayat)
                  </option>
                ))}
              </select>

              {selectedSurah ? (
                <div className="mt-2 flex items-center justify-between rounded-xl bg-[#EAF2FE] px-3.5 py-2.5">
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
                    className="font-arabic text-2xl leading-none text-[#0E2E6E]"
                  >
                    {selectedSurah.nama_arab}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-3 gap-2">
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
                  className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm font-semibold text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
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
                  className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm font-semibold text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                />
                {fieldErrors.ayat_akhir ? (
                  <p className="mt-1 text-[10px] text-[#DC2626]">
                    {fieldErrors.ayat_akhir}
                  </p>
                ) : null}
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#0B2557]">
                  Juz
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={juz}
                  onChange={(e) => setJuz(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm font-semibold text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* 5 Rubrik Tahsin */}
          <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#5B6B8C]">
              Rubrik Penilaian (Skala 1–4)
            </h2>

            <div className="mt-3 space-y-3.5">
              {TAHSIN_RUBRIK.map((item) => {
                const current = rubrik[item.key];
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
                              setRubrik((prev) => ({
                                ...prev,
                                [item.key]: opt.value,
                              }))
                            }
                            className={`flex min-h-[42px] items-center justify-center rounded-xl border text-sm font-extrabold transition-all active:scale-95 ${
                              active
                                ? "border-[#1E5BD6] bg-[#1E5BD6] text-white shadow-sm"
                                : "border-[#DBEAFE] bg-[#F4F8FF] text-[#0B2557] hover:border-[#3B7BF0]"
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

            {/* Skor Otomatis */}
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3.5 py-3">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#5B6B8C]">
                  Nilai Akhir
                </span>
                <span className="text-2xl font-extrabold text-[#0B2557]">
                  {nilaiAkhir}
                </span>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${predikatInfo.badgeClass}`}
              >
                {predikatInfo.label}
              </span>
            </div>

            {/* Umpan Balik Wajib */}
            <div className="mt-4">
              <label
                htmlFor="tahsin-umpan-balik"
                className="mb-1 block text-xs font-bold text-[#0B2557]"
              >
                Umpan Balik Kualitatif <span className="text-[#DC2626]">*</span>
              </label>
              <textarea
                id="tahsin-umpan-balik"
                rows={3}
                value={umpanBalik}
                onChange={(e) => {
                  setUmpanBalik(e.target.value);
                  if (fieldErrors.umpan_balik) {
                    setFieldErrors((prev) => ({ ...prev, umpan_balik: "" }));
                  }
                }}
                placeholder="Wajib isi minimal 1 kalimat, misal: Perhatikan ghunnah pada ayat 4 dan mad thabi'i di akhir ayat 6."
                className="w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 py-2.5 text-xs leading-relaxed text-[#0B2557] placeholder:text-[#5B6B8C]/70 focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
              />
              {fieldErrors.umpan_balik ? (
                <p className="mt-1 text-[11px] text-[#DC2626]">
                  {fieldErrors.umpan_balik}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={isSaving || !selectedSiswaId}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1E5BD6] px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1643A8] active:scale-[0.99] disabled:opacity-70"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan Nilai Tahsin...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Simpan Nilai Tahsin</span>
                </>
              )}
            </button>
          </section>
        </form>

        {/* Riwayat Penilaian Terbaru */}
        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-4 w-4 text-[#1E5BD6]" />
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#0B2557]">
              Riwayat Tahsin Terbaru
            </h2>
          </div>

          {studentHistory.length === 0 ? (
            <p className="mt-3 text-xs text-[#5B6B8C]">
              Belum ada riwayat penilaian Tahsin untuk siswa ini.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {studentHistory.map((item) => {
                const s = surahMap.get(item.surah_id);
                const pred = getPredikat(Number(item.nilai_akhir));
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0B2557]">
                        QS. {s?.nama_latin ?? item.surah_id} :{" "}
                        {item.ayat_mulai}–{item.ayat_akhir}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${pred.badgeClass}`}
                      >
                        {item.nilai_akhir} &bull; {item.predikat ?? pred.predikat}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#5B6B8C]">
                      {item.umpan_balik}
                    </p>
                    <span className="mt-1 block text-[10px] text-[#5B6B8C]/80">
                      {item.tanggal}
                      {item.juz ? ` • Juz ${item.juz}` : ""}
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
