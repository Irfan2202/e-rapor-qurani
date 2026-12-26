import { BookMarked, BookOpenCheck, Layers } from "lucide-react";

const ASSESSMENT_MODULES = [
  {
    title: "Penilaian FKQ (6 Level)",
    code: "M6",
    desc: "Penilaian berjenjang Level 1–6 skala 1–4 (konversi 25–100). Naik level minimal 75.",
    icon: Layers,
    accent: false,
  },
  {
    title: "Penilaian Tahsin Qur'an",
    code: "M7",
    desc: "Rubrik makhraj, sifat, mad, ghunnah, dan tartil terikat surat serta rentang ayat.",
    icon: BookOpenCheck,
    accent: false,
  },
  {
    title: "Tahfidzul Qur'an",
    code: "M8",
    desc: "Setoran ziyadah, muroja'ah, dan ujian per surat–ayat lengkap dengan predikat.",
    icon: BookMarked,
    accent: true,
  },
];

export default function PenilaianPage() {
  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="bg-[#1E5BD6] px-5 pb-5 pt-8 text-white shadow-sm">
        <span className="inline-block rounded-full bg-[#F97316] px-2.5 py-0.5 text-[11px] font-bold text-white">
          Modul M6 &bull; M7 &bull; M8
        </span>
        <h1 className="mt-2 text-xl font-extrabold">Penilaian</h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          Pilih jenis penilaian yang akan diinput pada pertemuan hari ini.
        </p>
      </header>

      <div className="space-y-3 px-4 pt-5">
        {ASSESSMENT_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <section
              key={mod.code}
              className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    mod.accent
                      ? "bg-[#FFEDD5] text-[#C2570A]"
                      : "bg-[#EAF2FE] text-[#1E5BD6]"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#0B2557]">
                      {mod.title}
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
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
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
