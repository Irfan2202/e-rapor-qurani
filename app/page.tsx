import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { HariType } from "@/lib/types";

const QUICK_MENUS = [
  {
    label: "Jadwal Hari Ini",
    desc: "Kelas & Absensi",
    href: "/jadwal",
    icon: CalendarDays,
    accent: false,
  },
  {
    label: "Input Penilaian",
    desc: "FKQ, Tahsin & Tahfiz",
    href: "/penilaian",
    icon: ClipboardCheck,
    accent: true,
  },
  {
    label: "Data Siswa",
    desc: "Kelola & Excel",
    href: "/siswa",
    icon: Users,
    accent: false,
  },
  {
    label: "Rapor",
    desc: "Pratinjau & PDF",
    href: "/rapor",
    icon: FileText,
    accent: false,
  },
];

function getTodayHari(): HariType {
  const map: Record<number, HariType> = {
    0: "Ahad",
    1: "Senin",
    2: "Selasa",
    3: "Rabu",
    4: "Kamis",
    5: "Jumat",
    6: "Sabtu",
  };
  return map[new Date().getDay()] ?? "Senin";
}

interface ActivityItem {
  id: string;
  kind: "tahfiz" | "tahsin";
  title: string;
  subtitle: string;
  badge: string;
  createdAt: string;
}

