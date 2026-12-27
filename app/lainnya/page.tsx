import Link from "next/link";
import { ChevronRight, FileText, LogIn, Settings, ShieldCheck } from "lucide-react";

export default function LainnyaPage() {
  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="bg-[#1E5BD6] px-5 pb-5 pt-8 text-white shadow-sm">
        <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#DBEAFE]">
          Modul M10 &bull; M11
        </span>
        <h1 className="mt-2 text-xl font-extrabold">Lainnya &amp; Profil</h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          Pengelolaan pengguna, rapor prestasi, dan pengaturan semester aktif.
        </p>
      </header>

      <div className="space-y-3 px-4 pt-5">
        <Link
          href="/pengguna"
          className="flex min-h-[60px] items-center justify-between rounded-2xl border border-[#DBEAFE] bg-white px-4 py-3 shadow-sm transition-colors hover:border-[#3B7BF0]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FE] text-[#1E5BD6]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-sm font-bold text-[#0B2557]">
                Manajemen Pengguna (M10)
              </span>
              <span className="block text-[11px] text-[#5B6B8C]">
                Khusus Admin: atur role &amp; status aktif akun
              </span>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-[#5B6B8C]" />
        </Link>

        <Link
          href="/rapor"
          className="flex min-h-[60px] items-center justify-between rounded-2xl border border-[#FED7AA] bg-white px-4 py-3 shadow-sm transition-colors hover:border-[#F97316]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFEDD5] text-[#C2570A]">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-sm font-bold text-[#0B2557]">
                Rapor Qur&apos;ani &amp; Cetak PDF (M11)
              </span>
              <span className="block text-[11px] text-[#5B6B8C]">
                Pratinjau &amp; cetak rapor prestasi siswa (A4)
              </span>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-[#5B6B8C]" />
        </Link>

        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FE] text-[#1E5BD6]">
              <Settings className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#0B2557]">
                Periode Semester Aktif
              </h2>
              <p className="mt-0.5 text-xs text-[#5B6B8C]">
                Tahun Ajaran 2026/2027 &bull; Semester Ganjil
              </p>
            </div>
          </div>
        </section>

        <Link
          href="/login"
          className="flex min-h-[56px] items-center justify-between rounded-2xl border border-[#DBEAFE] bg-white px-4 py-3 shadow-sm transition-colors hover:border-[#3B7BF0]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4F8FF] text-[#0E2E6E]">
              <LogIn className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-sm font-bold text-[#0B2557]">
                Halaman Masuk (Login)
              </span>
              <span className="block text-[11px] text-[#5B6B8C]">
                Ganti akun atau keluar dari sesi
              </span>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-[#5B6B8C]" />
        </Link>
      </div>
    </div>
  );
}
