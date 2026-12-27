"use client";

import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogout() {
    if (isLoading) return;
    setIsLoading(true);

    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Tetap lanjutkan penghapusan sesi server & redirect
    }

    try {
      await fetch("/auth/signout", { method: "POST" });
    } catch {
      // Tetap lakukan hard redirect ke /login
    }

    window.location.href = "/login";
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isLoading}
      className="flex min-h-[60px] w-full items-center justify-between rounded-2xl border border-[#FECACA] bg-white px-4 py-3 text-left shadow-sm transition-colors hover:bg-red-50 disabled:opacity-70"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <LogOut className="h-5 w-5" />
          )}
        </span>
        <div>
          <span className="block text-sm font-bold text-red-600">
            {isLoading ? "Keluar dari sesi..." : "Keluar (Logout)"}
          </span>
          <span className="block text-[11px] text-[#5B6B8C]">
            Keluar dari sesi akun saat ini
          </span>
        </div>
      </div>
    </button>
  );
}
