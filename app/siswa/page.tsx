import { FileSpreadsheet, FileText, Users } from "lucide-react";

export default function SiswaPage() {
  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="bg-[#1E5BD6] px-5 pb-5 pt-8 text-white shadow-sm">
        <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#DBEAFE]">
          Modul M9 &bull; M11
        </span>
        <h1 className="mt-2 text-xl font-extrabold">Data Siswa</h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          Manajemen siswa, Export/Import Excel, dan Buku Rapor Prestasi.
        </p>
      </header>

      <div className="space-y-3 px-4 pt-5">
        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FE] text-[#1E5BD6]">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#0B2557]">
                Daftar Siswa (M9)
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5B6B8C]">
                Data NIS, nama, program/kelas, level FKQ, juz aktif, dan
                kehadiran siswa.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FE] text-[#1E5BD6]">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#0B2557]">
                Export / Import Excel (.xlsx)
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5B6B8C]">
                Mendukung opsi penanganan duplikasi NIS (Skip atau Update)
                tanpa membuat data ganda.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFEDD5] text-[#C2570A]">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#0B2557]">
                Buku Rapor Prestasi (M11)
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5B6B8C]">
                Akses cetak/PDF dan kirim ringkasan ke wali murid via WhatsApp
                Click-to-Chat.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
