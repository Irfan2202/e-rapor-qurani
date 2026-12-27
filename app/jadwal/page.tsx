import { Suspense } from "react";
import { JadwalClient } from "@/components/jadwal/jadwal-client";
import { createClient } from "@/lib/supabase/server";
import type {
  GuruOption,
  HariType,
  JadwalListItem,
  KelasOption,
  ProgramKelas,
} from "@/lib/types";

async function JadwalContent() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [profileRes, taRes, jadwalRes, ksRes, kelasRes, guruRes] =
    await Promise.all([
      user
        ? supabase
            .from("profiles")
            .select("role, aktif")
            .eq("id", user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("tahun_ajaran")
        .select("id, nama, semester")
        .eq("is_active", true)
        .maybeSingle(),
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
      supabase
        .from("profiles")
        .select("id, nama")
        .eq("role", "guru")
        .eq("aktif", true)
        .order("nama", { ascending: true }),
    ]);

  const countMap = new Map<string, number>();
  for (const row of ksRes.data ?? []) {
    countMap.set(row.kelas_id, (countMap.get(row.kelas_id) ?? 0) + 1);
  }

  const jadwalList: JadwalListItem[] = (jadwalRes.data ?? [])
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

  const kelasList: KelasOption[] = (kelasRes.data ?? []).map((k) => ({
    id: k.id,
    nama: k.nama,
    program: k.program as ProgramKelas,
    level_juz: k.level_juz,
    ruang: k.ruang,
    guru_id: k.guru_id,
  }));

  const guruList: GuruOption[] = (guruRes.data ?? []).map((g) => ({
    id: g.id,
    nama: g.nama,
  }));

  const ta = taRes.data;
  const isAdmin =
    Boolean(profileRes.data) &&
    profileRes.data?.role === "admin" &&
    profileRes.data?.aktif === true;

  return (
    <JadwalClient
      initialJadwalList={jadwalList}
      initialKelasList={kelasList}
      guruList={guruList}
      isAdmin={isAdmin}
      activeTahunAjaranId={ta?.id ?? null}
      tahunAjaranLabel={ta ? `${ta.nama} • ${ta.semester}` : null}
      loadError={jadwalRes.error ? jadwalRes.error.message : null}
    />
  );
}

export default function JadwalPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-5 text-xs text-[#5B6B8C]">
          Memuat jadwal mengajar...
        </div>
      }
    >
      <JadwalContent />
    </Suspense>
  );
}
