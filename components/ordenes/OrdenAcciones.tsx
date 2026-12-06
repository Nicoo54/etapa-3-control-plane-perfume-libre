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
import { MoreHorizontal, Eye, Ban, Undo2, Loader2 } from "lucide-react";
import Link from "next/link";
import { cancelarOrden, reembolsarOrden } from "@/lib/actions/ordenes";

export function OrdenAcciones({
  id,
  showViewDetails = true,
}: {
  id: string;
  showViewDetails?: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  const handleCancelar = () => {
    startTransition(async () => {
      await cancelarOrden(id);
    });
  };

  const handleReembolsar = () => {
    startTransition(async () => {
      await reembolsarOrden(id);
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="h-8 w-8 p-0"
            disabled={isPending}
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

      <DropdownMenuContent align="end" className="w-50">
        {showViewDetails && (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel>Navegación</DropdownMenuLabel>
              <DropdownMenuItem
                render={<Link href={`/ordenes/${id}`} />}
                className="cursor-pointer"
              >
                <Eye className="w-4 h-4 mr-2" /> Ver Detalles
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}

        <DropdownMenuGroup>
          <DropdownMenuLabel>Resolución</DropdownMenuLabel>
          <DropdownMenuItem
            className="cursor-pointer text-amber-600 focus:text-amber-600"
            onClick={handleReembolsar}
          >
            <Undo2 className="w-4 h-4 mr-2" /> Forzar Reembolso
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer text-destructive focus:text-destructive"
            onClick={handleCancelar}
          >
            <Ban className="w-4 h-4 mr-2" /> Cancelar Orden
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
