"use client";
import { useTransition } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  MoreHorizontal,
  Eye,
  Pause,
  Play,
  Trash2,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { toggleEstadoProducto, borrarProducto } from "@/lib/api/productos";

interface AccionesProps {
  id: string;
  estado: "activo" | "pausado" | "borrado";
  showViewDetails?: boolean;
}

export function ProductoAcciones({
  id,
  estado,
  showViewDetails = true,
}: AccionesProps) {
  const [isPending, startTransition] = useTransition();

  const handleToggle = () =>
    startTransition(async () => await toggleEstadoProducto(id, estado));
  const handleBorrar = () =>
    startTransition(async () => await borrarProducto(id));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="h-8 w-8 p-0"
            disabled={isPending || estado === "borrado"}
          />
        }
      >
        <span className="sr-only">Abrir menú</span>
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
        ) : (
          <MoreHorizontal className="h-4 w-4" />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-5
      0"
      >
        {showViewDetails && (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Navegación</DropdownMenuLabel>
              <DropdownMenuItem
                render={<Link href={`/productos/${id}`} />}
                className="cursor-pointer"
              >
                <Eye className="w-4 h-4 mr-2" /> Ver Detalles
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}

        <DropdownMenuGroup>
          <DropdownMenuLabel>Moderación</DropdownMenuLabel>
          <DropdownMenuItem className="cursor-pointer" onClick={handleToggle}>
            {estado === "activo" ? (
              <>
                <Pause className="w-4 h-4 mr-2 text-amber-600" /> Pausar
                Publicación
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2 text-emerald-600" /> Reanudar
                Publicación
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer text-destructive focus:text-destructive"
            onClick={handleBorrar}
          >
            <Trash2 className="w-4 h-4 mr-2" /> Eliminar
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
