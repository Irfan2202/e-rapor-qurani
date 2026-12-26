import { Suspense } from "react";
import { FkqClient } from "@/components/penilaian/fkq-client";
import type { StatusLevel } from "@/lib/grading";
import { createClient } from "@/lib/supabase/server";

async function FkqContent() {
  const supabase = await createClient();

  const [taRes, siswaRes] = await Promise.all([
    supabase
      .from("tahun_ajaran")
      .select("id, nama, semester")
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("siswa")
      .select("id, nis, nama, level_fkq")
      .order("nama", { ascending: true }),
  ]);

  const ta = taRes.data;

  const nilaiRes = ta
    ? await supabase
        .from("nilai_fkq")
        .select(
          "id, siswa_id, level, nilai_komponen, nilai_akhir, predikat, status_level, catatan, tanggal"
        )
        .eq("tahun_ajaran_id", ta.id)
    : { data: [], error: null };

  const initialRecords = (nilaiRes.data ?? []).map((r) => ({
    id: r.id,
    siswa_id: r.siswa_id,
    level: r.level,
    nilai_komponen: (r.nilai_komponen ?? {}) as Record<string, number>,
    nilai_akhir: Number(r.nilai_akhir),
    predikat: r.predikat,
    status_level: r.status_level as StatusLevel,
    catatan: r.catatan,
    tanggal: r.tanggal,
  }));

  return (
    <FkqClient
      siswaList={siswaRes.data ?? []}
      activeTahunAjaranId={ta?.id ?? null}
      activeTahunAjaranLabel={ta ? `${ta.nama} • ${ta.semester}` : null}
      initialRecords={initialRecords}
      loadError={siswaRes.error?.message ?? nilaiRes.error?.message ?? null}
    />
  );
}

export default function FkqPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-5 text-xs text-[#5B6B8C]">
          Memuat penilaian FKQ...
        </div>
      }
    >
      <FkqContent />
    </Suspense>
  );
}
