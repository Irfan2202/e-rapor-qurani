"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import {
  Check,
  Download,
  Loader2,
  Pencil,
  Plus,
  Search,
  Upload,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  JenisKelamin,
  KelasOption,
  SiswaListItem,
  StatusSiswa,
} from "@/lib/types";
import {
  siswaFormSchema,
  siswaImportRowSchema,
} from "@/lib/validations/siswa";

interface SiswaClientProps {
  initialSiswa: SiswaListItem[];
  kelasList: KelasOption[];
  tahunAjaranLabel: string | null;
  loadError: string | null;
}

type DuplicateStrategy = "skip" | "upsert";

interface FormState {
  nis: string;
  nama: string;
  tgl_lahir: string;
  jenis_kelamin: "" | JenisKelamin;
  alamat: string;
  nama_wali: string;
  wa_wali: string;
  level_fkq: string;
  juz_aktif: string;
  status: StatusSiswa;
  kelas_ids: string[];
}

const EMPTY_FORM: FormState = {
  nis: "",
  nama: "",
  tgl_lahir: "",
  jenis_kelamin: "",
  alamat: "",
  nama_wali: "",
  wa_wali: "",
  level_fkq: "1",
  juz_aktif: "30",
  status: "aktif",
  kelas_ids: [],
};

const STATUS_BADGE: Record<StatusSiswa, string> = {
  aktif: "bg-[#DCFCE7] text-[#15803D]",
  nonaktif: "bg-[#F1F5F9] text-[#5B6B8C]",
  lulus: "bg-[#EAF2FE] text-[#1E5BD6]",
};

const STATUS_LABEL: Record<StatusSiswa, string> = {
  aktif: "Aktif",
  nonaktif: "Nonaktif",
  lulus: "Lulus",
};

function getCellString(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = row[key];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return String(val).trim();
    }
  }
  return "";
}

function normalizeStatus(raw: string): StatusSiswa {
  const lower = raw.trim().toLowerCase();
  if (lower === "nonaktif" || lower === "tidak aktif" || lower === "non-aktif") {
    return "nonaktif";
  }
  if (lower === "lulus") {
    return "lulus";
  }
  return "aktif";
}

function normalizeRowKeys(rawRow: Record<string, unknown>): Record<string, unknown> {
  const normalized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rawRow)) {
    normalized[key.trim().toLowerCase()] = value;
  }
  return normalized;
}

