import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { KehadiranClient } from "@/components/jadwal/kehadiran-client";
import { createClient } from "@/lib/supabase/server";
import type {
  KelasDetail,
  KehadiranRecord,
  ProgramKelas,
  SiswaAbsensiItem,
  StatusKehadiran,
} from "@/lib/types";

interface PageProps {
  params: Promise<{ kelasId: string }>;
}

async function KehadiranContent({ kelasId }: { kelasId: string }) {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const [taRes, kelasRes, ksRes, absensiRes] = await Promise.all([
    supabase
      .from("tahun_ajaran")
      .select("id, nama, semester")
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("kelas")
      .select(
        "id, nama, program, level_juz, ruang, tahun_ajaran_id, guru:guru_id(nama)"
      )
      .eq("id", kelasId)
      .maybeSingle(),
    supabase
      .from("kelas_siswa")
      .select("siswa:siswa_id(id, nis, nama, level_fkq, juz_aktif)")
      .eq("kelas_id", kelasId),
    supabase
      .from("kehadiran")
      .select("siswa_id, status, keterangan")
      .eq("kelas_id", kelasId)
      .eq("tanggal", today),
  ]);

  if (!kelasRes.data) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <h1 className="text-base font-bold text-[#0B2557]">
          Kelas tidak ditemukan
        </h1>
        <p className="mt-1 text-xs text-[#5B6B8C]">
          {kelasRes.error?.message ??
            "Data kelas tidak tersedia atau Anda tidak memiliki akses."}
        </p>
        <Link
          href="/jadwal"
          className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1E5BD6] px-4 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Jadwal</span>
        </Link>
      </div>
    );
  }

  const guruRaw = kelasRes.data.guru as
    | { nama: string }
    | { nama: string }[]
    | null;
  const guruNama = Array.isArray(guruRaw)
    ? guruRaw[0]?.nama ?? null
    : guruRaw?.nama ?? null;

  const kelas: KelasDetail = {
    id: kelasRes.data.id,
    nama: kelasRes.data.nama,
    program: kelasRes.data.program as ProgramKelas,
    level_juz: kelasRes.data.level_juz,
    ruang: kelasRes.data.ruang,
    tahun_ajaran_id: kelasRes.data.tahun_ajaran_id,
    guru_nama: guruNama,
  };

  const siswaList: SiswaAbsensiItem[] = (ksRes.data ?? [])
    .map((row) => {
      const sRaw = row.siswa as
        | SiswaAbsensiItem
        | SiswaAbsensiItem[]
        | null;
      return Array.isArray(sRaw) ? sRaw[0] ?? null : sRaw;
    })
    .filter((s): s is SiswaAbsensiItem => s !== null)
    .sort((a, b) => a.nama.localeCompare(b.nama));

  const initialRecords: KehadiranRecord[] = (absensiRes.data ?? []).map(
    (r) => ({
      siswa_id: r.siswa_id,
      status: r.status as StatusKehadiran,
      keterangan: r.keterangan,
    })
  );

  const ta = taRes.data;

  return (
    <KehadiranClient
      kelas={kelas}
      siswaList={siswaList}
      initialDate={today}
      initialRecords={initialRecords}
      activeTahunAjaranId={ta?.id ?? null}
      activeTahunAjaranLabel={ta ? `${ta.nama} • ${ta.semester}` : null}
      loadError={absensiRes.error?.message ?? null}
    />
  );
}

export default async function KehadiranPage({ params }: PageProps) {
  const { kelasId } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-5 text-xs text-[#5B6B8C]">
          Memuat daftar kehadiran...
        </div>
      }
    >
      <KehadiranContent kelasId={kelasId} />
    </Suspense>
  );
}
