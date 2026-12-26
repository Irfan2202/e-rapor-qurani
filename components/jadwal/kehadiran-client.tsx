"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, Loader2, Save, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  KelasDetail,
  KehadiranRecord,
  SiswaAbsensiItem,
  StatusKehadiran,
} from "@/lib/types";

interface KehadiranClientProps {
  kelas: KelasDetail;
  siswaList: SiswaAbsensiItem[];
  initialDate: string;
  initialRecords: KehadiranRecord[];
  activeTahunAjaranId: string | null;
  activeTahunAjaranLabel: string | null;
  loadError: string | null;
}

interface EntryState {
  status: StatusKehadiran;
  keterangan: string;
}

const STATUS_OPTIONS: Array<{
  key: StatusKehadiran;
  label: string;
  full: string;
  activeClass: string;
  inactiveClass: string;
  barColor: string;
  textColor: string;
}> = [
  {
    key: "H",
    label: "H",
    full: "Hadir",
    activeClass: "bg-[#15803D] text-white border-[#15803D] shadow-sm",
    inactiveClass:
      "bg-white text-[#15803D] border-[#BBF7D0] hover:bg-[#F0FDF4]",
    barColor: "bg-[#15803D]",
    textColor: "text-[#15803D]",
  },
  {
    key: "I",
    label: "I",
    full: "Izin",
    activeClass: "bg-[#1E5BD6] text-white border-[#1E5BD6] shadow-sm",
    inactiveClass:
      "bg-white text-[#1E5BD6] border-[#BFDBFE] hover:bg-[#EAF2FE]",
    barColor: "bg-[#1E5BD6]",
    textColor: "text-[#1E5BD6]",
  },
  {
    key: "S",
    label: "S",
    full: "Sakit",
    activeClass: "bg-[#F97316] text-white border-[#F97316] shadow-sm",
    inactiveClass:
      "bg-white text-[#C2570A] border-[#FED7AA] hover:bg-[#FFF7ED]",
    barColor: "bg-[#F97316]",
    textColor: "text-[#C2570A]",
  },
  {
    key: "A",
    label: "A",
    full: "Alpa",
    activeClass: "bg-[#DC2626] text-white border-[#DC2626] shadow-sm",
    inactiveClass:
      "bg-white text-[#DC2626] border-[#FECACA] hover:bg-[#FEF2F2]",
    barColor: "bg-[#DC2626]",
    textColor: "text-[#DC2626]",
  },
];

function buildInitialMap(
  siswaList: SiswaAbsensiItem[],
  records: KehadiranRecord[]
): Record<string, EntryState> {
  const recMap = new Map<string, KehadiranRecord>();
  for (const r of records) {
    recMap.set(r.siswa_id, r);
  }

  const out: Record<string, EntryState> = {};
  for (const s of siswaList) {
    const existing = recMap.get(s.id);
    out[s.id] = {
      status: existing?.status ?? "H",
      keterangan: existing?.keterangan ?? "",
    };
  }
  return out;
}

