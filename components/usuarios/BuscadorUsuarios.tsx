"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { useDebouncedCallback } from "@/hooks/use-debounced-callback";

export function BuscadorUsuarios() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);
    if (term) {
      params.set("q", term);
    } else {
      params.delete("q");
    }
    params.set("page", "1");

    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`);
    });
  }, 300);

  return (
    <div className="relative w-full sm:w-80">
      <Search
        className={`absolute left-2.5 top-2.5 h-4 w-4 ${isPending ? "text-primary animate-pulse" : "text-muted-foreground"}`}
      />
      <Input
        type="search"
        placeholder="Buscar por nombre o email..."
        className="pl-8 bg-card"
        defaultValue={searchParams.get("q")?.toString()}
        onChange={(e) => handleSearch(e.target.value)}
      />
    </div>
  );
}