async function BerandaContent() {
  const supabase = await createClient();
  const hariIni = getTodayHari();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [profileRes, taRes, siswaCountRes, jadwalTodayRes] = await Promise.all([
    user
      ? supabase
          .from("profiles")
          .select("nama, role")
          .eq("id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("tahun_ajaran")
      .select("id, nama, semester")
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("siswa")
      .select("id", { count: "exact", head: true })
      .eq("status", "aktif"),
    supabase
      .from("jadwal")
      .select("id", { count: "exact", head: true })
      .eq("hari", hariIni),
  ]);

  const ta = taRes.data;

  const [absensiRes, tahfizCountRes, tahsinCountRes, recentTahfizRes, recentTahsinRes] =
    ta
      ? await Promise.all([
          supabase
            .from("kehadiran")
            .select("status")
            .eq("tahun_ajaran_id", ta.id),
          supabase
            .from("setoran_tahfiz")
            .select("id", { count: "exact", head: true })
            .eq("tahun_ajaran_id", ta.id),
          supabase
            .from("nilai_tahsin")
            .select("id", { count: "exact", head: true })
            .eq("tahun_ajaran_id", ta.id),
          supabase
            .from("setoran_tahfiz")
            .select(
              "id, jenis, ayat_mulai, ayat_akhir, predikat, created_at, siswa:siswa_id(nama), surah:surah_id(nama_latin)"
            )
            .eq("tahun_ajaran_id", ta.id)
            .order("created_at", { ascending: false })
            .limit(4),
          supabase
            .from("nilai_tahsin")
            .select(
              "id, ayat_mulai, ayat_akhir, nilai_akhir, predikat, created_at, siswa:siswa_id(nama), surah:surah_id(nama_latin)"
            )
            .eq("tahun_ajaran_id", ta.id)
            .order("created_at", { ascending: false })
            .limit(4),
        ])
      : [
          { data: [] },
          { count: 0 },
          { count: 0 },
          { data: [] },
          { data: [] },
        ];

  const totalSiswaAktif = siswaCountRes.count ?? 0;
  const jadwalHariIni = jadwalTodayRes.count ?? 0;

  const absensiRows = absensiRes.data ?? [];
  const totalAbsensi = absensiRows.length;
  const totalHadir = absensiRows.filter((r) => r.status === "H").length;
  const rataKehadiran =
    totalAbsensi > 0 ? Math.round((totalHadir / totalAbsensi) * 100) : null;

  const totalSetoranPenilaian =
    (tahfizCountRes.count ?? 0) + (tahsinCountRes.count ?? 0);

  const activities: ActivityItem[] = [];

  for (const row of recentTahfizRes.data ?? []) {
    const siswaRaw = row.siswa as { nama: string } | { nama: string }[] | null;
    const surahRaw = row.surah as
      | { nama_latin: string }
      | { nama_latin: string }[]
      | null;
    const siswaNama = Array.isArray(siswaRaw)
      ? siswaRaw[0]?.nama
      : siswaRaw?.nama;
    const surahNama = Array.isArray(surahRaw)
      ? surahRaw[0]?.nama_latin
      : surahRaw?.nama_latin;

    activities.push({
      id: `tahfiz-${row.id}`,
      kind: "tahfiz",
      title: siswaNama ?? "Siswa",
      subtitle: `Setoran ${row.jenis} • QS. ${surahNama ?? "-"} : ${row.ayat_mulai}–${row.ayat_akhir}`,
      badge: row.predikat,
      createdAt: row.created_at,
    });
  }

  for (const row of recentTahsinRes.data ?? []) {
    const siswaRaw = row.siswa as { nama: string } | { nama: string }[] | null;
    const surahRaw = row.surah as
      | { nama_latin: string }
      | { nama_latin: string }[]
      | null;
    const siswaNama = Array.isArray(siswaRaw)
      ? siswaRaw[0]?.nama
      : siswaRaw?.nama;
    const surahNama = Array.isArray(surahRaw)
      ? surahRaw[0]?.nama_latin
      : surahRaw?.nama_latin;

    activities.push({
      id: `tahsin-${row.id}`,
      kind: "tahsin",
      title: siswaNama ?? "Siswa",
      subtitle: `Tahsin • QS. ${surahNama ?? "-"} : ${row.ayat_mulai}–${row.ayat_akhir}`,
      badge: `${Number(row.nilai_akhir)} • ${row.predikat ?? "-"}`,
      createdAt: row.created_at,
    });
  }

  activities.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const topActivities = activities.slice(0, 5);

  const greetingName = profileRes.data?.nama ?? "Ustadz/Ustadzah";

  return (
    <div className="flex flex-1 flex-col pb-6">
      {/* Header Beranda */}
      <header className="rounded-b-[24px] bg-gradient-to-br from-[#0B2557] via-[#0E2E6E] to-[#1E5BD6] px-5 pb-6 pt-8 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-2.5 py-1 text-[11px] font-bold text-white">
            <BookOpen className="h-3 w-3" />
            <span>PKBM Imam Malik</span>
          </span>
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-[#DBEAFE]">
            {ta ? `${ta.nama} • ${ta.semester}` : "TA 2026/2027"}
          </span>
        </div>

        <h1 className="mt-4 text-xl font-extrabold leading-tight">
          Assalamu&apos;alaikum, {greetingName}
        </h1>
        <p className="mt-1 text-xs text-[#DBEAFE]">
          Ringkasan real-time mengajar &bull; Hari {hariIni}
        </p>
      </header>

      {/* Konten Utama */}
      <div className="space-y-4 px-4 pt-4">
        {/* Statistik Real-Time */}
        <section aria-label="Ringkasan statistik">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#DBEAFE] bg-white p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#5B6B8C]">
                  Siswa Aktif
                </span>
                <Users className="h-4 w-4 text-[#1E5BD6]" />
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-[#0B2557]">
                {totalSiswaAktif}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DBEAFE] bg-white p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#5B6B8C]">
                  Jadwal Hari Ini
                </span>
                <CalendarDays className="h-4 w-4 text-[#1E5BD6]" />
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-[#0B2557]">
                {jadwalHariIni}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DBEAFE] bg-white p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#5B6B8C]">
                  Rata Kehadiran
                </span>
                <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-[#0B2557]">
                {rataKehadiran !== null ? `${rataKehadiran}%` : "-"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#FED7AA] bg-white p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#5B6B8C]">
                  Setoran &amp; Nilai
                </span>
                <BookMarked className="h-4 w-4 text-[#F97316]" />
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-[#C2570A]">
                {totalSetoranPenilaian}
              </p>
            </div>
          </div>
        </section>

        {/* Menu Cepat */}
        <section>
          <h2 className="mb-2.5 px-1 text-xs font-bold uppercase tracking-wide text-[#5B6B8C]">
            Akses Cepat
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_MENUS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-[84px] flex-col justify-between rounded-2xl border border-[#DBEAFE] bg-white p-3.5 shadow-sm transition-colors hover:border-[#3B7BF0]"
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      item.accent
                        ? "bg-[#FFEDD5] text-[#C2570A]"
                        : "bg-[#EAF2FE] text-[#1E5BD6]"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="mt-2">
                    <span className="block text-sm font-bold text-[#0B2557]">
                      {item.label}
                    </span>
                    <span className="block text-[11px] text-[#5B6B8C]">
                      {item.desc}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Aktivitas Terbaru */}
        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#1E5BD6]" />
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#0B2557]">
              Aktivitas Terbaru
            </h2>
          </div>

          {topActivities.length === 0 ? (
            <p className="mt-3 text-xs text-[#5B6B8C]">
              Belum ada aktivitas setoran atau penilaian pada semester aktif.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {topActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-2.5 rounded-xl bg-[#F4F8FF] p-3"
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      act.kind === "tahfiz"
                        ? "bg-[#FFEDD5] text-[#C2570A]"
                        : "bg-[#EAF2FE] text-[#1E5BD6]"
                    }`}
                  >
                    {act.kind === "tahfiz" ? (
                      <BookMarked className="h-4 w-4" />
                    ) : (
                      <BookOpenCheck className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[#0B2557]">
                        {act.title}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          act.kind === "tahfiz"
                            ? "bg-[#FFEDD5] text-[#C2570A]"
                            : "bg-[#EAF2FE] text-[#1E5BD6]"
                        }`}
                      >
                        {act.badge}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#5B6B8C]">
                      {act.subtitle}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function BerandaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-5 text-xs text-[#5B6B8C]">
          Memuat dashboard...
        </div>
      }
    >
      <BerandaContent />
    </Suspense>
  );
}
