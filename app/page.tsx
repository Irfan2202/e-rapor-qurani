import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileSpreadsheet,
  Users,
} from "lucide-react";

const QUICK_MENUS = [
  {
    label: "Jadwal",
    desc: "Kelas & Absensi",
    href: "/jadwal",
    icon: CalendarDays,
    accent: false,
  },
  {
    label: "Penilaian",
    desc: "FKQ, Tahsin & Tahfiz",
    href: "/penilaian",
    icon: ClipboardCheck,
    accent: true,
  },
  {
    label: "Siswa",
    desc: "Data & Rapor",
    href: "/siswa",
    icon: Users,
    accent: false,
  },
  {
    label: "Lainnya",
    desc: "Pengguna & Akun",
    href: "/lainnya",
    icon: FileSpreadsheet,
    accent: false,
  },
];

export default function BerandaPage() {
  return (
    <div className="flex flex-1 flex-col pb-6">
      {/* Header Beranda */}
      <header className="rounded-b-[24px] bg-gradient-to-br from-[#0B2557] via-[#0E2E6E] to-[#1E5BD6] px-5 pb-6 pt-8 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-2.5 py-1 text-[11px] font-bold text-white">
            <BookOpen className="h-3 w-3" />
            <span>PKBM Sekolah Imam Malik</span>
          </span>
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-[#DBEAFE]">
            TA 2026/2027
          </span>
        </div>

        <h1 className="mt-4 text-xl font-extrabold leading-tight">
          Assalamu&apos;alaikum, Ustadz
        </h1>
        <p className="mt-1 text-xs text-[#DBEAFE]">
          Ringkasan aktivitas mengajar FKQ, Tahsin &amp; Tahfidzul Qur&apos;an.
        </p>
      </header>

      {/* Konten Utama */}
      <div className="space-y-4 px-4 pt-5">
        {/* Status Fondasi */}
        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0B2557]">
                Beranda / Dashboard (M2)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#5B6B8C]">
                Halaman awal aplikasi E-Rapor Qur&apos;ani. Fondasi desain,
                font, dan navigasi utama telah siap digunakan.
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#EAF2FE] px-2.5 py-1 text-[11px] font-semibold text-[#1E5BD6]">
              Siap
            </span>
          </div>
        </section>

        {/* Menu Cepat */}
        <section>
          <h2 className="mb-2.5 px-1 text-xs font-bold uppercase tracking-wide text-[#5B6B8C]">
            Menu Cepat
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_MENUS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-[88px] flex-col justify-between rounded-2xl border border-[#DBEAFE] bg-white p-3.5 shadow-sm transition-colors hover:border-[#3B7BF0]"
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
                  <div className="mt-2.5">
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

        {/* Cuplikan Teks Arab */}
        <section className="rounded-2xl border border-[#DBEAFE] bg-[#EAF2FE] px-4 py-3.5 text-center">
          <p className="font-arabic text-xl leading-loose text-[#0B2557]">
            خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#5B6B8C]">
            Font UI: Plus Jakarta Sans &bull; Font Arab: Amiri
          </p>
        </section>
      </div>
    </div>
  );
}
