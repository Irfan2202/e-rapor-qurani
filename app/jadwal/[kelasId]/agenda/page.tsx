import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AgendaClient } from "@/components/jadwal/agenda-client";
import { createClient } from "@/lib/supabase/server";
import type {
  AgendaItemRecord,
  KelasDetail,
  ProgramKelas,
  SurahMaster,
} from "@/lib/types";

interface PageProps {
  params: Promise<{ kelasId: string }>;
}

async function AgendaContent({ kelasId }: { kelasId: string }) {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const [kelasRes, surahRes, agendaRes] = await Promise.all([
    supabase
      .from("kelas")
      .select(
        "id, nama, program, level_juz, ruang, tahun_ajaran_id, guru:guru_id(nama)"
      )
      .eq("id", kelasId)
      .maybeSingle(),
    supabase
      .from("surah_master")
      .select("id, nama_latin, nama_arab, jumlah_ayat, juz_awal")
      .order("id", { ascending: true }),
    supabase
      .from("agenda_item")
      .select(
        "id, kelas_id, tanggal, jenis, materi, surah_id, ayat_mulai, ayat_akhir, selesai, catatan"
      )
      .eq("kelas_id", kelasId)
      .eq("tanggal", today)
      .order("created_at", { ascending: true }),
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

  return (
    <AgendaClient
      kelas={kelas}
      surahList={(surahRes.data ?? []) as SurahMaster[]}
      initialDate={today}
      initialItems={(agendaRes.data ?? []) as AgendaItemRecord[]}
      loadError={agendaRes.error?.message ?? null}
    />
  );
}

export default async function AgendaPage({ params }: PageProps) {
  const { kelasId } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-5 text-xs text-[#5B6B8C]">
          Memuat agenda kelas...
        </div>
      }
    >
      <AgendaContent kelasId={kelasId} />
    </Suspense>
  );
}
