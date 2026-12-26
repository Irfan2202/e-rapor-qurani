"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  FKQ_LEVELS,
  FKQ_PASS_THRESHOLD,
  SCALE_OPTIONS,
  calculateNilaiAkhir,
  fkqInputSchema,
  getFkqStatusLevel,
  getPredikat,
  type StatusLevel,
} from "@/lib/grading";

interface SiswaOption {
  id: string;
  nis: string;
  nama: string;
  level_fkq: number;
}

interface NilaiFkqExisting {
  id: string;
  siswa_id: string;
  level: number;
  nilai_komponen: Record<string, number>;
  nilai_akhir: number;
  predikat: string;
  status_level: StatusLevel;
  catatan: string | null;
  tanggal: string;
}

interface FkqClientProps {
  siswaList: SiswaOption[];
  activeTahunAjaranId: string | null;
  activeTahunAjaranLabel: string | null;
  initialRecords: NilaiFkqExisting[];
  loadError: string | null;
}

const STATUS_BADGE: Record<StatusLevel, string> = {
  Lulus: "bg-[#DCFCE7] text-[#15803D]",
  "Dalam Proses": "bg-[#FFEDD5] text-[#C2570A]",
  Belum: "bg-[#F1F5F9] text-[#5B6B8C]",
};

export function FkqClient({
  siswaList,
  activeTahunAjaranId,
  activeTahunAjaranLabel,
  initialRecords,
  loadError,
}: FkqClientProps) {
  const [selectedSiswaId, setSelectedSiswaId] = useState<string>(
    siswaList[0]?.id ?? ""
  );
  const [activeLevel, setActiveLevel] = useState<number>(1);
  const [records, setRecords] = useState<NilaiFkqExisting[]>(initialRecords);
  const [draftScores, setDraftScores] = useState<Record<string, number>>(() => {
    const firstSiswa = siswaList[0]?.id ?? "";
    const match = initialRecords.find(
      (r) => r.siswa_id === firstSiswa && r.level === 1
    );
    return match ? { ...match.nilai_komponen } : {};
  });
  const [catatan, setCatatan] = useState<string>(() => {
    const firstSiswa = siswaList[0]?.id ?? "";
    const match = initialRecords.find(
      (r) => r.siswa_id === firstSiswa && r.level === 1
    );
    return match?.catatan ?? "";
  });
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(loadError ? { type: "error", text: loadError } : null);

  function loadDraft(siswaId: string, level: number, sourceRecords = records) {
    const match = sourceRecords.find(
      (r) => r.siswa_id === siswaId && r.level === level
    );
    setDraftScores(match ? { ...match.nilai_komponen } : {});
    setCatatan(match?.catatan ?? "");
  }

  function handleSelectSiswa(siswaId: string) {
    setSelectedSiswaId(siswaId);
    setMessage(null);
    loadDraft(siswaId, activeLevel);
  }

  function handleSelectLevel(level: number) {
    setActiveLevel(level);
    setMessage(null);
    loadDraft(selectedSiswaId, level);
  }

  function setComponentScore(key: string, value: number) {
    setDraftScores((prev) => ({ ...prev, [key]: value }));
    if (message?.type === "success") setMessage(null);
  }

  const levelDef = FKQ_LEVELS.find((l) => l.level === activeLevel) ?? FKQ_LEVELS[0];

  const activeScoreValues = levelDef.komponen
    .map((k) => draftScores[k.key])
    .filter((v): v is number => typeof v === "number" && v >= 1 && v <= 4);

  const hasActiveInput = activeScoreValues.length > 0;
  const activeNilaiAkhir = hasActiveInput
    ? calculateNilaiAkhir(activeScoreValues)
    : 0;
  const activePredikat = hasActiveInput ? getPredikat(activeNilaiAkhir) : null;
  const activeStatusLevel = getFkqStatusLevel(activeNilaiAkhir, hasActiveInput);

  const studentSummary = useMemo(() => {
    const perLevel = FKQ_LEVELS.map((def) => {
      const rec = records.find(
        (r) => r.siswa_id === selectedSiswaId && r.level === def.level
      );
      return {
        level: def.level,
        title: def.title,
        nilai: rec ? Number(rec.nilai_akhir) : null,
        status: rec ? rec.status_level : ("Belum" as StatusLevel),
        predikat: rec ? rec.predikat : null,
      };
    });

    const filled = perLevel.filter((p) => p.nilai !== null);
    const avg =
      filled.length > 0
        ? Math.round(
            (filled.reduce((sum, p) => sum + (p.nilai ?? 0), 0) /
              filled.length) *
              100
          ) / 100
        : null;

    return { perLevel, avg, lulusCount: perLevel.filter((p) => p.status === "Lulus").length };
  }, [records, selectedSiswaId]);

  async function handleSave() {
    setMessage(null);

    if (!activeTahunAjaranId) {
      setMessage({
        type: "error",
        text: "Periode tahun ajaran aktif belum tersedia.",
      });
      return;
    }

    const parsed = fkqInputSchema.safeParse({
      siswa_id: selectedSiswaId,
      level: activeLevel,
      nilai_komponen: draftScores,
      catatan,
    });

    if (!parsed.success) {
      setMessage({
        type: "error",
        text: parsed.error.issues.map((i) => i.message).join(" "),
      });
      return;
    }

    const values = parsed.data;
    const scoreArr = Object.values(values.nilai_komponen);
    const nilaiAkhir = calculateNilaiAkhir(scoreArr);
    const predikatInfo = getPredikat(nilaiAkhir);
    const statusLevel = getFkqStatusLevel(nilaiAkhir, true);
    const today = new Date().toISOString().slice(0, 10);

    setIsSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const existing = records.find(
        (r) => r.siswa_id === values.siswa_id && r.level === values.level
      );

      const payload = {
        tahun_ajaran_id: activeTahunAjaranId,
        siswa_id: values.siswa_id,
        level: values.level,
        nilai_komponen: values.nilai_komponen,
        nilai_akhir: nilaiAkhir,
        predikat: predikatInfo.predikat,
        status_level: statusLevel,
        catatan: values.catatan?.trim() || null,
        tanggal: today,
        pencatat_id: user?.id ?? null,
      };

      if (existing) {
        const { data: updated, error } = await supabase
          .from("nilai_fkq")
          .update(payload)
          .eq("id", existing.id)
          .select(
            "id, siswa_id, level, nilai_komponen, nilai_akhir, predikat, status_level, catatan, tanggal"
          )
          .single();

        if (error || !updated) {
          setMessage({
            type: "error",
            text: `Gagal memperbarui nilai FKQ: ${error?.message ?? "Error"}`,
          });
          return;
        }

        setRecords((prev) =>
          prev.map((r) =>
            r.id === existing.id
              ? {
                  ...updated,
                  nilai_komponen: (updated.nilai_komponen ?? {}) as Record<
                    string,
                    number
                  >,
                  nilai_akhir: Number(updated.nilai_akhir),
                  status_level: updated.status_level as StatusLevel,
                }
              : r
          )
        );
      } else {
        const { data: inserted, error } = await supabase
          .from("nilai_fkq")
          .insert(payload)
          .select(
            "id, siswa_id, level, nilai_komponen, nilai_akhir, predikat, status_level, catatan, tanggal"
          )
          .single();

        if (error || !inserted) {
          setMessage({
            type: "error",
            text: `Gagal menyimpan nilai FKQ: ${error?.message ?? "Error"}`,
          });
          return;
        }

        setRecords((prev) => [
          ...prev,
          {
            ...inserted,
            nilai_komponen: (inserted.nilai_komponen ?? {}) as Record<
              string,
              number
            >,
            nilai_akhir: Number(inserted.nilai_akhir),
            status_level: inserted.status_level as StatusLevel,
          },
        ]);
      }

      setMessage({
        type: "success",
        text: `Nilai FKQ Level ${values.level} berhasil disimpan (${nilaiAkhir} • ${predikatInfo.label} • ${statusLevel}).`,
      });
    } catch (err) {
      setMessage({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat menyimpan nilai FKQ.",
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
            M6 &bull; FKQ
          </span>
        </div>
        <h1 className="mt-3 text-xl font-extrabold">Penilaian FKQ 6 Level</h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          {activeTahunAjaranLabel ?? "Periode aktif belum diatur"} &bull; Naik
          level minimal ≥ {FKQ_PASS_THRESHOLD}
        </p>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Pilih Siswa */}
        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <label
            htmlFor="fkq-siswa"
            className="block text-xs font-bold text-[#0B2557]"
          >
            Pilih Siswa
          </label>
          <select
            id="fkq-siswa"
            value={selectedSiswaId}
            onChange={(e) => handleSelectSiswa(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm font-semibold text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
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

          {selectedSiswaId ? (
            <div className="mt-3 flex items-center justify-between rounded-xl bg-[#EAF2FE] px-3 py-2 text-xs">
              <span className="font-semibold text-[#0E2E6E]">
                Progres Lulus: {studentSummary.lulusCount}/6 Level
              </span>
              <span className="font-extrabold text-[#1E5BD6]">
                Rata-rata: {studentSummary.avg !== null ? studentSummary.avg : "-"}
              </span>
            </div>
          ) : null}
        </section>

        {/* Grid 6 Level */}
        <section>
          <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-[#5B6B8C]">
            Pilih Level FKQ (1–6)
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {studentSummary.perLevel.map((item) => {
              const isSelected = activeLevel === item.level;
              return (
                <button
                  key={item.level}
                  type="button"
                  onClick={() => handleSelectLevel(item.level)}
                  className={`flex min-h-[72px] flex-col items-start justify-between rounded-2xl border p-2.5 text-left transition-all ${
                    isSelected
                      ? "border-[#1E5BD6] bg-[#1E5BD6] text-white shadow-sm"
                      : "border-[#DBEAFE] bg-white text-[#0B2557] hover:border-[#3B7BF0]"
                  }`}
                >
                  <span className="text-xs font-extrabold">{item.title}</span>
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={`text-sm font-extrabold ${
                        isSelected ? "text-white" : "text-[#1E5BD6]"
                      }`}
                    >
                      {item.nilai !== null ? item.nilai : "-"}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : STATUS_BADGE[item.status]
                      }`}
                    >
                      {item.status === "Dalam Proses" ? "Proses" : item.status}
                    </span>
                  </div>
                </button>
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

        {/* Form Input Level Aktif */}
        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-block rounded-full bg-[#EAF2FE] px-2.5 py-0.5 text-[10px] font-bold text-[#1E5BD6]">
                {levelDef.title}
              </span>
              <h2 className="mt-1.5 text-sm font-extrabold text-[#0B2557]">
                {levelDef.materi}
              </h2>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${STATUS_BADGE[activeStatusLevel]}`}
            >
              {activeStatusLevel}
            </span>
          </div>

          <div className="mt-4 space-y-3.5">
            {levelDef.komponen.map((komp) => {
              const current = draftScores[komp.key];
              return (
                <div key={komp.key}>
                  <p className="mb-1.5 text-xs font-semibold text-[#0B2557]">
                    {komp.label}
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {SCALE_OPTIONS.map((opt) => {
                      const active = current === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setComponentScore(komp.key, opt.value)}
                          className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border text-center transition-all active:scale-95 ${
                            active
                              ? "border-[#1E5BD6] bg-[#1E5BD6] text-white shadow-sm"
                              : "border-[#DBEAFE] bg-[#F4F8FF] text-[#0B2557] hover:border-[#3B7BF0]"
                          }`}
                        >
                          <span className="text-sm font-extrabold leading-none">
                            {opt.label}
                          </span>
                          <span
                            className={`mt-0.5 text-[9px] leading-none ${
                              active ? "text-[#DBEAFE]" : "text-[#5B6B8C]"
                            }`}
                          >
                            {opt.value === 4
                              ? "S. Baik"
                              : opt.value === 3
                                ? "Baik"
                                : opt.value === 2
                                  ? "Kurang"
                                  : "Bimbing"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ringkasan Skor Otomatis */}
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3.5 py-3">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#5B6B8C]">
                Nilai Akhir (25–100)
              </span>
              <span className="text-2xl font-extrabold text-[#0B2557]">
                {hasActiveInput ? activeNilaiAkhir : "-"}
              </span>
            </div>
            {activePredikat ? (
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${activePredikat.badgeClass}`}
              >
                {activePredikat.label}
              </span>
            ) : (
              <span className="text-xs font-medium text-[#5B6B8C]">
                Belum dinilai
              </span>
            )}
          </div>

          {/* Catatan Opsional */}
          <div className="mt-3">
            <label
              htmlFor="fkq-catatan"
              className="mb-1 block text-xs font-semibold text-[#0B2557]"
            >
              Catatan Guru (opsional)
            </label>
            <textarea
              id="fkq-catatan"
              rows={2}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan perkembangan atau pengulangan level..."
              className="w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 py-2 text-xs text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={isSaving || !selectedSiswaId}
            onClick={handleSave}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1E5BD6] px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1643A8] active:scale-[0.99] disabled:opacity-70"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyimpan Nilai FKQ...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Simpan Nilai {levelDef.title}</span>
              </>
            )}
          </button>
        </section>
      </div>
    </div>
  );
}
