"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, History } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "cn";

const navItems = [
  { href: "/home", label: "Beranda", icon: Home },
  { href: "/history", label: "Riwayat", icon: History },
];

export function EmployeeNav() {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  return (
    <nav
      aria-label="Navigasi karyawan"
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="glass flex w-full max-w-md items-center gap-1 rounded-full p-1.5">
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
                "relative flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm font-medium transition-colors",
                active
                  ? "text-primary-foreground"
                  : "text-foreground hover:bg-muted/60",
              )}
            >
              {active && !reduce && (
                <motion.span
                  layoutId="employee-nav-active"
                  className="absolute inset-0 rounded-full bg-primary"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              {active && reduce && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-primary"
                />
              )}
              <Icon aria-hidden="true" className="relative size-5" />
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
