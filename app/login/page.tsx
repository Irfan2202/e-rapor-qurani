"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Mohon isi alamat email dan kata sandi terlebih dahulu.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes("invalid login credentials")) {
          setErrorMessage("Email atau kata sandi tidak sesuai.");
        } else if (
          error.message.toLowerCase().includes("email not confirmed")
        ) {
          setErrorMessage(
            "Email belum terkonfirmasi. Silakan hubungi Admin PKBM."
          );
        } else {
          setErrorMessage(error.message);
        }
        return;
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Terjadi kendala saat masuk. Silakan coba kembali."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-[#F4F8FF]">
      {/* Header Biru Pendidikan */}
      <header className="rounded-b-[28px] bg-gradient-to-br from-[#0B2557] via-[#0E2E6E] to-[#1E5BD6] px-6 pb-10 pt-12 text-white shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
            <BookOpen className="h-6 w-6 text-white" strokeWidth={2.2} />
          </div>
          <span className="inline-flex items-center rounded-full bg-[#F97316] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
            PKBM Imam Malik
          </span>
        </div>

        <h1 className="text-2xl font-extrabold leading-tight tracking-tight">
          E-Rapor Qur&apos;ani
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#DBEAFE]">
          Sistem Penilaian FKQ, Tahsin &amp; Tahfidzul Qur&apos;an — PKBM
          Sekolah Imam Malik Bandung
        </p>
      </header>

      {/* Form Login */}
      <section className="flex flex-1 flex-col px-5 pb-8 pt-6">
        <div className="rounded-2xl border border-[#DBEAFE] bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-[#0B2557]">Masuk ke Akun</h2>
            <p className="mt-0.5 text-xs text-[#5B6B8C]">
              Gunakan email dan kata sandi resmi yang terdaftar di lembaga.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-semibold text-[#0B2557]"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B8C]" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={isLoading}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="nama@imammalik.sch.id"
                  className="h-12 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] pl-10 pr-4 text-sm text-[#0B2557] placeholder:text-[#5B6B8C]/70 focus:border-[#1E5BD6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E5BD6]/20 disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold text-[#0B2557]"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6B8C]" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Masukkan kata sandi"
                  className="h-12 w-full rounded-xl border border-[#DBEAFE] bg-[#F4F8FF] pl-10 pr-12 text-sm text-[#0B2557] placeholder:text-[#5B6B8C]/70 focus:border-[#1E5BD6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E5BD6]/20 disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#5B6B8C] hover:bg-[#EAF2FE] hover:text-[#1E5BD6] disabled:opacity-60"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs text-[#5B6B8C]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  disabled={isLoading}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-[#DBEAFE] text-[#1E5BD6] accent-[#1E5BD6]"
                />
                <span>Ingat saya</span>
              </label>
              <Link
                href="/login#lupa-sandi"
                className="inline-flex min-h-[40px] items-center text-xs font-semibold text-[#1E5BD6] hover:text-[#0E2E6E]"
              >
                Lupa kata sandi?
              </Link>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#DC2626]"
              >
                {errorMessage}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1E5BD6] px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1643A8] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <span>Masuk</span>
              )}
            </button>
          </form>
        </div>

        <div className="mt-auto pt-8 text-center">
          <p className="font-arabic text-base text-[#0E2E6E]">
            بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
          </p>
          <p className="mt-1.5 text-[11px] text-[#5B6B8C]">
            PKBM Sekolah Imam Malik Bandung &bull; Tahun Ajaran 2026/2027
          </p>
        </div>
      </section>
    </div>
  );
}
