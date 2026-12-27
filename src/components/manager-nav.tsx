"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/outlets", label: "Outlet" },
  { href: "/employees", label: "Karyawan" },
  { href: "/schedule", label: "Jadwal" },
  { href: "/attendance", label: "Absensi" },
];

export function ManagerNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi manajer" className="flex gap-1">
      {navItems.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-muted",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
