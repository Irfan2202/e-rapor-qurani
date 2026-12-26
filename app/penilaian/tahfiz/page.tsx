import { Suspense } from "react";
import { TahfizClient } from "@/components/penilaian/tahfiz-client";
import type { JenisSetoran } from "@/lib/grading";
import { createClient } from "@/lib/supabase/server";
import type { SurahMaster } from "@/lib/types";

async function TahfizContent() {
  const supabase = await createClient();

  const [taRes, siswaRes, surahRes] = await Promise.all([
    supabase
      .from("tahun_ajaran")
      .select("id, nama, semester")
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("siswa")
      .select("id, nis, nama, juz_aktif")
      .order("nama", { ascending: true }),
    supabase
      .from("surah_master")
      .select("id, nama_latin, nama_arab, jumlah_ayat, juz_awal")
      .order("id", { ascending: true }),
  ]);

  const ta = taRes.data;

  const historyRes = ta
    ? await supabase
        .from("setoran_tahfiz")
        .select(
          "id, siswa_id, jenis, surah_id, ayat_mulai, ayat_akhir, juz_halaman, nilai_kualitas, predikat, catatan, tanggal"
        )
        .eq("tahun_ajaran_id", ta.id)
        .order("created_at", { ascending: false })
        .limit(200)
    : { data: [], error: null };

  const initialHistory = (historyRes.data ?? []).map((r) => ({
    ...r,
    jenis: r.jenis as JenisSetoran,
  }));

  return (
    <TahfizClient
      siswaList={siswaRes.data ?? []}
      surahList={(surahRes.data ?? []) as SurahMaster[]}
      activeTahunAjaranId={ta?.id ?? null}
      activeTahunAjaranLabel={ta ? `${ta.nama} • ${ta.semester}` : null}
      initialHistory={initialHistory}
      loadError={
        siswaRes.error?.message ??
        surahRes.error?.message ??
        historyRes.error?.message ??
        null
      }
    />
  );
}

export default function TahfizPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-5 text-xs text-[#5B6B8C]">
          Memuat setoran Tahfiz...
        </div>
      }
    >
      <TahfizContent />
    </Suspense>
  );
}
