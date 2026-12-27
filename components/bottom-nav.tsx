"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ClipboardCheck,
  Home,
  MoreHorizontal,
  Users,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: typeof Home;
  isCenter?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Beranda", href: "/", icon: Home },
  { label: "Jadwal", href: "/jadwal", icon: CalendarDays },
  {
    label: "Penilaian",
    href: "/penilaian",
    icon: ClipboardCheck,
    isCenter: true,
  },
  { label: "Siswa", href: "/siswa", icon: Users },
  { label: "Lainnya", href: "/lainnya", icon: MoreHorizontal },
];

export function BottomNav() {
  const pathname = usePathname();

  if (pathname === "/login") {
    return null;
  }

  return (
    <nav
      aria-label="Navigasi utama"
      className="no-print sticky bottom-0 z-40 w-full border-t border-[#DBEAFE] bg-white/95 backdrop-blur-sm print:hidden"
    >
      <div className="grid h-[70px] grid-cols-5 items-end px-1 pb-2 pt-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          if (item.isCenter) {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className="group flex min-h-[44px] flex-col items-center justify-end gap-1"
              >
                <span
                  className={`-mt-6 flex h-13 w-13 items-center justify-center rounded-full border-4 border-white shadow-md transition-transform active:scale-95 ${
                    isActive
                      ? "bg-[#C2570A] text-white"
                      : "bg-[#F97316] text-white group-hover:bg-[#EA660C]"
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.25} />
                </span>
                <span
                  className={`text-[11px] font-semibold leading-none ${
                    isActive ? "text-[#C2570A]" : "text-[#5B6B8C]"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 transition-colors"
            >
              <span
                className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
                  isActive
                    ? "bg-[#EAF2FE] text-[#1E5BD6]"
                    : "text-[#5B6B8C]"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.9} />
              </span>
              <span
                className={`text-[11px] leading-none ${
                  isActive
                    ? "font-bold text-[#1E5BD6]"
                    : "font-medium text-[#5B6B8C]"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
