"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Printer } from "lucide-react";
import { FKQ_LEVELS, getPredikat, type StatusLevel } from "@/lib/grading";
import type { SurahMaster, TahunAjaran } from "@/lib/types";

export interface RaporSiswaItem {
  id: string;
  nis: string;
  nama: string;
  nama_wali: string | null;
  wa_wali: string | null;
  level_fkq: number;
  juz_aktif: number;
  kelas_names: string[];
}

export interface RaporFkqRow {
  tahun_ajaran_id: string;
  siswa_id: string;
  level: number;
  nilai_akhir: number;
  predikat: string;
  status_level: StatusLevel;
}

export interface RaporTahsinRow {
  tahun_ajaran_id: string;
  siswa_id: string;
  surah_id: number;
  ayat_mulai: number;
  ayat_akhir: number;
  nilai_akhir: number;
  predikat: string | null;
  umpan_balik: string;
  tanggal: string;
}

export interface RaporTahfizRow {
  tahun_ajaran_id: string;
  siswa_id: string;
  jenis: string;
  surah_id: number;
  ayat_mulai: number;
  ayat_akhir: number;
  juz_halaman: string | null;
  nilai_kualitas: number;
  predikat: string;
  catatan: string;
  tanggal: string;
}

export interface RaporKehadiranRow {
  tahun_ajaran_id: string;
  siswa_id: string;
  status: "H" | "I" | "S" | "A";
}

interface RaporClientProps {
  tahunAjaranList: TahunAjaran[];
  siswaList: RaporSiswaItem[];
  surahList: SurahMaster[];
  fkqRows: RaporFkqRow[];
  tahsinRows: RaporTahsinRow[];
  tahfizRows: RaporTahfizRow[];
  kehadiranRows: RaporKehadiranRow[];
  loadError: string | null;
}

