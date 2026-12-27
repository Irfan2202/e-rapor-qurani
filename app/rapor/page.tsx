import { Suspense } from "react";
import {
  RaporClient,
  type RaporFkqRow,
  type RaporKehadiranRow,
  type RaporSiswaItem,
  type RaporTahfizRow,
  type RaporTahsinRow,
} from "@/components/rapor/rapor-client";
import type { StatusLevel } from "@/lib/grading";
import { createClient } from "@/lib/supabase/server";
import type { SurahMaster, TahunAjaran } from "@/lib/types";

async function RaporContent() {
  const supabase = await createClient();

  const [taRes, siswaRes, surahRes, fkqRes, tahsinRes, tahfizRes, absenRes] =
    await Promise.all([
      supabase
        .from("tahun_ajaran")
        .select("id, nama, semester, is_active")
        .order("is_active", { ascending: false })
        .order("nama", { ascending: false }),
      supabase
        .from("siswa")
        .select(
          "id, nis, nama, nama_wali, wa_wali, level_fkq, juz_aktif, kelas_siswa(kelas(nama))"
        )
        .order("nama", { ascending: true }),
      supabase
        .from("surah_master")
        .select("id, nama_latin, nama_arab, jumlah_ayat, juz_awal")
        .order("id", { ascending: true }),
      supabase
        .from("nilai_fkq")
        .select(
          "tahun_ajaran_id, siswa_id, level, nilai_akhir, predikat, status_level"
        ),
      supabase
        .from("nilai_tahsin")
        .select(
          "tahun_ajaran_id, siswa_id, surah_id, ayat_mulai, ayat_akhir, nilai_akhir, predikat, umpan_balik, tanggal"
        )
        .order("tanggal", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("setoran_tahfiz")
        .select(
          "tahun_ajaran_id, siswa_id, jenis, surah_id, ayat_mulai, ayat_akhir, juz_halaman, nilai_kualitas, predikat, catatan, tanggal"
        )
        .order("tanggal", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("kehadiran")
        .select("tahun_ajaran_id, siswa_id, status"),
    ]);

  const siswaList: RaporSiswaItem[] = (siswaRes.data ?? []).map((row) => {
    const rel = (row.kelas_siswa ?? []) as Array<{
      kelas: { nama: string } | { nama: string }[] | null;
    }>;
    const kelasNames = rel
      .map((r) => (Array.isArray(r.kelas) ? r.kelas[0]?.nama : r.kelas?.nama))
      .filter((n): n is string => Boolean(n));

    return {
      id: row.id,
      nis: row.nis,
      nama: row.nama,
      nama_wali: row.nama_wali,
      wa_wali: row.wa_wali,
      level_fkq: row.level_fkq,
      juz_aktif: row.juz_aktif,
      kelas_names: kelasNames,
    };
  });

  const fkqRows: RaporFkqRow[] = (fkqRes.data ?? []).map((r) => ({
    ...r,
    nilai_akhir: Number(r.nilai_akhir),
    status_level: r.status_level as StatusLevel,
  }));

  const tahsinRows: RaporTahsinRow[] = (tahsinRes.data ?? []).map((r) => ({
    ...r,
    nilai_akhir: Number(r.nilai_akhir),
  }));

  const tahfizRows: RaporTahfizRow[] = (tahfizRes.data ?? []) as RaporTahfizRow[];
  const kehadiranRows: RaporKehadiranRow[] = (absenRes.data ??
    []) as RaporKehadiranRow[];

  const loadError =
    taRes.error?.message ??
    siswaRes.error?.message ??
    surahRes.error?.message ??
    null;

  return (
    <RaporClient
      tahunAjaranList={(taRes.data ?? []) as TahunAjaran[]}
      siswaList={siswaList}
      surahList={(surahRes.data ?? []) as SurahMaster[]}
      fkqRows={fkqRows}
      tahsinRows={tahsinRows}
      tahfizRows={tahfizRows}
      kehadiranRows={kehadiranRows}
      loadError={loadError}
    />
  );
}

export default function RaporPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-5 text-xs text-[#5B6B8C]">
          Memuat pratinjau rapor...
        </div>
      }
    >
      <RaporContent />
    </Suspense>
  );
}
