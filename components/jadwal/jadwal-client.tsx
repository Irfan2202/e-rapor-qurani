"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  GuruOption,
  HariType,
  JadwalListItem,
  KelasOption,
  ProgramKelas,
} from "@/lib/types";
import { jadwalFormSchema } from "@/lib/validations/jadwal";

interface JadwalClientProps {
  initialJadwalList: JadwalListItem[];
  initialKelasList: KelasOption[];
  guruList: GuruOption[];
  isAdmin: boolean;
  activeTahunAjaranId: string | null;
  tahunAjaranLabel: string | null;
  loadError: string | null;
}

const HARI_TABS: HariType[] = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

interface FormState {
  kelas_mode: "existing" | "new";
  kelas_id: string;
  kelas_nama_baru: string;
  level_juz: string;
  program: ProgramKelas;
  hari: Exclude<HariType, "Ahad">;
  jam_mulai: string;
  jam_selesai: string;
  guru_id: string;
  ruang: string;
}

function getDefaultDay(): Exclude<HariType, "Ahad"> {
  const jsDay = new Date().getDay();
  const map: Record<number, Exclude<HariType, "Ahad">> = {
    1: "Senin",
    2: "Selasa",
    3: "Rabu",
    4: "Kamis",
    5: "Jumat",
    6: "Sabtu",
  };
  return map[jsDay] ?? "Senin";
}

function formatTime(timeStr: string): string {
  return timeStr.slice(0, 5);
}

function toDbTime(timeStr: string): string {
  return timeStr.length === 5 ? `${timeStr}:00` : timeStr;
}