export function RaporClient({
  tahunAjaranList,
  siswaList,
  surahList,
  fkqRows,
  tahsinRows,
  tahfizRows,
  kehadiranRows,
  loadError,
}: RaporClientProps) {
  const defaultTa =
    tahunAjaranList.find((t) => t.is_active) ?? tahunAjaranList[0];

  const [selectedTaId, setSelectedTaId] = useState(defaultTa?.id ?? "");
  const [selectedSiswaId, setSelectedSiswaId] = useState(
    siswaList[0]?.id ?? ""
  );

  const surahMap = useMemo(() => {
    const map = new Map<number, SurahMaster>();
    for (const s of surahList) map.set(s.id, s);
    return map;
  }, [surahList]);

  const selectedTa =
    tahunAjaranList.find((t) => t.id === selectedTaId) ?? null;
  const selectedSiswa =
    siswaList.find((s) => s.id === selectedSiswaId) ?? null;

  const report = useMemo(() => {
    if (!selectedSiswaId || !selectedTaId) {
      return null;
    }

    // A. FKQ 6 Level
    const fkqLevels = FKQ_LEVELS.map((def) => {
      const rec = fkqRows.find(
        (r) =>
          r.siswa_id === selectedSiswaId &&
          r.tahun_ajaran_id === selectedTaId &&
          r.level === def.level
      );
      return {
        level: def.level,
        title: def.title,
        materi: def.materi,
        nilai: rec ? Number(rec.nilai_akhir) : null,
        predikat: rec ? rec.predikat : "-",
        status: rec ? rec.status_level : ("Belum" as StatusLevel),
      };
    });

    // B. Tahsin
    const studentTahsin = tahsinRows.filter(
      (r) =>
        r.siswa_id === selectedSiswaId && r.tahun_ajaran_id === selectedTaId
    );
    const avgTahsin =
      studentTahsin.length > 0
        ? Math.round(
            (studentTahsin.reduce((sum, r) => sum + Number(r.nilai_akhir), 0) /
              studentTahsin.length) *
              100
          ) / 100
        : null;
    const latestTahsin = studentTahsin[0] ?? null;

    // C. Tahfiz
    const studentTahfiz = tahfizRows.filter(
      (r) =>
        r.siswa_id === selectedSiswaId && r.tahun_ajaran_id === selectedTaId
    );
    const surahSet = new Set<number>();
    const ayatPerSurah = new Map<number, Set<number>>();
    for (const row of studentTahfiz) {
      if (row.jenis === "ziyadah" || row.jenis === "ujian") {
        surahSet.add(row.surah_id);
        const set = ayatPerSurah.get(row.surah_id) ?? new Set<number>();
        for (let a = row.ayat_mulai; a <= row.ayat_akhir; a++) set.add(a);
        ayatPerSurah.set(row.surah_id, set);
      }
    }
    let totalAyat = 0;
    for (const set of ayatPerSurah.values()) totalAyat += set.size;
    const latestTahfiz = studentTahfiz[0] ?? null;

    // D. Kehadiran
    const studentAbsen = kehadiranRows.filter(
      (r) =>
        r.siswa_id === selectedSiswaId && r.tahun_ajaran_id === selectedTaId
    );
    const H = studentAbsen.filter((r) => r.status === "H").length;
    const I = studentAbsen.filter((r) => r.status === "I").length;
    const S = studentAbsen.filter((r) => r.status === "S").length;
    const A = studentAbsen.filter((r) => r.status === "A").length;
    const totalAbsen = studentAbsen.length;
    const pctH = totalAbsen > 0 ? Math.round((H / totalAbsen) * 100) : null;

    return {
      fkqLevels,
      studentTahsin,
      avgTahsin,
      latestTahsin,
      studentTahfiz,
      totalSurah: surahSet.size,
      totalAyat,
      latestTahfiz,
      absen: { H, I, S, A, total: totalAbsen, pctH },
    };
  }, [
    selectedSiswaId,
    selectedTaId,
    fkqRows,
    tahsinRows,
    tahfizRows,
    kehadiranRows,
  ]);

  const waHref = useMemo(() => {
    if (!selectedSiswa?.wa_wali || !report) return null;
    const phone = selectedSiswa.wa_wali.replace(/[^\d]/g, "");
    if (!phone) return null;
    const normalizedPhone = phone.startsWith("0")
      ? `62${phone.slice(1)}`
      : phone;
    const lines = [
      `Assalamu'alaikum Wr. Wb.`,
      `Ringkasan Rapor Qur'ani — PKBM Sekolah Imam Malik Bandung`,
      `Nama: ${selectedSiswa.nama} (NIS ${selectedSiswa.nis})`,
      `Periode: ${selectedTa ? `${selectedTa.nama} (${selectedTa.semester})` : "-"}`,
      `Kehadiran: ${report.absen.pctH !== null ? `${report.absen.pctH}%` : "-"} (H:${report.absen.H} I:${report.absen.I} S:${report.absen.S} A:${report.absen.A})`,
      `Tahsin (Rata-rata): ${report.avgTahsin !== null ? `${report.avgTahsin} (${getPredikat(report.avgTahsin).predikat})` : "-"}`,
      `Tahfiz: ${report.totalSurah} surah, ${report.totalAyat} ayat`,
      `Jazakumullahu khairan.`,
    ];
    return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [selectedSiswa, selectedTa, report]);

  const todayFormatted = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="flex flex-1 flex-col pb-8">
      {/* Header Non-Print */}
      <header className="no-print bg-[#1E5BD6] px-5 pb-5 pt-7 text-white shadow-sm print:hidden">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Beranda</span>
          </Link>
          <span className="rounded-full bg-[#F97316] px-2.5 py-0.5 text-[11px] font-bold">
            M11 &bull; Rapor
          </span>
        </div>
        <h1 className="mt-3 text-xl font-extrabold">
          Rapor Qur&apos;ani &amp; Cetak PDF
        </h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          Pratinjau laporan prestasi siswa siap cetak ukuran A4.
        </p>
      </header>

      {/* Filter & Tombol Aksi (Disembunyikan saat Print) */}
      <div className="no-print space-y-3 px-4 pt-4 print:hidden">
        {loadError ? (
          <div
            role="alert"
            className="rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#DC2626]"
          >
            {loadError}
          </div>
        ) : null}

        <div className="space-y-2.5 rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div>
            <label
              htmlFor="rapor-ta"
              className="mb-1 block text-xs font-bold text-[#0B2557]"
            >
              Periode Tahun Ajaran
            </label>
            <select
              id="rapor-ta"
              value={selectedTaId}
              onChange={(e) => setSelectedTaId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-xs font-semibold text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
            >
              {tahunAjaranList.map((ta) => (
                <option key={ta.id} value={ta.id}>
                  {ta.nama} — Semester {ta.semester}
                  {ta.is_active ? " (Aktif)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="rapor-siswa"
              className="mb-1 block text-xs font-bold text-[#0B2557]"
            >
              Pilih Siswa
            </label>
            <select
              id="rapor-siswa"
              value={selectedSiswaId}
              onChange={(e) => setSelectedSiswaId(e.target.value)}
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

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              disabled={!selectedSiswa || !report}
              onClick={() => window.print()}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1E5BD6] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#1643A8] disabled:opacity-60"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak / Simpan PDF</span>
            </button>
            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 text-xs font-bold text-white shadow-sm hover:bg-[#166534]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WA Wali</span>
              </a>
            ) : null}
          </div>
        </div>
      </div>

      {/* Pratinjau Rapor A4 */}
      {selectedSiswa && report ? (
        <div className="px-4 pt-4 print:p-0">
          <article className="mx-auto w-full rounded-2xl border border-[#DBEAFE] bg-white p-5 shadow-sm print:rounded-none print:border-0 print:p-2 print:shadow-none">
            {/* Kop Rapor */}
            <div className="border-b-2 border-[#1E5BD6] pb-3.5 text-center">
              <p
                dir="rtl"
                className="font-arabic text-xl leading-relaxed text-[#0B2557]"
              >
                بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
              </p>
              <span className="mt-1 inline-block rounded-full bg-[#F97316] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                PKBM Sekolah Imam Malik Bandung
              </span>
              <h2 className="mt-1.5 text-base font-extrabold uppercase tracking-wide text-[#0B2557]">
                Buku Laporan Prestasi Qur&apos;ani
              </h2>
              <p className="text-[11px] font-medium text-[#5B6B8C]">
                Penilaian FKQ, Tahsin &amp; Tahfidzul Qur&apos;an
              </p>
            </div>

            {/* Identitas Siswa */}
            <div className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-xl bg-[#F4F8FF] p-3 text-[11px]">
              <div>
                <span className="text-[#5B6B8C]">Nama Siswa: </span>
                <strong className="text-[#0B2557]">{selectedSiswa.nama}</strong>
              </div>
              <div>
                <span className="text-[#5B6B8C]">NIS: </span>
                <strong className="text-[#0B2557]">{selectedSiswa.nis}</strong>
              </div>
              <div>
                <span className="text-[#5B6B8C]">Kelas: </span>
                <strong className="text-[#0B2557]">
                  {selectedSiswa.kelas_names.length > 0
                    ? selectedSiswa.kelas_names.join(", ")
                    : "-"}
                </strong>
              </div>
              <div>
                <span className="text-[#5B6B8C]">Tahun Ajaran: </span>
                <strong className="text-[#0B2557]">
                  {selectedTa
                    ? `${selectedTa.nama} (${selectedTa.semester})`
                    : "-"}
                </strong>
              </div>
            </div>

            {/* A. Capaian FKQ 6 Level */}
            <section className="mt-4">
              <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1E5BD6]">
                A. Capaian FKQ (6 Level)
              </h3>
              <table className="w-full border-collapse text-[10px]">
                <thead>
                  <tr className="bg-[#EAF2FE] text-left text-[#0B2557]">
                    <th className="border border-[#DBEAFE] px-2 py-1.5 font-bold">
                      Level
                    </th>
                    <th className="border border-[#DBEAFE] px-2 py-1.5 font-bold">
                      Nilai
                    </th>
                    <th className="border border-[#DBEAFE] px-2 py-1.5 font-bold">
                      Predikat
                    </th>
                    <th className="border border-[#DBEAFE] px-2 py-1.5 font-bold">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.fkqLevels.map((lv) => (
                    <tr key={lv.level}>
                      <td className="border border-[#DBEAFE] px-2 py-1.5 font-semibold text-[#0B2557]">
                        {lv.title}
                      </td>
                      <td className="border border-[#DBEAFE] px-2 py-1.5 font-bold text-[#0B2557]">
                        {lv.nilai !== null ? lv.nilai : "-"}
                      </td>
                      <td className="border border-[#DBEAFE] px-2 py-1.5 text-[#5B6B8C]">
                        {lv.predikat}
                      </td>
                      <td className="border border-[#DBEAFE] px-2 py-1.5 font-semibold text-[#0E2E6E]">
                        {lv.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* B. Ringkasan Tahsin */}
            <section className="mt-4">
              <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1E5BD6]">
                B. Ringkasan Penilaian Tahsin
              </h3>
              <div className="rounded-xl border border-[#DBEAFE] p-3 text-[11px]">
                {report.latestTahsin ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0B2557]">
                        Rata-rata:{" "}
                        {report.avgTahsin !== null ? report.avgTahsin : "-"}
                      </span>
                      <span className="rounded-full bg-[#EAF2FE] px-2.5 py-0.5 text-[10px] font-bold text-[#1E5BD6]">
                        {report.avgTahsin !== null
                          ? getPredikat(report.avgTahsin).label
                          : "-"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[#5B6B8C]">
                      <strong>Bacaan terakhir:</strong> QS.{" "}
                      {surahMap.get(report.latestTahsin.surah_id)?.nama_latin ??
                        report.latestTahsin.surah_id}{" "}
                      ayat {report.latestTahsin.ayat_mulai}–
                      {report.latestTahsin.ayat_akhir}
                    </p>
                    <p className="mt-1 text-[#0B2557]">
                      <strong>Umpan balik:</strong>{" "}
                      {report.latestTahsin.umpan_balik}
                    </p>
                  </>
                ) : (
                  <p className="text-[#5B6B8C]">
                    Belum ada catatan penilaian Tahsin pada periode ini.
                  </p>
                )}
              </div>
            </section>

            {/* C. Ringkasan Tahfidz */}
            <section className="mt-4">
              <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#C2570A]">
                C. Ringkasan Hafalan / Tahfidzul Qur&apos;an
              </h3>
              <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED]/50 p-3 text-[11px]">
                {report.latestTahfiz ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#0B2557]">
                        Total: {report.totalSurah} surah &bull;{" "}
                        {report.totalAyat} ayat
                      </span>
                      <span className="rounded-full bg-[#FFEDD5] px-2.5 py-0.5 text-[10px] font-bold text-[#C2570A]">
                        {report.latestTahfiz.predikat}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[#5B6B8C]">
                      <strong>Setoran terakhir:</strong> QS.{" "}
                      {surahMap.get(report.latestTahfiz.surah_id)?.nama_latin ??
                        report.latestTahfiz.surah_id}{" "}
                      ayat {report.latestTahfiz.ayat_mulai}–
                      {report.latestTahfiz.ayat_akhir} (
                      {report.latestTahfiz.jenis})
                    </p>
                    <p className="mt-1 text-[#0B2557]">
                      <strong>Catatan:</strong> {report.latestTahfiz.catatan}
                    </p>
                  </>
                ) : (
                  <p className="text-[#5B6B8C]">
                    Belum ada setoran Tahfidzul Qur&apos;an pada periode ini.
                  </p>
                )}
              </div>
            </section>

            {/* D. Rekap Kehadiran */}
            <section className="mt-4">
              <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1E5BD6]">
                D. Rekap Kehadiran
              </h3>
              <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                <div className="rounded-lg bg-[#F0FDF4] p-2">
                  <strong className="block text-sm text-[#15803D]">
                    {report.absen.H}
                  </strong>
                  <span className="text-[#5B6B8C]">Hadir</span>
                </div>
                <div className="rounded-lg bg-[#EAF2FE] p-2">
                  <strong className="block text-sm text-[#1E5BD6]">
                    {report.absen.I}
                  </strong>
                  <span className="text-[#5B6B8C]">Izin</span>
                </div>
                <div className="rounded-lg bg-[#FFF7ED] p-2">
                  <strong className="block text-sm text-[#C2570A]">
                    {report.absen.S}
                  </strong>
                  <span className="text-[#5B6B8C]">Sakit</span>
                </div>
                <div className="rounded-lg bg-[#FEF2F2] p-2">
                  <strong className="block text-sm text-[#DC2626]">
                    {report.absen.A}
                  </strong>
                  <span className="text-[#5B6B8C]">Alpa</span>
                </div>
                <div className="rounded-lg bg-[#F4F8FF] p-2">
                  <strong className="block text-sm text-[#0B2557]">
                    {report.absen.pctH !== null ? `${report.absen.pctH}%` : "-"}
                  </strong>
                  <span className="text-[#5B6B8C]">Persen</span>
                </div>
              </div>
            </section>

            {/* Tanda Tangan */}
            <div className="mt-6 grid grid-cols-2 gap-6 border-t border-[#DBEAFE] pt-4 text-center text-[11px] text-[#0B2557]">
              <div>
                <p className="text-[#5B6B8C]">Mengetahui,</p>
                <p className="font-semibold">Orang Tua / Wali</p>
                <div className="h-14" />
                <p className="border-t border-[#0B2557]/30 pt-1 font-bold">
                  {selectedSiswa.nama_wali ?? "........................"}
                </p>
              </div>
              <div>
                <p className="text-[#5B6B8C]">Bandung, {todayFormatted}</p>
                <p className="font-semibold">Pengampu / Ustadz Wali</p>
                <div className="h-14" />
                <p className="border-t border-[#0B2557]/30 pt-1 font-bold">
                  ........................
                </p>
              </div>
            </div>
          </article>
        </div>
      ) : (
        <div className="px-4 pt-6 text-center text-xs text-[#5B6B8C]">
          Pilih siswa dan periode tahun ajaran untuk menampilkan pratinjau
          Rapor Qur&apos;ani.
        </div>
      )}
    </div>
  );
}