export function SiswaClient({
  initialSiswa,
  kelasList,
  tahunAjaranLabel,
  loadError,
}: SiswaClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [siswaList, setSiswaList] = useState<SiswaListItem[]>(initialSiswa);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"semua" | StatusSiswa>("semua");
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(loadError ? { type: "error", text: loadError } : null);

  // Modal Tambah/Edit
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Modal Import Excel
  const [importOpen, setImportOpen] = useState(false);
  const [duplicateStrategy, setDuplicateStrategy] =
    useState<DuplicateStrategy>("skip");
  const [isImporting, setIsImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    added: number;
    updated: number;
    skipped: number;
    failed: number;
    errors: string[];
  } | null>(null);

  const filteredSiswa = useMemo(() => {
    const q = search.trim().toLowerCase();
    return siswaList.filter((item) => {
      const matchStatus =
        statusFilter === "semua" || item.status === statusFilter;
      const matchQuery =
        q === "" ||
        item.nama.toLowerCase().includes(q) ||
        item.nis.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [siswaList, search, statusFilter]);

  const counts = useMemo(() => {
    return {
      semua: siswaList.length,
      aktif: siswaList.filter((s) => s.status === "aktif").length,
      nonaktif: siswaList.filter((s) => s.status === "nonaktif").length,
      lulus: siswaList.filter((s) => s.status === "lulus").length,
    };
  }, [siswaList]);

  async function refreshSiswaFromServer() {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("siswa")
      .select(
        "id, nis, nama, tgl_lahir, jenis_kelamin, alamat, nama_wali, wa_wali, level_fkq, juz_aktif, status, kelas_siswa(kelas_id, kelas(nama))"
      )
      .order("nama", { ascending: true });

    if (error || !data) {
      router.refresh();
      return;
    }

    const mapped: SiswaListItem[] = data.map((row) => {
      const rel = (row.kelas_siswa ?? []) as Array<{
        kelas_id: string;
        kelas: { nama: string } | { nama: string }[] | null;
      }>;
      const kelasIds = rel.map((r) => r.kelas_id);
      const kelasNames = rel
        .map((r) =>
          Array.isArray(r.kelas) ? r.kelas[0]?.nama : r.kelas?.nama
        )
        .filter((name): name is string => Boolean(name));
      const existing = siswaList.find((s) => s.id === row.id);

      return {
        id: row.id,
        nis: row.nis,
        nama: row.nama,
        tgl_lahir: row.tgl_lahir,
        jenis_kelamin: row.jenis_kelamin as JenisKelamin | null,
        alamat: row.alamat,
        nama_wali: row.nama_wali,
        wa_wali: row.wa_wali,
        level_fkq: row.level_fkq,
        juz_aktif: row.juz_aktif,
        status: row.status as StatusSiswa,
        kelas_ids: kelasIds,
        kelas_names: kelasNames,
        kehadiran_persen: existing?.kehadiran_persen ?? null,
      };
    });

    setSiswaList(mapped);
    router.refresh();
  }

  function openAddModal() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function openEditModal(item: SiswaListItem) {
    setEditingId(item.id);
    setForm({
      nis: item.nis,
      nama: item.nama,
      tgl_lahir: item.tgl_lahir ?? "",
      jenis_kelamin: item.jenis_kelamin ?? "",
      alamat: item.alamat ?? "",
      nama_wali: item.nama_wali ?? "",
      wa_wali: item.wa_wali ?? "",
      level_fkq: String(item.level_fkq),
      juz_aktif: String(item.juz_aktif),
      status: item.status,
      kelas_ids: item.kelas_ids,
    });
    setFieldErrors({});
    setFormError(null);
    setFormOpen(true);
  }

  function toggleKelasSelection(kelasId: string) {
    setForm((prev) => {
      const exists = prev.kelas_ids.includes(kelasId);
      return {
        ...prev,
        kelas_ids: exists
          ? prev.kelas_ids.filter((id) => id !== kelasId)
          : [...prev.kelas_ids, kelasId],
      };
    });
  }

  async function handleSaveSiswa(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const parsed = siswaFormSchema.safeParse({
      nis: form.nis,
      nama: form.nama,
      tgl_lahir: form.tgl_lahir || null,
      jenis_kelamin: form.jenis_kelamin || null,
      alamat: form.alamat || null,
      nama_wali: form.nama_wali || null,
      wa_wali: form.wa_wali || null,
      level_fkq: form.level_fkq,
      juz_aktif: form.juz_aktif,
      status: form.status,
      kelas_ids: form.kelas_ids,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) {
          errs[key] = issue.message;
        }
      }
      setFieldErrors(errs);
      return;
    }

    const values = parsed.data;
    const duplicateLocal = siswaList.find(
      (s) =>
        s.nis.toLowerCase() === values.nis.toLowerCase() && s.id !== editingId
    );
    if (duplicateLocal) {
      setFieldErrors({ nis: "NIS sudah terdaftar pada siswa lain." });
      return;
    }

    setIsSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        nis: values.nis,
        nama: values.nama,
        tgl_lahir: values.tgl_lahir || null,
        jenis_kelamin: values.jenis_kelamin || null,
        alamat: values.alamat || null,
        nama_wali: values.nama_wali || null,
        wa_wali: values.wa_wali || null,
        level_fkq: values.level_fkq,
        juz_aktif: values.juz_aktif,
        status: values.status,
      };

      let targetSiswaId = editingId;

      if (editingId) {
        const { error } = await supabase
          .from("siswa")
          .update(payload)
          .eq("id", editingId);
        if (error) {
          if (error.code === "23505") {
            setFieldErrors({ nis: "NIS sudah terdaftar di database." });
          } else {
            setFormError(error.message);
          }
          return;
        }
      } else {
        const { data: inserted, error } = await supabase
          .from("siswa")
          .insert(payload)
          .select("id")
          .single();

        if (error || !inserted) {
          if (error?.code === "23505") {
            setFieldErrors({ nis: "NIS sudah terdaftar di database." });
          } else {
            setFormError(error?.message ?? "Gagal menambahkan data siswa.");
          }
          return;
        }
        targetSiswaId = inserted.id;
      }

      if (targetSiswaId) {
        const { error: deleteRelError } = await supabase
          .from("kelas_siswa")
          .delete()
          .eq("siswa_id", targetSiswaId);

        if (deleteRelError) {
          setFormError(`Siswa tersimpan, namun gagal memperbarui kelas: ${deleteRelError.message}`);
          return;
        }

        if (values.kelas_ids.length > 0) {
          const relations = values.kelas_ids.map((kelasId) => ({
            siswa_id: targetSiswaId,
            kelas_id: kelasId,
          }));
          const { error: insertRelError } = await supabase
            .from("kelas_siswa")
            .insert(relations);
          if (insertRelError) {
            setFormError(`Siswa tersimpan, namun gagal menambah relasi kelas: ${insertRelError.message}`);
            return;
          }
        }
      }

      await refreshSiswaFromServer();
      setFormOpen(false);
      setBanner({
        type: "success",
        text: editingId
          ? `Data siswa ${values.nama} berhasil diperbarui.`
          : `Siswa baru ${values.nama} berhasil ditambahkan.`,
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan."
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleExportExcel() {
    const rows = filteredSiswa.map((s) => ({
      NIS: s.nis,
      Nama: s.nama,
      Kelas: s.kelas_names.length > 0 ? s.kelas_names.join(", ") : "-",
      "Level FKQ": s.level_fkq,
      "Juz Aktif": s.juz_aktif,
      Kehadiran:
        s.kehadiran_persen !== null ? `${s.kehadiran_persen}%` : "-",
      Status: STATUS_LABEL[s.status],
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet["!cols"] = [
      { wch: 14 },
      { wch: 28 },
      { wch: 28 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Siswa");

    const dateTag = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `data-siswa-imam-malik-${dateTag}.xlsx`);
    setBanner({
      type: "success",
      text: `${rows.length} data siswa berhasil diekspor ke Excel (.xlsx).`,
    });
  }

  async function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportSummary(null);
    let added = 0;
    let updated = 0;
    let skipped = 0;
    let failed = 0;
    const errors: string[] = [];

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        setImportSummary({
          added: 0,
          updated: 0,
          skipped: 0,
          failed: 1,
          errors: ["Berkas Excel tidak memiliki sheet yang dapat dibaca."],
        });
        return;
      }

      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        workbook.Sheets[firstSheet],
        { defval: "" }
      );

      if (rawRows.length === 0) {
        setImportSummary({
          added: 0,
          updated: 0,
          skipped: 0,
          failed: 1,
          errors: ["Berkas Excel kosong (tidak ada baris data)."],
        });
        return;
      }

      const supabase = createClient();
      const { data: existingData, error: existingErr } = await supabase
        .from("siswa")
        .select("id, nis");

      if (existingErr) {
        setImportSummary({
          added: 0,
          updated: 0,
          skipped: 0,
          failed: rawRows.length,
          errors: [`Gagal memeriksa data existing: ${existingErr.message}`],
        });
        return;
      }

      const existingMap = new Map<string, string>();
      for (const row of existingData ?? []) {
        existingMap.set(row.nis.trim().toLowerCase(), row.id);
      }

      const kelasNameMap = new Map<string, string>();
      for (const k of kelasList) {
        kelasNameMap.set(k.nama.trim().toLowerCase(), k.id);
      }

      const seenInFile = new Set<string>();

      for (let i = 0; i < rawRows.length; i++) {
        const rowNum = i + 2;
        const norm = normalizeRowKeys(rawRows[i]);

        const rawNis = getCellString(norm, ["nis"]);
        const rawNama = getCellString(norm, ["nama", "nama siswa", "name"]);
        const rawLevel = getCellString(norm, ["level fkq", "level_fkq", "fkq", "level"]);
        const rawJuz = getCellString(norm, ["juz aktif", "juz_aktif", "juz"]);
        const rawStatus = getCellString(norm, ["status", "status aktif"]);
        const rawKelas = getCellString(norm, ["kelas", "program"]);
        const rawNamaWali = getCellString(norm, ["nama wali", "nama_wali", "wali"]);
        const rawWaWali = getCellString(norm, ["wa wali", "wa_wali", "no wa", "whatsapp"]);

        const parsed = siswaImportRowSchema.safeParse({
          nis: rawNis,
          nama: rawNama,
          level_fkq: rawLevel || 1,
          juz_aktif: rawJuz || 30,
          status: normalizeStatus(rawStatus),
        });

        if (!parsed.success) {
          failed++;
          errors.push(
            `Baris ${rowNum}: ${parsed.error.issues.map((x) => x.message).join(", ")}`
          );
          continue;
        }

        const rowVal = parsed.data;
        const nisKey = rowVal.nis.toLowerCase();

        if (seenInFile.has(nisKey)) {
          if (duplicateStrategy === "skip") {
            skipped++;
            continue;
          }
        }
        seenInFile.add(nisKey);

        const existingId = existingMap.get(nisKey);
        const payload: {
          nis: string;
          nama: string;
          level_fkq: number;
          juz_aktif: number;
          status: StatusSiswa;
          nama_wali?: string;
          wa_wali?: string;
        } = {
          nis: rowVal.nis,
          nama: rowVal.nama,
          level_fkq: rowVal.level_fkq,
          juz_aktif: rowVal.juz_aktif,
          status: rowVal.status,
        };
        if (rawNamaWali) payload.nama_wali = rawNamaWali;
        if (rawWaWali) payload.wa_wali = rawWaWali;

        let targetId = existingId;

        if (existingId) {
          if (duplicateStrategy === "skip") {
            skipped++;
            continue;
          }
          const { error: updErr } = await supabase
            .from("siswa")
            .update(payload)
            .eq("id", existingId);

          if (updErr) {
            failed++;
            errors.push(`Baris ${rowNum} (${rowVal.nis}): ${updErr.message}`);
            continue;
          }
          updated++;
        } else {
          const { data: ins, error: insErr } = await supabase
            .from("siswa")
            .insert(payload)
            .select("id")
            .single();

          if (insErr || !ins) {
            failed++;
            errors.push(
              `Baris ${rowNum} (${rowVal.nis}): ${insErr?.message ?? "Gagal insert"}`
            );
            continue;
          }
          targetId = ins.id;
          existingMap.set(nisKey, ins.id);
          added++;
        }

        // Hubungkan kelas jika nama kelas cocok dengan daftar kelas
        if (targetId && rawKelas && rawKelas !== "-") {
          const tokens = rawKelas
            .split(/[,;/]/)
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean);
          const matchedKelasIds = tokens
            .map((token) => kelasNameMap.get(token))
            .filter((id): id is string => Boolean(id));

          if (matchedKelasIds.length > 0) {
            const relRows = matchedKelasIds.map((kelasId) => ({
              siswa_id: targetId,
              kelas_id: kelasId,
            }));
            await supabase
              .from("kelas_siswa")
              .upsert(relRows, { onConflict: "kelas_id,siswa_id" });
          }
        }
      }

      await refreshSiswaFromServer();
      setImportSummary({ added, updated, skipped, failed, errors });
      const summaryText =
        duplicateStrategy === "upsert"
          ? `${added} ditambahkan, ${updated} diperbarui, ${skipped} dilewati, ${failed} gagal`
          : `${added} ditambahkan, ${skipped} dilewati, ${failed} gagal`;
      setBanner({
        type: failed > 0 && added === 0 && updated === 0 ? "error" : "success",
        text: `Hasil import: ${summaryText}.`,
      });
    } catch (err) {
      setImportSummary({
        added,
        updated,
        skipped,
        failed: failed + 1,
        errors: [
          ...errors,
          err instanceof Error ? err.message : "Gagal membaca berkas Excel.",
        ],
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  return (
    <div className="flex flex-1 flex-col pb-6">
      {/* Header */}
      <header className="bg-[#1E5BD6] px-5 pb-5 pt-8 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#DBEAFE]">
            Modul M9
          </span>
          {tahunAjaranLabel ? (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-[#DBEAFE]">
              {tahunAjaranLabel}
            </span>
          ) : null}
        </div>
        <h1 className="mt-2 text-xl font-extrabold">Data Siswa</h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          Kelola data siswa, kelas, serta Export/Import Excel (.xlsx).
        </p>

        {/* Action Buttons */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={openAddModal}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#F97316] px-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#EA660C]"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Tambah</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredSiswa.length === 0}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-white/15 px-2.5 text-xs font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25 disabled:opacity-50"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setImportSummary(null);
              setImportOpen(true);
            }}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-white/15 px-2.5 text-xs font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25"
          >
            <Upload className="h-4 w-4 shrink-0" />
            <span>Import</span>
          </button>
        </div>
      </header>

      <div className="space-y-3 px-4 pt-4">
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

        {/* Pencarian */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B8C]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa atau NIS..."
            className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-white pl-10 pr-4 text-sm text-[#0B2557] shadow-sm placeholder:text-[#5B6B8C]/70 focus:border-[#1E5BD6] focus:outline-none focus:ring-2 focus:ring-[#1E5BD6]/20"
          />
        </div>

        {/* Filter Status */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(["semua", "aktif", "nonaktif", "lulus"] as const).map((st) => {
            const active = statusFilter === st;
            const label = st === "semua" ? "Semua" : STATUS_LABEL[st];
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#1E5BD6] text-white shadow-sm"
                    : "border border-[#DBEAFE] bg-white text-[#5B6B8C] hover:border-[#3B7BF0]"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#EAF2FE] text-[#1E5BD6]"
                  }`}
                >
                  {counts[st]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Daftar Siswa */}
        {filteredSiswa.length === 0 ? (
          <div className="rounded-2xl border border-[#DBEAFE] bg-white px-4 py-10 text-center shadow-sm">
            <Users className="mx-auto h-9 w-9 text-[#3B7BF0]/60" />
            <p className="mt-2 text-sm font-bold text-[#0B2557]">
              Belum ada data siswa
            </p>
            <p className="mt-1 text-xs text-[#5B6B8C]">
              {search || statusFilter !== "semua"
                ? "Tidak ada siswa yang sesuai dengan pencarian atau filter."
                : "Tambahkan siswa baru atau import dari berkas Excel (.xlsx)."}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredSiswa.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-[#DBEAFE] bg-white p-3.5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#5B6B8C]">
                        NIS {item.nis}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[item.status]}`}
                      >
                        {STATUS_LABEL[item.status]}
                      </span>
                    </div>
                    <h2 className="mt-0.5 truncate text-sm font-bold text-[#0B2557]">
                      {item.nama}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    aria-label={`Edit ${item.nama}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FE] text-[#1E5BD6] transition-colors hover:bg-[#DBEAFE]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>

                {/* Badges Level FKQ, Juz Aktif, Kehadiran */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-lg bg-[#EAF2FE] px-2 py-1 text-[11px] font-bold text-[#1E5BD6]">
                    FKQ Lv {item.level_fkq}
                  </span>
                  <span className="rounded-lg bg-[#FFEDD5] px-2 py-1 text-[11px] font-bold text-[#C2570A]">
                    Juz {item.juz_aktif}
                  </span>
                  {item.kehadiran_persen !== null ? (
                    <span className="rounded-lg bg-[#F0FDF4] px-2 py-1 text-[11px] font-semibold text-[#15803D]">
                      Hadir {item.kehadiran_persen}%
                    </span>
                  ) : null}
                  {item.kelas_names.map((namaKelas) => (
                    <span
                      key={namaKelas}
                      className="rounded-lg border border-[#DBEAFE] bg-[#F4F8FF] px-2 py-1 text-[10px] font-semibold text-[#0E2E6E]"
                    >
                      {namaKelas}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Siswa */}
      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B2557]/40 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#0B2557]">
                {editingId ? "Edit Data Siswa" : "Tambah Siswa Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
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

            <form onSubmit={handleSaveSiswa} className="space-y-3" noValidate>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    NIS <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.nis}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, nis: e.target.value }))
                    }
                    placeholder="2026001"
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  />
                  {fieldErrors.nis ? (
                    <p className="mt-1 text-[11px] text-[#DC2626]">
                      {fieldErrors.nis}
                    </p>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as StatusSiswa,
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                    <option value="lulus">Lulus</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                  Nama Lengkap <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  value={form.nama}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, nama: e.target.value }))
                  }
                  placeholder="Nama lengkap siswa"
                  className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                />
                {fieldErrors.nama ? (
                  <p className="mt-1 text-[11px] text-[#DC2626]">
                    {fieldErrors.nama}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    Level FKQ (1–6)
                  </label>
                  <select
                    value={form.level_fkq}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, level_fkq: e.target.value }))
                    }
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6].map((lv) => (
                      <option key={lv} value={String(lv)}>
                        Level {lv}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    Juz Aktif (1–30)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={form.juz_aktif}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, juz_aktif: e.target.value }))
                    }
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  />
                  {fieldErrors.juz_aktif ? (
                    <p className="mt-1 text-[11px] text-[#DC2626]">
                      {fieldErrors.juz_aktif}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    Jenis Kelamin
                  </label>
                  <select
                    value={form.jenis_kelamin}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        jenis_kelamin: e.target.value as "" | JenisKelamin,
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  >
                    <option value="">Pilih</option>
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    value={form.tgl_lahir}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, tgl_lahir: e.target.value }))
                    }
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    Nama Wali
                  </label>
                  <input
                    type="text"
                    value={form.nama_wali}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, nama_wali: e.target.value }))
                    }
                    placeholder="Nama orang tua/wali"
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                    No. WA Wali
                  </label>
                  <input
                    type="tel"
                    value={form.wa_wali}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, wa_wali: e.target.value }))
                    }
                    placeholder="62812..."
                    className="h-11 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B2557]">
                  Alamat
                </label>
                <textarea
                  rows={2}
                  value={form.alamat}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, alamat: e.target.value }))
                  }
                  placeholder="Alamat tempat tinggal siswa"
                  className="w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 py-2 text-sm text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Multi-select Relasi Kelas (kelas_siswa) */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0B2557]">
                  Program / Kelas yang Diikuti (boleh pilih lebih dari satu)
                </label>
                {kelasList.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#DBEAFE] bg-[#F4F8FF] px-3 py-2.5 text-xs text-[#5B6B8C]">
                    Belum ada data kelas tersedia pada tahun ajaran aktif.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {kelasList.map((k) => {
                      const checked = form.kelas_ids.includes(k.id);
                      const isTahfiz = k.program === "Tahfiz";
                      return (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => toggleKelasSelection(k.id)}
                          className={`flex min-h-[42px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                            checked
                              ? isTahfiz
                                ? "border-[#F97316] bg-[#FFEDD5]/60 text-[#0B2557]"
                                : "border-[#1E5BD6] bg-[#EAF2FE] text-[#0B2557]"
                              : "border-[#DBEAFE] bg-white text-[#5B6B8C]"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                                checked
                                  ? isTahfiz
                                    ? "border-[#F97316] bg-[#F97316] text-white"
                                    : "border-[#1E5BD6] bg-[#1E5BD6] text-white"
                                  : "border-[#CBD5E1] bg-white"
                              }`}
                            >
                              {checked ? <Check className="h-3.5 w-3.5" /> : null}
                            </span>
                            <span className="font-semibold">{k.nama}</span>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isTahfiz
                                ? "bg-[#FFEDD5] text-[#C2570A]"
                                : "bg-[#DBEAFE] text-[#1E5BD6]"
                            }`}
                          >
                            {k.program}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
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
                    <span>Simpan</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Import Excel */}
      {importOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B2557]/40 sm:items-center">
          <div className="w-full max-w-[430px] rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#0B2557]">
                Import Data Siswa (.xlsx)
              </h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                aria-label="Tutup import"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4F8FF] text-[#5B6B8C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[#5B6B8C]">
              Kolom minimal: <strong>NIS</strong>, <strong>Nama</strong>,{" "}
              <strong>Level FKQ</strong>, <strong>Juz Aktif</strong>,{" "}
              <strong>Status</strong>. Kolom opsional: <strong>Kelas</strong>,{" "}
              <strong>Nama Wali</strong>, <strong>WA Wali</strong>.
            </p>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-bold text-[#0B2557]">
                Jika ditemukan NIS duplikat:
              </p>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 py-2 text-xs">
                <input
                  type="radio"
                  name="dupStrategy"
                  value="skip"
                  checked={duplicateStrategy === "skip"}
                  onChange={() => setDuplicateStrategy("skip")}
                  className="accent-[#1E5BD6]"
                />
                <span>
                  <strong className="block text-[#0B2557]">
                    Lewati (Skip)
                  </strong>
                  <span className="text-[#5B6B8C]">
                    Biarkan data lama tanpa menimpa.
                  </span>
                </span>
              </label>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 py-2 text-xs">
                <input
                  type="radio"
                  name="dupStrategy"
                  value="upsert"
                  checked={duplicateStrategy === "upsert"}
                  onChange={() => setDuplicateStrategy("upsert")}
                  className="accent-[#1E5BD6]"
                />
                <span>
                  <strong className="block text-[#0B2557]">
                    Perbarui (Update/Upsert)
                  </strong>
                  <span className="text-[#5B6B8C]">
                    Perbarui data siswa berdasarkan NIS yang sama.
                  </span>
                </span>
              </label>
            </div>

            <div className="mt-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleImportFile}
                disabled={isImporting}
                className="hidden"
              />
              <button
                type="button"
                disabled={isImporting}
                onClick={() => fileInputRef.current?.click()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1E5BD6] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#1643A8] disabled:opacity-70"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Memproses berkas...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    <span>Pilih Berkas Excel (.xlsx)</span>
                  </>
                )}
              </button>
            </div>

            {importSummary ? (
              <div className="mt-4 rounded-xl border border-[#DBEAFE] bg-[#EAF2FE] p-3 text-xs text-[#0E2E6E]">
                <p className="font-bold">Ringkasan Hasil Import:</p>
                <p className="mt-1">
                  <strong>{importSummary.added}</strong> ditambahkan,{" "}
                  {duplicateStrategy === "upsert" ? (
                    <>
                      <strong>{importSummary.updated}</strong> diperbarui,{" "}
                    </>
                  ) : null}
                  <strong>{importSummary.skipped}</strong> dilewati,{" "}
                  <strong>{importSummary.failed}</strong> gagal.
                </p>
                {importSummary.errors.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-[#DC2626]">
                    {importSummary.errors.slice(0, 5).map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
