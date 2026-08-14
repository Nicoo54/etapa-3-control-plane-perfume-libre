"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  ArrowRightLeft,
  Users,
  Package,
  Star,
  Truck,
  Sun,
  Moon,
  Activity,
  ChevronsLeft,
  ShoppingBag,
  PackageOpen,
  ShieldAlert,
} from "lucide-react";
import { useState, Suspense } from "react";
import { useTheme } from "next-themes";
import ClerkButton from "./ClerkButton";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/usuarios", label: "Usuarios", icon: Users },
  { href: "/ordenes", label: "Órdenes", icon: ShoppingBag },
  { href: "/productos", label: "Productos", icon: PackageOpen },
  { href: "/moderacion", label: "Moderación", icon: ShieldAlert },
  { href: "/alertas", label: "Alertas", icon: Activity },
];

function SidebarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [expanded, setExpanded] = useState(false);
  const { theme, setTheme } = useTheme();

  const currentRange = searchParams.get("rango");

  const createHrefWithRange = (baseHref: string) => {
    if (currentRange) {
      return `${baseHref}?rango=${currentRange}`;
    }
    return baseHref;
  };

  return (
    <>
      <div
        className={`shrink-0 h-screen transition-all duration-300 ${
          expanded ? "w-64" : "w-18"
        }`}
      />

      <aside
        onClick={() => setExpanded((prev) => !prev)}
        className={`fixed left-0 top-0 h-screen bg-sidebar border-r border-border transition-all duration-300 ease-in-out overflow-hidden z-50 flex flex-col cursor-pointer ${
          expanded ? "w-64" : "w-18"
        }`}
      >
        {expanded && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(false);
            }}
            className="absolute right-2.5 top-5.5 w-6 h-6 flex items-center justify-center rounded-md bg-muted text-muted-foreground hover:bg-primary/15 hover:text-primary transition-colors z-10"
            aria-label="Contraer sidebar"
          >
            <ChevronsLeft className="h-3.5 w-3.5" />
          </button>
        )}

        {/* Header / Logo del Sidebar */}
        <div className="h-16 flex items-center px-4 border-b border-border min-w-[256px]">
          <div className="w-10 h-10 flex items-center justify-center shrink-0">
            <LayoutDashboard className="h-7 w-7 text-primary" />
          </div>
          <h1
            className={`text-xl font-bold text-primary ml-3 whitespace-nowrap transition-opacity duration-300 ${
              expanded ? "opacity-100" : "opacity-0"
            }`}
          >
            Control
          </h1>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2 min-w-[256px]">
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={createHrefWithRange(item.href)}
                onClick={(e) => e.stopPropagation()}
                className={`flex items-center rounded-lg whitespace-nowrap transition-colors ${
                  isActive
                    ? "text-primary font-semibold"
                    : "text-muted-foreground"
                } ${
                  expanded
                    ? isActive
                      ? "bg-primary/15"
                      : "hover:bg-muted hover:text-foreground"
                    : ""
                }`}
              >
                <div
                  className={`w-10 h-10 flex items-center justify-center rounded-lg shrink-0 transition-colors ${
                    !expanded && isActive ? "bg-primary/15" : ""
                  } ${!expanded ? "hover:bg-muted" : ""}`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <span
                  className={`text-sm whitespace-nowrap transition-opacity duration-300 ${
                    expanded ? "opacity-100" : "opacity-0"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Footer del Sidebar */}
        <div className="border-t border-border p-4 space-y-2 min-w-[256px]">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setTheme(theme === "dark" ? "light" : "dark");
            }}
            className={`w-full flex items-center rounded-lg whitespace-nowrap text-muted-foreground transition-colors ${
              expanded ? "hover:bg-muted hover:text-foreground" : ""
            }`}
          >
            <div
              className={`w-10 h-10 flex items-center justify-center rounded-lg shrink-0 transition-colors ${
                !expanded ? "hover:bg-muted" : ""
              }`}
            >
              <Sun className="h-5 w-5 dark:hidden" />
              <Moon className="h-5 w-5 hidden dark:block" />
            </div>
            <span
              className={`text-sm font-medium whitespace-nowrap transition-opacity duration-300 ${
                expanded ? "opacity-100" : "opacity-0"
              }`}
            >
              Cambiar Tema
            </span>
          </button>

          <ClerkButton expanded={expanded} />
        </div>
      </aside>
    </>
  );
}

export function Sidebar() {
  return (
    <Suspense
      fallback={
        <div className="w-18 shrink-0 h-screen bg-sidebar border-r border-border" />
      }
    >
      <SidebarInner />
    </Suspense>
  );
}
