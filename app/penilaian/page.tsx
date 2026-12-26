import Link from "next/link";
import {
  BookMarked,
  BookOpenCheck,
  ChevronRight,
  Layers,
} from "lucide-react";

const ASSESSMENT_MODULES = [
  {
    title: "Penilaian FKQ 6 Level",
    code: "M6",
    href: "/penilaian/fkq",
    desc: "Penilaian berjenjang Level 1–6 skala 1–4 (konversi 25–100). Syarat naik level ≥ 75.",
    icon: Layers,
    accent: false,
  },
  {
    title: "Penilaian Tahsin Qur'an",
    code: "M7",
    href: "/penilaian/tahsin",
    desc: "Rubrik makhraj, sifat, mad, ghunnah, dan tartil terikat surat serta rentang ayat.",
    icon: BookOpenCheck,
    accent: false,
  },
  {
    title: "Setoran Tahfidzul Qur'an",
    code: "M8",
    href: "/penilaian/tahfiz",
    desc: "Catat setoran ziyadah, muroja'ah, dan ujian per surat–ayat lengkap dengan predikat.",
    icon: BookMarked,
    accent: true,
  },
];

export default function PenilaianPage() {
  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="rounded-b-[24px] bg-gradient-to-br from-[#0B2557] via-[#0E2E6E] to-[#1E5BD6] px-5 pb-6 pt-8 text-white shadow-sm">
        <span className="inline-block rounded-full bg-[#F97316] px-2.5 py-0.5 text-[11px] font-bold text-white">
          Modul M6 &bull; M7 &bull; M8
        </span>
        <h1 className="mt-2.5 text-xl font-extrabold">Penilaian Qur&apos;ani</h1>
        <p className="mt-1 text-xs leading-relaxed text-[#DBEAFE]">
          Pilih jenis penilaian yang akan diinput pada pertemuan atau sorogan
          hari ini.
        </p>
      </header>

      <div className="space-y-3 px-4 pt-5">
        {ASSESSMENT_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.code}
              href={mod.href}
              className={`group flex items-center gap-3 rounded-2xl border bg-white p-4 shadow-sm transition-all active:scale-[0.99] ${
                mod.accent
                  ? "border-[#FED7AA] hover:border-[#F97316]"
                  : "border-[#DBEAFE] hover:border-[#1E5BD6]"
              }`}
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                  mod.accent
                    ? "bg-[#FFEDD5] text-[#C2570A]"
                    : "bg-[#EAF2FE] text-[#1E5BD6]"
                }`}
              >
                <Icon className="h-6 w-6" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-sm font-extrabold text-[#0B2557]">
                    {mod.title}
                  </h2>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      mod.accent
                        ? "bg-[#FFEDD5] text-[#C2570A]"
                        : "bg-[#EAF2FE] text-[#1E5BD6]"
                    }`}
                  >
                    {mod.code}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#5B6B8C]">
                  {mod.desc}
                </p>
              </div>

              <ChevronRight className="h-5 w-5 shrink-0 text-[#5B6B8C] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1E5BD6]" />
            </Link>
          );
        })}

        {/* Ringkasan Konversi Predikat */}
        <section className="mt-2 rounded-2xl border border-[#DBEAFE] bg-[#EAF2FE] p-4">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[#0E2E6E]">
            Skala &amp; Predikat Nilai
          </h2>
          <p className="mt-1 text-[11px] leading-relaxed text-[#5B6B8C]">
            Skala input komponen <strong>1–4</strong> dikonversi dengan rumus{" "}
            <strong>rata-rata &times; 25</strong> (rentang 25–100).
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl bg-white px-2.5 py-2 font-semibold text-[#15803D]">
              ≥ 85 &bull; Mumtaz (A)
            </div>
            <div className="rounded-xl bg-white px-2.5 py-2 font-semibold text-[#1E5BD6]">
              75–84 &bull; Jayyid Jiddan (B+)
            </div>
            <div className="rounded-xl bg-white px-2.5 py-2 font-semibold text-[#C2570A]">
              65–74 &bull; Jayyid (B)
            </div>
            <div className="rounded-xl bg-white px-2.5 py-2 font-semibold text-[#DC2626]">
              &lt; 65 &bull; Maqbul (C)
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
