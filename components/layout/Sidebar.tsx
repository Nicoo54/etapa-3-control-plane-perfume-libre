"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Activity,
  ChevronsLeft,
  ClipboardList,
  ShoppingBag,
  PackageOpen,
  ShieldAlert,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Resumen", icon: LayoutDashboard },
  { href: "/ordenes", label: "Órdenes", icon: ShoppingBag },
  { href: "/productos", label: "Catálogo", icon: PackageOpen },
  { href: "/usuarios", label: "Usuarios", icon: Users },
  { href: "/moderacion", label: "Moderación", icon: ShieldAlert },
  { href: "/alertas", label: "Alertas", icon: Activity },
  { href: "/auditoria", label: "Auditoría", icon: ClipboardList },
];

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        onClick={onToggleCollapse}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-sidebar border-r border-border/60 overflow-hidden transition-all duration-200 cursor-pointer lg:static lg:translate-x-0",
          collapsed ? "lg:w-16" : "lg:w-60",
          mobileOpen ? "translate-x-0 w-64" : "-translate-x-full w-64",
        )}
      >
        <div className="h-14 shrink-0 flex items-center justify-between px-3.5 border-b border-border/60">
          <Link
            href="/dashboard"
            onClick={(e) => {
              e.stopPropagation();
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="size-8 rounded-sm flex items-center justify-center shrink-0">
              <LayoutDashboard className="size-5 text-accent" />
            </div>
            {!collapsed && (
              <span className="text-base font-semibold tracking-tight text-foreground truncate">
                Control
              </span>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCollapse();
              }}
              className="hidden lg:inline-flex size-6 items-center justify-center rounded-sm bg-secondary text-muted-foreground hover:bg-secondary/80 hover:text-foreground transition-colors"
              aria-label="Contraer sidebar"
            >
              <ChevronsLeft className="size-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCloseMobile();
            }}
            className="lg:hidden inline-flex size-7 items-center justify-center rounded-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
            aria-label="Cerrar menú"
          >
            <X className="size-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-4 space-y-1">
          {!collapsed && (
            <div className="px-2 pb-1.5 text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
              Operación
            </div>
          )}
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseMobile();
                }}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-sm px-2.5 py-2 text-sm transition-colors",
                  collapsed && "lg:justify-center lg:px-0",
                  isActive
                    ? "bg-secondary text-foreground font-medium border-l-2 border-accent"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    isActive ? "text-foreground" : "text-muted-foreground",
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
