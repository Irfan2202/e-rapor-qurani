"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  Loader2,
  Save,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  AgendaItemRecord,
  JenisAgenda,
  KelasDetail,
  SurahMaster,
} from "@/lib/types";

interface AgendaClientProps {
  kelas: KelasDetail;
  surahList: SurahMaster[];
  initialDate: string;
  initialItems: AgendaItemRecord[];
  loadError: string | null;
}

interface AgendaDraft {
  key: string;
  id?: string;
  jenis: JenisAgenda;
  title: string;
  subtitle: string;
  supportsSurah: boolean;
  materi: string;
  surah_id: string;
  ayat_mulai: string;
  ayat_akhir: string;
  selesai: boolean;
  catatan: string;
}

const DEFAULT_TEMPLATES: Array<{
  key: string;
  jenis: JenisAgenda;
  title: string;
  subtitle: string;
  defaultMateri: string;
  supportsSurah: boolean;
}> = [
  {
    key: "amaliyah-pembuka",
    jenis: "Amaliyah",
    title: "Amaliyah Pembuka",
    subtitle: "Tilawah bersama & doa pembuka majelis",
    defaultMateri: "Amaliyah pembuka (tilawah & doa)",
    supportsSurah: false,
  },
  {
    key: "materi-fkq",
    jenis: "FKQ",
    title: "Materi FKQ",
    subtitle: "Ruang kitab & halaman sesuai level FKQ",
    defaultMateri: "Materi FKQ per level",
    supportsSurah: false,
  },
  {
    key: "materi-tahsin",
    jenis: "Tahsin",
    title: "Materi Tahsin (Surat / Ayat)",
    subtitle: "Latihan bacaan tajwid, makhraj & tartil",
    defaultMateri: "Materi Tahsin surat & ayat",
    supportsSurah: true,
  },
  {
    key: "target-tahfiz",
    jenis: "Tahfiz",
    title: "Target Tahfiz",
    subtitle: "Hafalan baru (ziyadah) & muroja'ah",
    defaultMateri: "Target Tahfiz (hafalan baru & muroja'ah)",
    supportsSurah: true,
  },
  {
    key: "tes-lisan",
    jenis: "Amaliyah",
    title: "Tes Lisan & Catatan Nilai",
    subtitle: "Evaluasi lisan dan pencatatan nilai pertemuan",
    defaultMateri: "Tes lisan & pencatatan nilai",
    supportsSurah: false,
  },
];

function hydrateDrafts(existingItems: AgendaItemRecord[]): {
  drafts: AgendaDraft[];
  generalNote: string;
} {
  const usedIds = new Set<string>();
  const drafts: AgendaDraft[] = DEFAULT_TEMPLATES.map((tpl) => {
    const match = existingItems.find((row) => {
      if (row.id && usedIds.has(row.id)) return false;
      if (tpl.key === "amaliyah-pembuka") {
        return (
          row.jenis === "Amaliyah" &&
          !row.materi.toLowerCase().includes("tes lisan")
        );
      }
      if (tpl.key === "tes-lisan") {
        return (
          row.jenis === "Amaliyah" &&
          row.materi.toLowerCase().includes("tes lisan")
        );
      }
      return row.jenis === tpl.jenis;
    });

    if (match?.id) usedIds.add(match.id);

    return {
      key: tpl.key,
      id: match?.id,
      jenis: tpl.jenis,
      title: tpl.title,
      subtitle: tpl.subtitle,
      supportsSurah: tpl.supportsSurah,
      materi: match?.materi ?? tpl.defaultMateri,
      surah_id: match?.surah_id ? String(match.surah_id) : "",
      ayat_mulai: match?.ayat_mulai ? String(match.ayat_mulai) : "",
      ayat_akhir: match?.ayat_akhir ? String(match.ayat_akhir) : "",
      selesai: match?.selesai ?? false,
      catatan: match?.catatan ?? "",
    };
  });

  const firstNote =
    existingItems.find((i) => i.catatan && i.materi.toLowerCase().includes("tes lisan"))
      ?.catatan ?? "";

  return { drafts, generalNote: firstNote };
}