export function JadwalClient({
  initialJadwalList,
  initialKelasList,
  guruList,
  isAdmin,
  activeTahunAjaranId,
  tahunAjaranLabel,
  loadError,
}: JadwalClientProps) {
  const router = useRouter();
  const [jadwalList, setJadwalList] =
    useState<JadwalListItem[]>(initialJadwalList);
  const [kelasList, setKelasList] = useState<KelasOption[]>(initialKelasList);
  const [selectedDay, setSelectedDay] =
    useState<Exclude<HariType, "Ahad">>(getDefaultDay);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(loadError ? { type: "error", text: loadError } : null);

  // Modal Tambah/Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<JadwalListItem | null>(null);
  const [form, setForm] = useState<FormState>({
    kelas_mode: initialKelasList.length > 0 ? "existing" : "new",
    kelas_id: initialKelasList[0]?.id ?? "",
    kelas_nama_baru: "",
    level_juz: "",
    program: initialKelasList[0]?.program ?? "FKQ",
    hari: "Senin",
    jam_mulai: "07:30",
    jam_selesai: "09:00",
    guru_id: "",
    ruang: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete state
  const [deletingItem, setDeletingItem] = useState<JadwalListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const dayCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const h of HARI_TABS) counts[h] = 0;
    for (const item of jadwalList) {
      counts[item.hari] = (counts[item.hari] ?? 0) + 1;
    }
    return counts;
  }, [jadwalList]);

  const filtered = useMemo(
    () =>
      jadwalList
        .filter((item) => item.hari === selectedDay)
        .sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai)),
    [jadwalList, selectedDay]
  );

  async function refreshFromServer() {
    const supabase = createClient();
    const [jadwalRes, ksRes, kelasRes] = await Promise.all([
      supabase
        .from("jadwal")
        .select(
          "id, kelas_id, hari, jam_mulai, jam_selesai, ruang, kelas:kelas_id(id, nama, program, level_juz, ruang, guru_id, guru:guru_id(nama))"
        )
        .order("jam_mulai", { ascending: true }),
      supabase.from("kelas_siswa").select("kelas_id"),
      supabase
        .from("kelas")
        .select("id, nama, program, level_juz, ruang, guru_id")
        .order("program", { ascending: true })
        .order("nama", { ascending: true }),
    ]);

    if (kelasRes.data) {
      setKelasList(
        kelasRes.data.map((k) => ({
          id: k.id,
          nama: k.nama,
          program: k.program as ProgramKelas,
          level_juz: k.level_juz,
          ruang: k.ruang,
          guru_id: k.guru_id,
        }))
      );
    }

    if (jadwalRes.data) {
      const countMap = new Map<string, number>();
      for (const row of ksRes.data ?? []) {
        countMap.set(row.kelas_id, (countMap.get(row.kelas_id) ?? 0) + 1);
      }

      const mapped = jadwalRes.data
        .map((row) => {
          const kelasRaw = row.kelas as
            | {
                id: string;
                nama: string;
                program: string;
                level_juz: string | null;
                ruang: string | null;
                guru_id: string | null;
                guru: { nama: string } | { nama: string }[] | null;
              }
            | {
                id: string;
                nama: string;
                program: string;
                level_juz: string | null;
                ruang: string | null;
                guru_id: string | null;
                guru: { nama: string } | { nama: string }[] | null;
              }[]
            | null;

          const k = Array.isArray(kelasRaw) ? kelasRaw[0] : kelasRaw;
          if (!k) return null;

          const guruNama = Array.isArray(k.guru)
            ? k.guru[0]?.nama ?? null
            : k.guru?.nama ?? null;

          return {
            id: row.id,
            kelas_id: row.kelas_id,
            hari: row.hari as HariType,
            jam_mulai: row.jam_mulai,
            jam_selesai: row.jam_selesai,
            ruang: row.ruang ?? k.ruang,
            kelas_nama: k.nama,
            program: k.program as ProgramKelas,
            level_juz: k.level_juz,
            guru_id: k.guru_id ?? null,
            guru_nama: guruNama,
            jumlah_siswa: countMap.get(row.kelas_id) ?? 0,
          };
        })
        .filter((item): item is JadwalListItem => item !== null);

      setJadwalList(mapped);
    }

    router.refresh();
  }

  function openAddModal() {
    const firstKelas = kelasList[0];
    setEditingItem(null);
    setFieldErrors({});
    setFormError(null);
    setForm({
      kelas_mode: firstKelas ? "existing" : "new",
      kelas_id: firstKelas?.id ?? "",
      kelas_nama_baru: "",
      level_juz: firstKelas?.level_juz ?? "",
      program: firstKelas?.program ?? "FKQ",
      hari: selectedDay,
      jam_mulai: "07:30",
      jam_selesai: "09:00",
      guru_id: firstKelas?.guru_id ?? "",
      ruang: firstKelas?.ruang ?? "",
    });
    setModalOpen(true);
  }

  function openEditModal(item: JadwalListItem) {
    setEditingItem(item);
    setFieldErrors({});
    setFormError(null);
    setForm({
      kelas_mode: "existing",
      kelas_id: item.kelas_id,
      kelas_nama_baru: "",
      level_juz: item.level_juz ?? "",
      program: item.program,
      hari: item.hari === "Ahad" ? "Senin" : item.hari,
      jam_mulai: formatTime(item.jam_mulai),
      jam_selesai: formatTime(item.jam_selesai),
      guru_id: item.guru_id ?? "",
      ruang: item.ruang ?? "",
    });
    setModalOpen(true);
  }

  function handleSelectExistingKelas(kelasId: string) {
    const k = kelasList.find((x) => x.id === kelasId);
    setForm((prev) => ({
      ...prev,
      kelas_id: kelasId,
      program: k?.program ?? prev.program,
      level_juz: k?.level_juz ?? prev.level_juz,
      guru_id: k?.guru_id ?? prev.guru_id,
      ruang: k?.ruang ?? prev.ruang,
    }));
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const parsed = jadwalFormSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    const values = parsed.data;
    setIsSaving(true);

    try {
      const supabase = createClient();
      let targetKelasId = values.kelas_id ?? "";

      if (values.kelas_mode === "new") {
        if (!activeTahunAjaranId) {
          setFormError(
            "Tidak ada tahun ajaran aktif untuk membuat kelas baru."
          );
          return;
        }
        const { data: createdKelas, error: kelasErr } = await supabase
          .from("kelas")
          .insert({
            tahun_ajaran_id: activeTahunAjaranId,
            nama: values.kelas_nama_baru ?? "",
            program: values.program,
            level_juz: values.level_juz || null,
            guru_id: values.guru_id || null,
            ruang: values.ruang,
          })
          .select("id")
          .single();

        if (kelasErr || !createdKelas) {
          setFormError(
            `Gagal membuat kelas baru: ${kelasErr?.message ?? "Error"}`
          );
          return;
        }
        targetKelasId = createdKelas.id;
      } else {
        // Sinkronkan program, level_juz, guru_id, dan ruang pada kelas terpilih
        const { error: updKelasErr } = await supabase
          .from("kelas")
          .update({
            program: values.program,
            level_juz: values.level_juz || null,
            guru_id: values.guru_id || null,
            ruang: values.ruang,
          })
          .eq("id", targetKelasId);

        if (updKelasErr) {
          setFormError(`Gagal memperbarui info kelas: ${updKelasErr.message}`);
          return;
        }
      }

      const jadwalPayload = {
        kelas_id: targetKelasId,
        hari: values.hari,
        jam_mulai: toDbTime(values.jam_mulai),
        jam_selesai: toDbTime(values.jam_selesai),
        ruang: values.ruang,
      };

      if (editingItem) {
        const { error: updErr } = await supabase
          .from("jadwal")
          .update(jadwalPayload)
          .eq("id", editingItem.id);

        if (updErr) {
          setFormError(`Gagal memperbarui jadwal: ${updErr.message}`);
          return;
        }
      } else {
        const { error: insErr } = await supabase
          .from("jadwal")
          .insert(jadwalPayload);

        if (insErr) {
          setFormError(`Gagal menambah jadwal: ${insErr.message}`);
          return;
        }
      }

      setSelectedDay(values.hari);
      await refreshFromServer();
      setModalOpen(false);
      setBanner({
        type: "success",
        text: editingItem
          ? `Jadwal hari ${values.hari} berhasil diperbarui.`
          : `Jadwal baru hari ${values.hari} berhasil ditambahkan.`,
      });
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan jadwal."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingItem) return;
    setIsDeleting(true);
    setBanner(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("jadwal")
        .delete()
        .eq("id", deletingItem.id);

      if (error) {
        setBanner({
          type: "error",
          text: `Gagal menghapus jadwal: ${error.message}`,
        });
        return;
      }

      setJadwalList((prev) => prev.filter((x) => x.id !== deletingItem.id));
      setBanner({
        type: "success",
        text: `Jadwal ${deletingItem.kelas_nama} (${deletingItem.hari}) berhasil dihapus.`,
      });
      setDeletingItem(null);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="bg-[#1E5BD6] px-5 pb-5 pt-8 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#DBEAFE]">
            Modul M3
          </span>
          {tahunAjaranLabel ? (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-[#DBEAFE]">
              {tahunAjaranLabel}
            </span>
          ) : null}
        </div>

        <div className="mt-2 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold">Jadwal Mengajar</h1>
            <p className="mt-0.5 text-xs text-[#DBEAFE]">
              Pilih hari untuk melihat kelas, absensi, dan agenda pertemuan.
            </p>
          </div>
          {isAdmin ? (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-[#F97316] px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#EA660C]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Jadwal</span>
            </button>
          ) : null}
        </div>

        {/* Legenda Warna */}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-[#DBEAFE]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3B7BF0] ring-1 ring-white/50" />
            <span>FKQ / Tahsin</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#DBEAFE]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F97316] ring-1 ring-white/50" />
            <span>Tahfidzul Qur&apos;an</span>
          </span>
        </div>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {banner ? (
          <div
            role={banner.type === "error" ? "alert" : "status"}
            className={`flex items-start justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
              banner.type === "error"
                ? "border-[#DC2626]/20 bg-[#FEF2F2] text-[#DC2626]"
                : "border-[#15803D]/20 bg-[#F0FDF4] text-[#15803D]"
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Tutup pemberitahuan"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Filter Hari Senin–Sabtu */}
        <div
          role="tablist"
          aria-label="Filter hari mengajar"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {HARI_TABS.map((hari) => {
            const active = selectedDay === hari;
            return (
              <button
                key={hari}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() =>
                  setSelectedDay(hari as Exclude<HariType, "Ahad">)
                }
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#1E5BD6] text-white shadow-sm"
                    : "border border-[#DBEAFE] bg-white text-[#5B6B8C] hover:border-[#3B7BF0]"
                }`}
              >
                <span>{hari}</span>
                {dayCounts[hari] > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[#EAF2FE] text-[#1E5BD6]"
                    }`}
                  >
                    {dayCounts[hari]}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Daftar Kartu Jadwal */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#DBEAFE] bg-white px-4 py-10 text-center shadow-sm">
            <CalendarDays className="mx-auto h-9 w-9 text-[#3B7BF0]/60" />
            <p className="mt-2 text-sm font-bold text-[#0B2557]">
              Tidak ada jadwal hari {selectedDay}
            </p>
            <p className="mt-1 text-xs text-[#5B6B8C]">
              {isAdmin
                ? 'Ketuk tombol "Tambah Jadwal" untuk menambahkan jadwal baru.'
                : "Pilih hari lain untuk melihat jadwal kelas."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const isTahfiz = item.program === "Tahfiz";
              return (
                <article
                  key={item.id}
                  className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${
                    isTahfiz ? "border-[#FED7AA]" : "border-[#DBEAFE]"
                  }`}
                >
                  <div
                    className={`border-l-4 p-4 ${
                      isTahfiz ? "border-l-[#F97316]" : "border-l-[#1E5BD6]"
                    }`}
                  >
                    {/* Header Kartu: Jam, Badge Program & Aksi Admin */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2557]">
                        <Clock
                          className={`h-3.5 w-3.5 ${
                            isTahfiz ? "text-[#F97316]" : "text-[#1E5BD6]"
                          }`}
                        />
                        <span>
                          {formatTime(item.jam_mulai)} –{" "}
                          {formatTime(item.jam_selesai)}
                        </span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            isTahfiz
                              ? "bg-[#FFEDD5] text-[#C2570A]"
                              : "bg-[#EAF2FE] text-[#1E5BD6]"
                          }`}
                        >
                          {item.program}
                        </span>
                        {isAdmin ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              aria-label={`Edit jadwal ${item.kelas_nama}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF2FE] text-[#1E5BD6] hover:bg-[#DBEAFE]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingItem(item)}
                              aria-label={`Hapus jadwal ${item.kelas_nama}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>

                    {/* Nama Kelas & Level/Juz */}
                    <h2 className="mt-2 text-base font-extrabold text-[#0B2557]">
                      {item.kelas_nama}
                    </h2>
                    {item.level_juz ? (
                      <p className="mt-0.5 text-xs font-semibold text-[#5B6B8C]">
                        {item.level_juz}
                      </p>
                    ) : null}

                    {/* Meta Info */}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#5B6B8C]">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        <span>{item.guru_nama ?? "Belum ditentukan"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{item.ruang ?? "Ruang -"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        <span>{item.jumlah_siswa} siswa</span>
                      </span>
                    </div>

                    {/* Akses Cepat Kehadiran & Agenda */}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Link
                        href={`/jadwal/${item.kelas_id}/kehadiran`}
                        className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-white shadow-sm transition-colors ${
                          isTahfiz
                            ? "bg-[#F97316] hover:bg-[#EA660C]"
                            : "bg-[#1E5BD6] hover:bg-[#1643A8]"
                        }`}
                      >
                        <CheckSquare className="h-4 w-4 shrink-0" />
                        <span>Kehadiran</span>
                      </Link>
                      <Link
                        href={`/jadwal/${item.kelas_id}/agenda`}
                        className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-xs font-bold text-[#0E2E6E] transition-colors hover:bg-[#EAF2FE]"
                      >
                        <ClipboardList className="h-4 w-4 shrink-0" />
                        <span>Agenda Kelas</span>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Jadwal (Admin) */}
      {modalOpen && isAdmin ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B2557]/40 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#0B2557]">
                {editingItem ? "Edit Jadwal Mengajar" : "Tambah Jadwal Mengajar"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4F8FF] text-[#5B6B8C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError ? (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] px-3 py-2 text-xs text-[#DC2626]"
              >
                {formError}
              </div>
            ) : null}

            <form onSubmit={handleSave} className="space-y-3" noValidate>
              {/* Mode Kelas: Existing atau Baru */}
              {!editingItem ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, kelas_mode: "existing" }))
                    }
                    className={`min-h-[40px] rounded-xl border text-xs font-bold transition-colors ${
                      form.kelas_mode === "existing"
                        ? "border-[#1E5BD6] bg-[#EAF2FE] text-[#1E5BD6]"
                        : "border-[#DBEAFE] bg-white text-[#5B6B8C]"
                    }`}
                  >
                    Pilih Kelas Ada
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, kelas_mode: "new" }))
                    }
                    className={`min-h-[40px] rounded-xl border text-xs font-bold transition-colors ${
                      form.kelas_mode === "new"
                        ? "border-[#1E5BD6] bg-[#EAF2FE] text-[#1E5BD6]"
                        : "border-[#DBEAFE] bg-white text-[#5B6B8C]"
                    }`}
                  >
                    + Kelas Baru
                  </button>
                </div>
              ) : null}

              {form.kelas_mode === "existing" ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    Kelas / Program <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    value={form.kelas_id}
                    onChange={(e) => handleSelectExistingKelas(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  >
                    {kelasList.length === 0 ? (
                      <option value="">Belum ada kelas</option>
                    ) : (
                      kelasList.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.nama} ({k.program})
                        </option>
                      ))
                    )}
                  </select>
                  {fieldErrors.kelas_id ? (
                    <p className="mt-1 text-[11px] text-[#DC2626]">
                      {fieldErrors.kelas_id}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    Nama Kelas Baru <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.kelas_nama_baru}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        kelas_nama_baru: e.target.value,
                      }))
                    }
                    placeholder="Contoh: Halaqah Tahfiz A"
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  />
                  {fieldErrors.kelas_nama_baru ? (
                    <p className="mt-1 text-[11px] text-[#DC2626]">
                      {fieldErrors.kelas_nama_baru}
                    </p>
                  ) : null}
                </div>
              )}

              {/* Jenis Program (Biru / Oranye) */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#0B2557]">
                  Jenis Program
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(["FKQ", "Tahsin", "Tahfiz"] as const).map((prog) => {
                    const active = form.program === prog;
                    const isTahfizProg = prog === "Tahfiz";
                    return (
                      <button
                        key={prog}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, program: prog }))
                        }
                        className={`min-h-[40px] rounded-xl border text-xs font-bold transition-colors ${
                          active
                            ? isTahfizProg
                              ? "border-[#F97316] bg-[#F97316] text-white"
                              : "border-[#1E5BD6] bg-[#1E5BD6] text-white"
                            : "border-[#DBEAFE] bg-[#F4F8FF] text-[#5B6B8C]"
                        }`}
                      >
                        {prog === "Tahfiz" ? "Tahfidz" : prog}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Level / Juz (opsional) */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                  Level FKQ / Juz (opsional)
                </label>
                <input
                  type="text"
                  value={form.level_juz}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, level_juz: e.target.value }))
                  }
                  placeholder="Contoh: Level 1–2 atau Juz 30"
                  className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Hari */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                  Hari <span className="text-[#DC2626]">*</span>
                </label>
                <select
                  value={form.hari}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      hari: e.target.value as Exclude<HariType, "Ahad">,
                    }))
                  }
                  className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                >
                  {HARI_TABS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* Jam Mulai & Jam Selesai */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    Jam Mulai <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="time"
                    value={form.jam_mulai}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        jam_mulai: e.target.value,
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  />
                  {fieldErrors.jam_mulai ? (
                    <p className="mt-1 text-[11px] text-[#DC2626]">
                      {fieldErrors.jam_mulai}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    Jam Selesai <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="time"
                    value={form.jam_selesai}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        jam_selesai: e.target.value,
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  />
                  {fieldErrors.jam_selesai ? (
                    <p className="mt-1 text-[11px] text-[#DC2626]">
                      {fieldErrors.jam_selesai}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Pengampu / Guru */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                  Pengampu / Guru
                </label>
                <select
                  value={form.guru_id}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, guru_id: e.target.value }))
                  }
                  className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                >
                  <option value="">-- Belum ditentukan --</option>
                  {guruList.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nama}
                    </option>
                  ))}
                </select>
              </div>

              {/* Ruang */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                  Ruang <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  value={form.ruang}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, ruang: e.target.value }))
                  }
                  placeholder="Contoh: Ruang 1A / Masjid Lt. 2"
                  className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                />
                {fieldErrors.ruang ? (
                  <p className="mt-1 text-[11px] text-[#DC2626]">
                    {fieldErrors.ruang}
                  </p>
                ) : null}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex h-11 flex-1 items-center justify-center rounded-xl border border-[#DBEAFE] bg-white text-sm font-semibold text-[#5B6B8C]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1E5BD6] text-sm font-bold text-white shadow-sm hover:bg-[#1643A8] disabled:opacity-70"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan Jadwal</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Konfirmasi Hapus */}
      {deletingItem && isAdmin ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2557]/40 px-4">
          <div className="w-full max-w-[360px] rounded-2xl bg-white p-5 shadow-xl">
            <h2 className="text-base font-extrabold text-[#0B2557]">
              Hapus Jadwal?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5B6B8C]">
              Jadwal <strong>{deletingItem.kelas_nama}</strong> hari{" "}
              <strong>{deletingItem.hari}</strong> ({formatTime(deletingItem.jam_mulai)}–
              {formatTime(deletingItem.jam_selesai)}) akan dihapus secara
              permanen.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingItem(null)}
                className="flex h-10 flex-1 items-center justify-center rounded-xl border border-[#DBEAFE] bg-white text-xs font-semibold text-[#5B6B8C]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#DC2626] text-xs font-bold text-white hover:bg-[#B91C1C] disabled:opacity-70"
              >
                {isDeleting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
