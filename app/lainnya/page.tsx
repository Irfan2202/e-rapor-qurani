import Link from "next/link";
import { ChevronRight, LogIn, Settings, ShieldCheck } from "lucide-react";

export default function LainnyaPage() {
  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="bg-[#1E5BD6] px-5 pb-5 pt-8 text-white shadow-sm">
        <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#DBEAFE]">
          Modul M10
        </span>
        <h1 className="mt-2 text-xl font-extrabold">Lainnya &amp; Profil</h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          Pengelolaan pengguna, hak akses, dan pengaturan semester aktif.
        </p>
      </header>

      <div className="space-y-3 px-4 pt-5">
        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FE] text-[#1E5BD6]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#0B2557]">
                Pengguna &amp; Hak Akses (M10)
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5B6B8C]">
                Kelola akun Admin PKBM, Ustadz/Ustadzah, dan Operator Rapor.
              </p>
            </div>
          </div>
        </section>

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
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFEDD5] text-[#C2570A]">
              <LogIn className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-sm font-bold text-[#0B2557]">
                Halaman Masuk (Login)
              </span>
              <span className="block text-[11px] text-[#5B6B8C]">
                Buka layar autentikasi email &amp; kata sandi
              </span>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-[#5B6B8C]" />
        </Link>
      </div>
    </div>
  );
}