export function AgendaClient({
  kelas,
  surahList,
  initialDate,
  initialItems,
  loadError,
}: AgendaClientProps) {
  const initial = useMemo(() => hydrateDrafts(initialItems), [initialItems]);

  const [tanggal, setTanggal] = useState(initialDate);
  const [drafts, setDrafts] = useState<AgendaDraft[]>(initial.drafts);
  const [catatanGuru, setCatatanGuru] = useState<string>(initial.generalNote);
  const [isLoadingDate, setIsLoadingDate] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(loadError ? { type: "error", text: loadError } : null);

  const surahMap = useMemo(() => {
    const map = new Map<number, SurahMaster>();
    for (const s of surahList) map.set(s.id, s);
    return map;
  }, [surahList]);

  const completedCount = drafts.filter((d) => d.selesai).length;

  async function handleDateChange(newDate: string) {
    setTanggal(newDate);
    setMessage(null);
    if (!newDate) return;

    setIsLoadingDate(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("agenda_item")
        .select(
          "id, kelas_id, tanggal, jenis, materi, surah_id, ayat_mulai, ayat_akhir, selesai, catatan"
        )
        .eq("kelas_id", kelas.id)
        .eq("tanggal", newDate)
        .order("created_at", { ascending: true });

      if (error) {
        setMessage({
          type: "error",
          text: `Gagal memuat agenda tanggal ${newDate}: ${error.message}`,
        });
        return;
      }

      const next = hydrateDrafts((data ?? []) as AgendaItemRecord[]);
      setDrafts(next.drafts);
      setCatatanGuru(next.generalNote);
    } finally {
      setIsLoadingDate(false);
    }
  }

  function updateDraft(key: string, patch: Partial<AgendaDraft>) {
    setDrafts((prev) =>
      prev.map((d) => (d.key === key ? { ...d, ...patch } : d))
    );
    if (message?.type === "success") {
      setMessage(null);
    }
  }

  async function handleSave() {
    setMessage(null);

    // Validasi rentang ayat jika surah dipilih
    for (const d of drafts) {
      if (!d.supportsSurah) continue;
      const hasSurah = d.surah_id.trim() !== "";
      const hasMulai = d.ayat_mulai.trim() !== "";
      const hasAkhir = d.ayat_akhir.trim() !== "";

      if (hasSurah || hasMulai || hasAkhir) {
        if (!hasSurah || !hasMulai || !hasAkhir) {
          setMessage({
            type: "error",
            text: `Pada "${d.title}", lengkapi surah, ayat mulai, dan ayat akhir (atau kosongkan ketiganya).`,
          });
          return;
        }
        const surahId = Number(d.surah_id);
        const mulai = Number(d.ayat_mulai);
        const akhir = Number(d.ayat_akhir);
        const surah = surahMap.get(surahId);

        if (!surah) {
          setMessage({
            type: "error",
            text: `Surah tidak valid pada "${d.title}".`,
          });
          return;
        }
        if (
          !Number.isInteger(mulai) ||
          !Number.isInteger(akhir) ||
          mulai < 1 ||
          akhir < mulai ||
          akhir > surah.jumlah_ayat
        ) {
          setMessage({
            type: "error",
            text: `Rentang ayat pada "${d.title}" harus antara 1–${surah.jumlah_ayat} (QS. ${surah.nama_latin}).`,
          });
          return;
        }
      }
    }

    setIsSaving(true);
    try {
      const supabase = createClient();
      const updatedDrafts = [...drafts];

      for (let i = 0; i < updatedDrafts.length; i++) {
        const d = updatedDrafts[i];
        const hasRange =
          d.supportsSurah &&
          d.surah_id.trim() !== "" &&
          d.ayat_mulai.trim() !== "" &&
          d.ayat_akhir.trim() !== "";

        const finalCatatan =
          d.key === "tes-lisan"
            ? catatanGuru.trim() || d.catatan.trim() || null
            : d.catatan.trim() || null;

        const payload = {
          kelas_id: kelas.id,
          tanggal,
          jenis: d.jenis,
          materi: d.materi.trim() || d.title,
          surah_id: hasRange ? Number(d.surah_id) : null,
          ayat_mulai: hasRange ? Number(d.ayat_mulai) : null,
          ayat_akhir: hasRange ? Number(d.ayat_akhir) : null,
          selesai: d.selesai,
          catatan: finalCatatan,
        };

        if (d.id) {
          const { error } = await supabase
            .from("agenda_item")
            .update(payload)
            .eq("id", d.id);
          if (error) {
            setMessage({
              type: "error",
              text: `Gagal memperbarui "${d.title}": ${error.message}`,
            });
            return;
          }
        } else {
          const { data: inserted, error } = await supabase
            .from("agenda_item")
            .insert(payload)
            .select("id")
            .single();
          if (error || !inserted) {
            setMessage({
              type: "error",
              text: `Gagal menyimpan "${d.title}": ${error?.message ?? "Error"}`,
            });
            return;
          }
          updatedDrafts[i] = { ...d, id: inserted.id };
        }
      }

      setDrafts(updatedDrafts);
      setMessage({
        type: "success",
        text: `Agenda kelas tanggal ${tanggal} berhasil disimpan (${completedCount}/${drafts.length} selesai).`,
      });
    } catch (err) {
      setMessage({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat menyimpan agenda.",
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
            M5 &bull; Agenda
          </span>
        </div>

        <h1 className="mt-3 text-lg font-extrabold leading-tight">
          {kelas.nama}
        </h1>
        <p className="mt-0.5 text-xs text-white/85">
          Checklist agenda pertemuan &bull; {completedCount}/{drafts.length}{" "}
          selesai
        </p>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Pemilih Tanggal */}
        <div className="flex items-center gap-2 rounded-2xl border border-[#DBEAFE] bg-white p-3 shadow-sm">
          <Calendar className="h-4 w-4 shrink-0 text-[#1E5BD6]" />
          <label
            htmlFor="tanggal-agenda"
            className="text-xs font-bold text-[#0B2557]"
          >
            Tanggal:
          </label>
          <input
            id="tanggal-agenda"
            type="date"
            value={tanggal}
            onChange={(e) => handleDateChange(e.target.value)}
            className="h-10 flex-1 rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-xs font-semibold text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
          />
          {isLoadingDate ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#1E5BD6]" />
          ) : null}
        </div>

        {/* Progres Checklist */}
        <div className="rounded-2xl border border-[#DBEAFE] bg-white p-3.5 shadow-sm">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#0B2557]">Progres Agenda</span>
            <span className="font-bold text-[#1E5BD6]">
              {Math.round((completedCount / drafts.length) * 100)}%
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EAF2FE]">
            <div
              className={`h-full transition-all duration-200 ${
                isTahfiz ? "bg-[#F97316]" : "bg-[#1E5BD6]"
              }`}
              style={{ width: `${(completedCount / drafts.length) * 100}%` }}
            />
          </div>
        </div>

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

        {/* Checklist Items */}
        <div className="space-y-3">
          {drafts.map((item) => {
            const selectedSurah = item.surah_id
              ? surahMap.get(Number(item.surah_id))
              : undefined;
            const isItemTahfiz = item.jenis === "Tahfiz";

            return (
              <section
                key={item.key}
                className={`rounded-2xl border bg-white p-4 shadow-sm transition-colors ${
                  item.selesai
                    ? "border-[#BBF7D0] bg-[#F0FDF4]/30"
                    : "border-[#DBEAFE]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    aria-pressed={item.selesai}
                    aria-label={`Tandai ${item.title} selesai`}
                    onClick={() =>
                      updateDraft(item.key, { selesai: !item.selesai })
                    }
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 transition-colors ${
                      item.selesai
                        ? "border-[#15803D] bg-[#15803D] text-white"
                        : "border-[#CBD5E1] bg-[#F8FAFC] text-transparent hover:border-[#1E5BD6]"
                    }`}
                  >
                    <Check className="h-5 w-5" strokeWidth={3} />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2
                        className={`text-sm font-bold ${
                          item.selesai
                            ? "text-[#15803D] line-through"
                            : "text-[#0B2557]"
                        }`}
                      >
                        {item.title}
                      </h2>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isItemTahfiz
                            ? "bg-[#FFEDD5] text-[#C2570A]"
                            : "bg-[#EAF2FE] text-[#1E5BD6]"
                        }`}
                      >
                        {item.jenis}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#5B6B8C]">
                      {item.subtitle}
                    </p>

                    <div className="mt-2.5">
                      <input
                        type="text"
                        value={item.materi}
                        onChange={(e) =>
                          updateDraft(item.key, { materi: e.target.value })
                        }
                        placeholder="Deskripsi materi pertemuan..."
                        className="h-10 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-xs text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                      />
                    </div>

                    {item.supportsSurah ? (
                      <div className="mt-2.5 space-y-2 rounded-xl bg-[#F4F8FF] p-2.5">
                        <select
                          value={item.surah_id}
                          onChange={(e) =>
                            updateDraft(item.key, {
                              surah_id: e.target.value,
                              ayat_mulai: "",
                              ayat_akhir: "",
                            })
                          }
                          className="h-10 w-full rounded-lg border border-[#DBEAFE] bg-white px-2.5 text-xs text-[#0B2557] focus:border-[#1E5BD6] focus:outline-none"
                        >
                          <option value="">-- Pilih Surah (opsional) --</option>
                          {surahList.map((s) => (
                            <option key={s.id} value={String(s.id)}>
                              {s.id}. {s.nama_latin} ({s.jumlah_ayat} ayat)
                            </option>
                          ))}
                        </select>

                        {selectedSurah ? (
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="number"
                              min={1}
                              max={selectedSurah.jumlah_ayat}
                              value={item.ayat_mulai}
                              onChange={(e) =>
                                updateDraft(item.key, {
                                  ayat_mulai: e.target.value,
                                })
                              }
                              placeholder="Ayat mulai"
                              className="h-10 w-full rounded-lg border border-[#DBEAFE] bg-white px-2.5 text-xs text-[#0B2557] focus:border-[#1E5BD6] focus:outline-none"
                            />
                            <input
                              type="number"
                              min={1}
                              max={selectedSurah.jumlah_ayat}
                              value={item.ayat_akhir}
                              onChange={(e) =>
                                updateDraft(item.key, {
                                  ayat_akhir: e.target.value,
                                })
                              }
                              placeholder={`Maks ${selectedSurah.jumlah_ayat}`}
                              className="h-10 w-full rounded-lg border border-[#DBEAFE] bg-white px-2.5 text-xs text-[#0B2557] focus:border-[#1E5BD6] focus:outline-none"
                            />
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {/* Catatan Bebas Guru */}
        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <label
            htmlFor="catatan-guru"
            className="block text-xs font-bold text-[#0B2557]"
          >
            Catatan Bebas Guru
          </label>
          <p className="mt-0.5 text-[11px] text-[#5B6B8C]">
            Tulis kendala siswa, tindak lanjut, atau tugas rumah (PR).
          </p>
          <textarea
            id="catatan-guru"
            rows={3}
            value={catatanGuru}
            onChange={(e) => setCatatanGuru(e.target.value)}
            placeholder="Contoh: Sebagian siswa masih perlu latihan panjang mad thabi'i..."
            className="mt-2.5 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 py-2.5 text-xs leading-relaxed text-[#0B2557] placeholder:text-[#5B6B8C]/70 focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
          />
        </section>

        {/* Tombol Simpan */}
        <button
          type="button"
          disabled={isSaving || isLoadingDate}
          onClick={handleSave}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1E5BD6] px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1643A8] active:scale-[0.99] disabled:opacity-70"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Menyimpan Agenda...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>Simpan Agenda Kelas</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
