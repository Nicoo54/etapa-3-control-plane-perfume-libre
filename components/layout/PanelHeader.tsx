"use client";

import { ClerkLoaded, ClerkLoading, UserButton, useUser } from "@clerk/nextjs";
import { Moon, ShieldCheck, Sun, Menu } from "lucide-react";
import { useTheme } from "next-themes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function PanelHeader({
  onToggleMobileMenu,
}: {
  onToggleMobileMenu?: () => void;
}) {
  const { theme, setTheme } = useTheme();
  const { user } = useUser();

  return (
    <header className="h-14 shrink-0 bg-card border-b border-border/60 flex items-center justify-between px-4 sm:px-6 gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {onToggleMobileMenu && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggleMobileMenu}
            className="lg:hidden rounded-sm"
            aria-label="Abrir menú de navegación"
          >
            <Menu className="size-4" />
          </Button>
        )}

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-sm font-semibold tracking-tight text-foreground truncate">
            Perfume Libre
          </span>
          <span className="text-muted-foreground/50 text-sm select-none">·</span>
          <span className="text-sm font-medium text-muted-foreground truncate">
            Control
          </span>
        </div>

        <Badge
          variant="outline"
          className="hidden sm:inline-flex rounded-sm border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-medium px-2 py-0.5"
        >
          <span className="size-1.5 rounded-full bg-emerald-500 mr-1" />
          Operativo
        </Badge>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="rounded-sm text-muted-foreground hover:text-foreground"
          aria-label="Cambiar tema"
        >
          <Sun className="size-4 dark:hidden" />
          <Moon className="size-4 hidden dark:block" />
        </Button>

        <div className="h-5 w-px bg-border/60 hidden sm:block" />

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex flex-col items-end leading-tight">
            <span className="text-xs font-medium text-foreground max-w-[140px] truncate">
              {user?.fullName ||
                user?.primaryEmailAddress?.emailAddress ||
                "Administrador"}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              <ShieldCheck className="size-2.5 text-accent" />
              ADMIN
            </span>
          </div>

          <div className="size-7 flex items-center justify-center shrink-0">
            <ClerkLoading>
              <div className="size-7 rounded-sm bg-muted animate-pulse" />
            </ClerkLoading>
            <ClerkLoaded>
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "w-7 h-7 rounded-sm",
                  },
                }}
              />
            </ClerkLoaded>
          </div>
        </div>
      </div>
    </header>
  );
}
