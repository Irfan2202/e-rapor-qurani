import { Suspense } from "react";
import { SiswaClient } from "@/components/siswa/siswa-client";
import { createClient } from "@/lib/supabase/server";
import type {
  JenisKelamin,
  KelasOption,
  ProgramKelas,
  SiswaListItem,
  StatusSiswa,
} from "@/lib/types";

async function SiswaContent() {
  const supabase = await createClient();

  const [taRes, siswaRes, kelasRes, absensiRes] = await Promise.all([
    supabase
      .from("tahun_ajaran")
      .select("id, nama, semester")
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("siswa")
      .select(
        "id, nis, nama, tgl_lahir, jenis_kelamin, alamat, nama_wali, wa_wali, level_fkq, juz_aktif, status, kelas_siswa(kelas_id, kelas(nama))"
      )
      .order("nama", { ascending: true }),
    supabase
      .from("kelas")
      .select("id, nama, program, level_juz, ruang")
      .order("program", { ascending: true })
      .order("nama", { ascending: true }),
    supabase.from("kehadiran").select("siswa_id, status"),
  ]);

  const absensiMap = new Map<string, { total: number; hadir: number }>();
  for (const row of absensiRes.data ?? []) {
    const entry = absensiMap.get(row.siswa_id) ?? { total: 0, hadir: 0 };
    entry.total += 1;
    if (row.status === "H") entry.hadir += 1;
    absensiMap.set(row.siswa_id, entry);
  }

  const initialSiswa: SiswaListItem[] = (siswaRes.data ?? []).map((row) => {
    const rel = (row.kelas_siswa ?? []) as Array<{
      kelas_id: string;
      kelas: { nama: string } | { nama: string }[] | null;
    }>;
    const kelasIds = rel.map((r) => r.kelas_id);
    const kelasNames = rel
      .map((r) => (Array.isArray(r.kelas) ? r.kelas[0]?.nama : r.kelas?.nama))
      .filter((name): name is string => Boolean(name));
    const stat = absensiMap.get(row.id);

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
      kehadiran_persen:
        stat && stat.total > 0
          ? Math.round((stat.hadir / stat.total) * 100)
          : null,
    };
  });

  const kelasList: KelasOption[] = (kelasRes.data ?? []).map((k) => ({
    id: k.id,
    nama: k.nama,
    program: k.program as ProgramKelas,
    level_juz: k.level_juz,
    ruang: k.ruang,
  }));

  const ta = taRes.data;
  const tahunAjaranLabel = ta ? `${ta.nama} • ${ta.semester}` : null;
  const loadError = siswaRes.error ? siswaRes.error.message : null;

  return (
    <SiswaClient
      initialSiswa={initialSiswa}
      kelasList={kelasList}
      tahunAjaranLabel={tahunAjaranLabel}
      loadError={loadError}
    />
  );
}

export default function SiswaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-5 text-xs text-[#5B6B8C]">
          Memuat data siswa...
        </div>
      }
    >
      <SiswaContent />
    </Suspense>
  );
}
