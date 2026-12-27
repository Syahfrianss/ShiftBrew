"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, History } from "lucide-react";
import { cn } from "cn";

const navItems = [
  { href: "/home", label: "Beranda", icon: Home },
  { href: "/history", label: "Riwayat", icon: History },
];

export function EmployeeNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi karyawan"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background"
    >
      <div className="mx-auto flex max-w-md">
        {navItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-medium transition-colors",
                active ? "text-espresso" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon aria-hidden="true" className="size-5" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
