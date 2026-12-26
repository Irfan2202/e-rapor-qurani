import { CalendarDays, CheckSquare, ClipboardList } from "lucide-react";

export default function JadwalPage() {
  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="bg-[#1E5BD6] px-5 pb-5 pt-8 text-white shadow-sm">
        <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#DBEAFE]">
          Modul M3 &bull; M4 &bull; M5
        </span>
        <h1 className="mt-2 text-xl font-extrabold">Jadwal Mengajar</h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          Jadwal mingguan, kehadiran siswa, dan agenda kelas.
        </p>
      </header>

      <div className="space-y-3 px-4 pt-5">
        <div className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FE] text-[#1E5BD6]">
              <CalendarDays className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#0B2557]">
                Jadwal Mingguan (M3)
              </h2>
              <p className="mt-0.5 text-xs text-[#5B6B8C]">
                Penanda warna biru untuk FKQ/Tahsin dan oranye untuk Tahfidzul
                Qur&apos;an.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FE] text-[#1E5BD6]">
              <CheckSquare className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#0B2557]">
                Kehadiran Siswa (M4)
              </h2>
              <p className="mt-0.5 text-xs text-[#5B6B8C]">
                Status Hadir, Izin, Sakit, dan Alpa dengan rekap otomatis.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFEDD5] text-[#C2570A]">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#0B2557]">
                Agenda Kelas (M5)
              </h2>
              <p className="mt-0.5 text-xs text-[#5B6B8C]">
                Checklist amaliyah pembuka, materi FKQ, Tahsin, dan target
                Tahfiz.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
