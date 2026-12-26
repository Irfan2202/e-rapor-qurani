import { Suspense } from "react";
import { TahsinClient } from "@/components/penilaian/tahsin-client";
import { createClient } from "@/lib/supabase/server";
import type { SurahMaster } from "@/lib/types";

async function TahsinContent() {
  const supabase = await createClient();

  const [taRes, siswaRes, surahRes] = await Promise.all([
    supabase
      .from("tahun_ajaran")
      .select("id, nama, semester")
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("siswa")
      .select("id, nis, nama")
      .order("nama", { ascending: true }),
    supabase
      .from("surah_master")
      .select("id, nama_latin, nama_arab, jumlah_ayat, juz_awal")
      .order("id", { ascending: true }),
  ]);

  const ta = taRes.data;

  const historyRes = ta
    ? await supabase
        .from("nilai_tahsin")
        .select(
          "id, siswa_id, surah_id, ayat_mulai, ayat_akhir, juz, nilai_akhir, predikat, umpan_balik, tanggal"
        )
        .eq("tahun_ajaran_id", ta.id)
        .order("created_at", { ascending: false })
        .limit(100)
    : { data: [], error: null };

  const initialHistory = (historyRes.data ?? []).map((r) => ({
    ...r,
    nilai_akhir: Number(r.nilai_akhir),
  }));

  return (
    <TahsinClient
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

export default function TahsinPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-5 text-xs text-[#5B6B8C]">
          Memuat penilaian Tahsin...
        </div>
      }
    >
      <TahsinContent />
    </Suspense>
  );
}
