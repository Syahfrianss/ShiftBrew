"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ClipboardList,
  Coffee,
  LayoutDashboard,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  X,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoutButton } from "@/components/logout-button";
import { cn } from "cn";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/outlets", label: "Outlet", icon: MapPin },
  { href: "/employees", label: "Karyawan", icon: Users },
  { href: "/schedule", label: "Jadwal", icon: CalendarDays },
  { href: "/attendance", label: "Absensi", icon: ClipboardList },
];

type Props = {
  fullName: string;
  children: ReactNode;
};

export function ManagerShell({ fullName, children }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const isDashboard =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isEmployees =
    pathname === "/employees" || pathname.startsWith("/employees/");

  return (
    <div className="flex min-h-dvh">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background px-4 py-3 lg:px-6">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="lg:hidden"
            aria-label="Buka menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu aria-hidden="true" />
          </Button>
          <span className="text-sm font-semibold text-espresso lg:hidden">
            ShiftBrew
          </span>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {fullName}
            </span>
            <LogoutButton />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-10 lg:px-8 lg:py-8">
          {isDashboard ? (
            <div className="mx-auto w-full max-w-5xl">{children}</div>
          ) : (
            <div
              className={cn(
                "glass mx-auto w-full p-4 sm:p-6 lg:p-8",
                isEmployees ? "max-w-6xl" : "max-w-5xl",
              )}
            >
              {children}
            </div>
          )}
        </main>
      </div>

      <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </div>
  );
}

function Sidebar({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  return (
    <aside
      className={cn(
        "glass sticky top-0 hidden h-dvh shrink-0 flex-col rounded-none border-y-0 border-l-0 lg:flex",
        collapsed ? "w-20" : "w-60",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2 px-4 py-4",
          collapsed && "justify-center px-0",
        )}
      >
        <span
          aria-hidden="true"
          className="inline-grid size-9 place-items-center rounded-full bg-primary text-primary-foreground"
        >
          <Coffee aria-hidden="true" className="size-5" />
        </span>
        {!collapsed && (
          <div className="leading-tight">
            <p className="font-heading text-sm font-bold tracking-tight text-espresso">
              ShiftBrew
            </p>
            <p className="text-xs text-muted-foreground">Manajer</p>
          </div>
        )}
      </div>

      <nav aria-label="Navigasi manajer" className="flex flex-1 flex-col gap-1 px-3">
        {navItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              title={collapsed ? item.label : undefined}
              className={cn(
                "relative flex items-center gap-3 rounded-full px-3 py-2.5 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                active
                  ? "text-primary-foreground"
                  : "text-foreground hover:bg-muted/60",
              )}
            >
              {active && !reduce && (
                <motion.span
                  layoutId="manager-nav-active"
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
              <Icon aria-hidden="true" className="relative size-5 shrink-0" />
              {!collapsed && <span className="relative">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn("w-full", collapsed && "px-0")}
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Lebarkan sidebar" : "Lipat sidebar"}
          title={collapsed ? "Lebarkan sidebar" : "Lipat sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose aria-hidden="true" />
              <span>Lipat</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}

function MobileDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            type="button"
            aria-label="Tutup menu"
            tabIndex={-1}
            className="fixed inset-0 z-40 bg-espresso/40"
            initial={reduce ? { opacity: 0 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.aside
            className="glass fixed inset-y-0 left-0 z-50 flex w-72 flex-col rounded-none border-y-0 border-l-0"
            initial={reduce ? { x: 0 } : { x: "-100%" }}
            animate={{ x: 0 }}
            exit={reduce ? { x: 0 } : { x: "-100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 40 }}
          >
            <div className="flex items-center justify-between px-4 py-4">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-grid size-9 place-items-center rounded-full bg-primary text-primary-foreground"
                >
                  <Coffee aria-hidden="true" className="size-5" />
                </span>
                <div className="leading-tight">
                  <p className="font-heading text-sm font-bold tracking-tight text-espresso">
                    ShiftBrew
                  </p>
                  <p className="text-xs text-muted-foreground">Manajer</p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Tutup menu"
                onClick={onClose}
              >
                <X aria-hidden="true" />
              </Button>
            </div>
            <nav
              aria-label="Navigasi manajer"
              className="flex flex-1 flex-col gap-1 px-3"
            >
              {navItems.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-full px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "text-primary-foreground"
                        : "text-foreground hover:bg-muted/60",
                    )}
                  >
                    {active && !reduce && (
                      <motion.span
                        layoutId="manager-drawer-active"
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
                    <Icon aria-hidden="true" className="relative size-5 shrink-0" />
                    <span className="relative">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}


