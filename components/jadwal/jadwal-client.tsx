"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Clock,
  MapPin,
  User,
  Users,
} from "lucide-react";
import type { HariType, JadwalListItem } from "@/lib/types";

interface JadwalClientProps {
  jadwalList: JadwalListItem[];
  tahunAjaranLabel: string | null;
  loadError: string | null;
}

const HARI_TABS: HariType[] = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

function getDefaultDay(): HariType {
  const jsDay = new Date().getDay(); // 0=Ahad, 1=Senin..6=Sabtu
  const map: Record<number, HariType> = {
    1: "Senin",
    2: "Selasa",
    3: "Rabu",
    4: "Kamis",
    5: "Jumat",
    6: "Sabtu",
  };
  return map[jsDay] ?? "Senin";
}

function formatTime(timeStr: string): string {
  return timeStr.slice(0, 5);
}

export function JadwalClient({
  jadwalList,
  tahunAjaranLabel,
  loadError,
}: JadwalClientProps) {
  const [selectedDay, setSelectedDay] = useState<HariType>(getDefaultDay);

  const dayCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const h of HARI_TABS) counts[h] = 0;
    for (const item of jadwalList) {
      counts[item.hari] = (counts[item.hari] ?? 0) + 1;
    }
    return counts;
  }, [jadwalList]);

  const filtered = useMemo(
    () =>
      jadwalList
        .filter((item) => item.hari === selectedDay)
        .sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai)),
    [jadwalList, selectedDay]
  );

  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="bg-[#1E5BD6] px-5 pb-5 pt-8 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#DBEAFE]">
            Modul M3
          </span>
          {tahunAjaranLabel ? (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-[#DBEAFE]">
              {tahunAjaranLabel}
            </span>
          ) : null}
        </div>
        <h1 className="mt-2 text-xl font-extrabold">Jadwal Mengajar</h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          Pilih hari untuk melihat kelas, absensi, dan agenda pertemuan.
        </p>

        {/* Legenda Warna */}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-[#DBEAFE]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3B7BF0] ring-1 ring-white/50" />
            <span>FKQ / Tahsin</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#DBEAFE]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F97316] ring-1 ring-white/50" />
            <span>Tahfidzul Qur&apos;an</span>
          </span>
        </div>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {loadError ? (
          <div
            role="alert"
            className="rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#DC2626]"
          >
            {loadError}
          </div>
        ) : null}

        {/* Filter Hari Senin–Sabtu */}
        <div
          role="tablist"
          aria-label="Filter hari mengajar"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {HARI_TABS.map((hari) => {
            const active = selectedDay === hari;
            return (
              <button
                key={hari}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setSelectedDay(hari)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-colors ${
                  active
                    ? "bg-[#1E5BD6] text-white shadow-sm"
                    : "border border-[#DBEAFE] bg-white text-[#5B6B8C] hover:border-[#3B7BF0]"
                }`}
              >
                <span>{hari}</span>
                {dayCounts[hari] > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[#EAF2FE] text-[#1E5BD6]"
                    }`}
                  >
                    {dayCounts[hari]}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Daftar Kartu Jadwal */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#DBEAFE] bg-white px-4 py-10 text-center shadow-sm">
            <CalendarDays className="mx-auto h-9 w-9 text-[#3B7BF0]/60" />
            <p className="mt-2 text-sm font-bold text-[#0B2557]">
              Tidak ada jadwal hari {selectedDay}
            </p>
            <p className="mt-1 text-xs text-[#5B6B8C]">
              Pilih hari lain atau tambahkan jadwal kelas pada database.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const isTahfiz = item.program === "Tahfiz";
              return (
                <article
                  key={item.id}
                  className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${
                    isTahfiz ? "border-[#FED7AA]" : "border-[#DBEAFE]"
                  }`}
                >
                  <div
                    className={`border-l-4 p-4 ${
                      isTahfiz ? "border-l-[#F97316]" : "border-l-[#1E5BD6]"
                    }`}
                  >
                    {/* Header Kartu: Jam & Badge Program */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2557]">
                        <Clock
                          className={`h-3.5 w-3.5 ${
                            isTahfiz ? "text-[#F97316]" : "text-[#1E5BD6]"
                          }`}
                        />
                        <span>
                          {formatTime(item.jam_mulai)} –{" "}
                          {formatTime(item.jam_selesai)}
                        </span>
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isTahfiz
                            ? "bg-[#FFEDD5] text-[#C2570A]"
                            : "bg-[#EAF2FE] text-[#1E5BD6]"
                        }`}
                      >
                        {item.program}
                      </span>
                    </div>

                    {/* Nama Kelas & Level/Juz */}
                    <h2 className="mt-2 text-base font-extrabold text-[#0B2557]">
                      {item.kelas_nama}
                    </h2>
                    {item.level_juz ? (
                      <p className="mt-0.5 text-xs font-semibold text-[#5B6B8C]">
                        {item.level_juz}
                      </p>
                    ) : null}

                    {/* Meta Info */}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#5B6B8C]">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        <span>{item.guru_nama ?? "Belum ditentukan"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{item.ruang ?? "Ruang -"}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        <span>{item.jumlah_siswa} siswa</span>
                      </span>
                    </div>

                    {/* Akses Cepat Kehadiran & Agenda */}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Link
                        href={`/jadwal/${item.kelas_id}/kehadiran`}
                        className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-white shadow-sm transition-colors ${
                          isTahfiz
                            ? "bg-[#F97316] hover:bg-[#EA660C]"
                            : "bg-[#1E5BD6] hover:bg-[#1643A8]"
                        }`}
                      >
                        <CheckSquare className="h-4 w-4 shrink-0" />
                        <span>Kehadiran</span>
                      </Link>
                      <Link
                        href={`/jadwal/${item.kelas_id}/agenda`}
                        className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-xs font-bold text-[#0E2E6E] transition-colors hover:bg-[#EAF2FE]"
                      >
                        <ClipboardList className="h-4 w-4 shrink-0" />
                        <span>Agenda Kelas</span>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
