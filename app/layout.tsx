import type { Metadata, Viewport } from "next";
import { Amiri, Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { BottomNav } from "@/components/bottom-nav";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

export const metadata: Metadata = {
  title: "E-Rapor Qur'ani — PKBM Sekolah Imam Malik Bandung",
  description:
    "Aplikasi penilaian FKQ, Tahsin, Tahfidzul Qur'an, absensi, agenda, dan rapor prestasi PKBM Sekolah Imam Malik Bandung.",
};

export const viewport: Viewport = {
  themeColor: "#1E5BD6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${amiri.variable} antialiased`}
    >
      <body className="min-h-screen bg-[#e6eefb] font-sans text-[#0B2557]">
        <div className="app-shell relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-[#F4F8FF] shadow-sm">
          <main className="flex flex-1 flex-col">{children}</main>
          <Suspense fallback={null}>
            <BottomNav />
          </Suspense>
        </div>
      </body>
    </html>
  );
}