export function KehadiranClient({
  kelas,
  siswaList,
  initialDate,
  initialRecords,
  activeTahunAjaranId,
  activeTahunAjaranLabel,
  loadError,
}: KehadiranClientProps) {
  const [tanggal, setTanggal] = useState(initialDate);
  const [entries, setEntries] = useState<Record<string, EntryState>>(() =>
    buildInitialMap(siswaList, initialRecords)
  );
  const [isLoadingDate, setIsLoadingDate] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(loadError ? { type: "error", text: loadError } : null);

  const summary = useMemo(() => {
    const total = siswaList.length;
    let H = 0;
    let I = 0;
    let S = 0;
    let A = 0;
    for (const s of siswaList) {
      const st = entries[s.id]?.status ?? "H";
      if (st === "H") H++;
      else if (st === "I") I++;
      else if (st === "S") S++;
      else if (st === "A") A++;
    }
    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
    return {
      total,
      H,
      I,
      S,
      A,
      pctH: pct(H),
      pctI: pct(I),
      pctS: pct(S),
      pctA: pct(A),
    };
  }, [siswaList, entries]);

  async function handleDateChange(newDate: string) {
    setTanggal(newDate);
    setMessage(null);
    if (!newDate) return;

    setIsLoadingDate(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("kehadiran")
        .select("siswa_id, status, keterangan")
        .eq("kelas_id", kelas.id)
        .eq("tanggal", newDate);

      if (error) {
        setMessage({
          type: "error",
          text: `Gagal memuat kehadiran tanggal ${newDate}: ${error.message}`,
        });
        return;
      }

      setEntries(
        buildInitialMap(siswaList, (data ?? []) as KehadiranRecord[])
      );
    } finally {
      setIsLoadingDate(false);
    }
  }

  function setStudentStatus(siswaId: string, status: StatusKehadiran) {
    setEntries((prev) => ({
      ...prev,
      [siswaId]: {
        status,
        keterangan: prev[siswaId]?.keterangan ?? "",
      },
    }));
    if (message?.type === "success") {
      setMessage(null);
    }
  }

  function setStudentNote(siswaId: string, keterangan: string) {
    setEntries((prev) => ({
      ...prev,
      [siswaId]: {
        status: prev[siswaId]?.status ?? "H",
        keterangan,
      },
    }));
  }

  function markAllPresent() {
    setEntries((prev) => {
      const next: Record<string, EntryState> = {};
      for (const s of siswaList) {
        next[s.id] = {
          status: "H",
          keterangan: prev[s.id]?.keterangan ?? "",
        };
      }
      return next;
    });
  }

  async function handleSave() {
    setMessage(null);
    const tahunAjaranId = activeTahunAjaranId ?? kelas.tahun_ajaran_id;
    if (!tahunAjaranId) {
      setMessage({
        type: "error",
        text: "Tidak ada periode tahun ajaran aktif yang ditemukan.",
      });
      return;
    }

    if (siswaList.length === 0) {
      setMessage({
        type: "error",
        text: "Belum ada siswa terdaftar di kelas ini.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const rows = siswaList.map((s) => ({
        tahun_ajaran_id: tahunAjaranId,
        kelas_id: kelas.id,
        siswa_id: s.id,
        tanggal,
        status: entries[s.id]?.status ?? "H",
        keterangan: entries[s.id]?.keterangan.trim() || null,
        pencatat_id: user?.id ?? null,
      }));

      const { error } = await supabase
        .from("kehadiran")
        .upsert(rows, { onConflict: "kelas_id,siswa_id,tanggal" });

      if (error) {
        setMessage({
          type: "error",
          text: `Gagal menyimpan kehadiran: ${error.message}`,
        });
        return;
      }

      setMessage({
        type: "success",
        text: `Kehadiran tanggal ${tanggal} berhasil disimpan (${summary.H} Hadir, ${summary.I} Izin, ${summary.S} Sakit, ${summary.A} Alpa).`,
      });
    } catch (err) {
      setMessage({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat menyimpan kehadiran.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  const isTahfiz = kelas.program === "Tahfiz";

  return (
    <div className="flex flex-1 flex-col pb-6">
      <header
        className={`px-5 pb-5 pt-7 text-white shadow-sm ${
          isTahfiz ? "bg-[#C2570A]" : "bg-[#1E5BD6]"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/jadwal"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Jadwal</span>
          </Link>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
            M4 &bull; Kehadiran
          </span>
        </div>

        <h1 className="mt-3 text-lg font-extrabold leading-tight">
          {kelas.nama}
        </h1>
        <p className="mt-0.5 text-xs text-white/85">
          {kelas.program}
          {kelas.level_juz ? ` • ${kelas.level_juz}` : ""}
          {activeTahunAjaranLabel ? ` • ${activeTahunAjaranLabel}` : ""}
        </p>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Pemilih Tanggal */}
        <div className="flex items-center gap-2 rounded-2xl border border-[#DBEAFE] bg-white p-3 shadow-sm">
          <Calendar className="h-4 w-4 shrink-0 text-[#1E5BD6]" />
          <label
            htmlFor="tanggal-absen"
            className="text-xs font-bold text-[#0B2557]"
          >
            Tanggal:
          </label>
          <input
            id="tanggal-absen"
            type="date"
            value={tanggal}
            onChange={(e) => handleDateChange(e.target.value)}
            className="h-10 flex-1 rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-xs font-semibold text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
          />
          {isLoadingDate ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#1E5BD6]" />
          ) : null}
        </div>

        {/* Kartu Rekap & Batang Progres Bertumpuk */}
        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wide text-[#5B6B8C]">
                Rekap Kehadiran
              </h2>
              <p className="mt-0.5 text-2xl font-extrabold text-[#0B2557]">
                {summary.pctH}%
                <span className="ml-1.5 text-xs font-medium text-[#5B6B8C]">
                  Hadir ({summary.H}/{summary.total})
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={markAllPresent}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#F0FDF4] px-2.5 text-[11px] font-bold text-[#15803D] ring-1 ring-[#BBF7D0] hover:bg-[#DCFCE7]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Semua Hadir</span>
            </button>
          </div>

          {/* Batang Bertumpuk Berwarna */}
          <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[#EAF2FE]">
            {summary.total > 0 ? (
              <>
                {summary.H > 0 ? (
                  <div
                    className="h-full bg-[#15803D] transition-all duration-200"
                    style={{ width: `${(summary.H / summary.total) * 100}%` }}
                  />
                ) : null}
                {summary.I > 0 ? (
                  <div
                    className="h-full bg-[#1E5BD6] transition-all duration-200"
                    style={{ width: `${(summary.I / summary.total) * 100}%` }}
                  />
                ) : null}
                {summary.S > 0 ? (
                  <div
                    className="h-full bg-[#F97316] transition-all duration-200"
                    style={{ width: `${(summary.S / summary.total) * 100}%` }}
                  />
                ) : null}
                {summary.A > 0 ? (
                  <div
                    className="h-full bg-[#DC2626] transition-all duration-200"
                    style={{ width: `${(summary.A / summary.total) * 100}%` }}
                  />
                ) : null}
              </>
            ) : null}
          </div>

          {/* Angka per Status */}
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            {STATUS_OPTIONS.map((opt) => {
              const count = summary[opt.key];
              return (
                <div
                  key={opt.key}
                  className="rounded-xl bg-[#F4F8FF] px-2 py-2"
                >
                  <span
                    className={`block text-base font-extrabold leading-none ${opt.textColor}`}
                  >
                    {count}
                  </span>
                  <span className="mt-1 block text-[10px] font-semibold text-[#5B6B8C]">
                    {opt.full}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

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

        {/* Daftar Siswa */}
        {siswaList.length === 0 ? (
          <div className="rounded-2xl border border-[#DBEAFE] bg-white px-4 py-10 text-center shadow-sm">
            <Users className="mx-auto h-9 w-9 text-[#3B7BF0]/60" />
            <p className="mt-2 text-sm font-bold text-[#0B2557]">
              Belum ada siswa di kelas ini
            </p>
            <p className="mt-1 text-xs text-[#5B6B8C]">
              Tambahkan siswa ke kelas ini melalui halaman Data Siswa.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {siswaList.map((siswa, idx) => {
              const entry = entries[siswa.id] ?? {
                status: "H" as StatusKehadiran,
                keterangan: "",
              };
              const showNoteInput =
                entry.status !== "H" || entry.keterangan.trim().length > 0;

              return (
                <article
                  key={siswa.id}
                  className="rounded-2xl border border-[#DBEAFE] bg-white p-3.5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-semibold text-[#5B6B8C]">
                        #{idx + 1} &bull; NIS {siswa.nis}
                      </span>
                      <h3 className="truncate text-sm font-bold text-[#0B2557]">
                        {siswa.nama}
                      </h3>
                    </div>

                    {/* Tombol 1-Ketukan H / I / S / A (min 40px) */}
                    <div
                      className="flex shrink-0 items-center gap-1.5"
                      role="group"
                      aria-label={`Status kehadiran ${siswa.nama}`}
                    >
                      {STATUS_OPTIONS.map((opt) => {
                        const active = entry.status === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            aria-pressed={active}
                            title={opt.full}
                            onClick={() => setStudentStatus(siswa.id, opt.key)}
                            className={`flex h-10 w-10 items-center justify-center rounded-xl border text-xs font-extrabold transition-all active:scale-95 ${
                              active ? opt.activeClass : opt.inactiveClass
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Catatan Keterangan */}
                  <div className="mt-2.5">
                    <input
                      type="text"
                      value={entry.keterangan}
                      onChange={(e) => setStudentNote(siswa.id, e.target.value)}
                      placeholder={
                        showNoteInput
                          ? "Tulis alasan izin/sakit atau keterangan..."
                          : "Catatan keterangan (opsional)"
                      }
                      className="h-9 w-full rounded-lg border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-xs text-[#0B2557] placeholder:text-[#5B6B8C]/70 focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Tombol Simpan */}
        {siswaList.length > 0 ? (
          <button
            type="button"
            disabled={isSaving || isLoadingDate}
            onClick={handleSave}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1E5BD6] px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1643A8] active:scale-[0.99] disabled:opacity-70"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan Kehadiran...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Simpan Kehadiran</span>
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
