"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";

export function FiltrosAuditoria() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const handleFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value && value !== "todos") {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set("page", "1");

    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`);
    });
  };

  const handleSearch = useDebouncedCallback((value: string) => {
    handleFilter("q", value);
  }, 300);

  return (
    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
      <div className="relative w-full sm:w-72 shrink-0">
        <Search
          className={`absolute left-2.5 top-2.5 h-4 w-4 ${isPending ? "text-primary animate-pulse" : "text-muted-foreground"}`}
        />
        <Input
          type="search"
          placeholder="Buscar actor, acción o entidad ID..."
          className="pl-8 bg-card text-xs sm:text-sm"
          defaultValue={searchParams.get("q")?.toString()}
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      <select
        aria-label="Filtrar auditoría por tipo de entidad"
        className="bg-card text-foreground border border-input rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring shrink-0"
        defaultValue={searchParams.get("tipo")?.toString() || "todos"}
        onChange={(e) => handleFilter("tipo", e.target.value)}
      >
        <option value="todos">Entidad: Todas</option>
        <option value="USER">Usuarios</option>
        <option value="ORDER">Órdenes</option>
        <option value="PRODUCT">Productos</option>
        <option value="REPORT">Moderación</option>
      </select>
    </div>
  );
}
