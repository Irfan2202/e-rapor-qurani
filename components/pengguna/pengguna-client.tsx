"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/lib/types";

export interface ProfileItem {
  id: string;
  nama: string;
  email: string | null;
  jabatan: string | null;
  role: UserRole;
  aktif: boolean;
}

interface PenggunaClientProps {
  initialProfiles: ProfileItem[];
  currentUserId: string;
  loadError: string | null;
}

export function PenggunaClient({
  initialProfiles,
  currentUserId,
  loadError,
}: PenggunaClientProps) {
  const [profiles, setProfiles] = useState<ProfileItem[]>(initialProfiles);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(loadError ? { type: "error", text: loadError } : null);

  async function updateRole(profile: ProfileItem, newRole: UserRole) {
    if (profile.role === newRole) return;
    setMessage(null);
    setBusyId(profile.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ role: newRole })
        .eq("id", profile.id);

      if (error) {
        setMessage({
          type: "error",
          text: `Gagal mengubah role ${profile.nama}: ${error.message}`,
        });
        return;
      }

      setProfiles((prev) =>
        prev.map((p) => (p.id === profile.id ? { ...p, role: newRole } : p))
      );
      setMessage({
        type: "success",
        text: `Role ${profile.nama} diubah menjadi ${newRole.toUpperCase()}.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function toggleAktif(profile: ProfileItem) {
    const nextAktif = !profile.aktif;
    if (profile.id === currentUserId && !nextAktif) {
      setMessage({
        type: "error",
        text: "Anda tidak dapat menonaktifkan akun Anda sendiri yang sedang aktif.",
      });
      return;
    }

    setMessage(null);
    setBusyId(profile.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ aktif: nextAktif })
        .eq("id", profile.id);

      if (error) {
        setMessage({
          type: "error",
          text: `Gagal memperbarui status ${profile.nama}: ${error.message}`,
        });
        return;
      }

      setProfiles((prev) =>
        prev.map((p) =>
          p.id === profile.id ? { ...p, aktif: nextAktif } : p
        )
      );
      setMessage({
        type: "success",
        text: `Status akun ${profile.nama} sekarang ${nextAktif ? "Aktif" : "Nonaktif"}.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-1 flex-col pb-6">
      <header className="bg-[#1E5BD6] px-5 pb-5 pt-7 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/lainnya"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Lainnya</span>
          </Link>
          <span className="rounded-full bg-[#F97316] px-2.5 py-0.5 text-[11px] font-bold">
            Khusus Admin
          </span>
        </div>
        <h1 className="mt-3 text-xl font-extrabold">Manajemen Pengguna</h1>
        <p className="mt-0.5 text-xs text-[#DBEAFE]">
          Kelola peran (role) dan status aktif akun pengajar &amp; admin.
        </p>
      </header>

      <div className="space-y-3 px-4 pt-4">
        {message ? (
          <div
            role={message.type === "error" ? "alert" : "status"}
            className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
              message.type === "error"
                ? "border-[#DC2626]/20 bg-[#FEF2F2] text-[#DC2626]"
                : "border-[#15803D]/20 bg-[#F0FDF4] text-[#15803D]"
            }`}
          >
            {message.text}
          </div>
        ) : null}

        {profiles.length === 0 ? (
          <div className="rounded-2xl border border-[#DBEAFE] bg-white px-4 py-10 text-center shadow-sm">
            <ShieldCheck className="mx-auto h-9 w-9 text-[#3B7BF0]/60" />
            <p className="mt-2 text-sm font-bold text-[#0B2557]">
              Belum ada data pengguna
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {profiles.map((p) => {
              const isBusy = busyId === p.id;
              return (
                <article
                  key={p.id}
                  className="rounded-2xl border border-[#DBEAFE] bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate text-sm font-bold text-[#0B2557]">
                          {p.nama}
                        </h2>
                        {p.id === currentUserId ? (
                          <span className="shrink-0 rounded-full bg-[#EAF2FE] px-2 py-0.5 text-[10px] font-bold text-[#1E5BD6]">
                            Anda
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#5B6B8C]">
                        {p.email ?? "-"}
                        {p.jabatan ? ` • ${p.jabatan}` : ""}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        p.aktif
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : "bg-[#F1F5F9] text-[#5B6B8C]"
                      }`}
                    >
                      {p.aktif ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2 border-t border-[#EAF2FE] pt-3">
                    <div className="flex-1">
                      <label className="sr-only">Role {p.nama}</label>
                      <select
                        value={p.role}
                        disabled={isBusy}
                        onChange={(e) =>
                          updateRole(p, e.target.value as UserRole)
                        }
                        className="h-10 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] px-3 text-xs font-bold text-[#0B2557] focus:border-[#1E5BD6] focus:bg-white focus:outline-none disabled:opacity-60"
                      >
                        <option value="admin">Admin</option>
                        <option value="guru">Guru / Ustadz</option>
                        <option value="operator">Operator</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => toggleAktif(p)}
                      className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-colors disabled:opacity-60 ${
                        p.aktif
                          ? "border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2]"
                          : "bg-[#15803D] text-white hover:bg-[#166534]"
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : null}
                      <span>{p.aktif ? "Nonaktifkan" : "Aktifkan"}</span>
                    </button>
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
