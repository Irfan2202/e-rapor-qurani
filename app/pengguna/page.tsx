import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import {
  PenggunaClient,
  type ProfileItem,
} from "@/components/pengguna/pengguna-client";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/types";

async function PenggunaContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <ShieldAlert className="h-10 w-10 text-[#DC2626]" />
        <h1 className="mt-3 text-base font-extrabold text-[#0B2557]">
          Akses Ditolak
        </h1>
        <p className="mt-1 text-xs text-[#5B6B8C]">
          Silakan masuk terlebih dahulu menggunakan akun Admin.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1E5BD6] px-4 text-xs font-bold text-white"
        >
          <span>Ke Halaman Login</span>
        </Link>
      </div>
    );
  }

  const { data: myProfile } = await supabase
    .from("profiles")
    .select("role, aktif")
    .eq("id", user.id)
    .maybeSingle();

  if (!myProfile || myProfile.role !== "admin" || !myProfile.aktif) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
          <ShieldAlert className="h-7 w-7" />
        </span>
        <h1 className="mt-3 text-base font-extrabold text-[#0B2557]">
          Akses Khusus Admin
        </h1>
        <p className="mt-1 max-w-[280px] text-xs leading-relaxed text-[#5B6B8C]">
          Halaman Manajemen Pengguna hanya dapat diakses oleh akun dengan peran{" "}
          <strong>Admin PKBM</strong>.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1E5BD6] px-4 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
    );
  }

  const { data: list, error } = await supabase
    .from("profiles")
    .select("id, nama, email, jabatan, role, aktif")
    .order("nama", { ascending: true });

  const initialProfiles: ProfileItem[] = (list ?? []).map((p) => ({
    id: p.id,
    nama: p.nama,
    email: p.email,
    jabatan: p.jabatan,
    role: p.role as UserRole,
    aktif: p.aktif,
  }));

  return (
    <PenggunaClient
      initialProfiles={initialProfiles}
      currentUserId={user.id}
      loadError={error?.message ?? null}
    />
  );
}

export default function PenggunaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-5 text-xs text-[#5B6B8C]">
          Memuat data pengguna...
        </div>
      }
    >
      <PenggunaContent />
    </Suspense>
  );
}
