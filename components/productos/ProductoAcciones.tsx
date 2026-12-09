"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertTriangle,
  Eye,
  Loader2,
  MoreHorizontal,
  Pause,
  Play,
  Trash2,
} from "lucide-react";
import { borrarProducto, toggleEstadoProducto } from "@/lib/actions/productos";
import { toast } from "sonner";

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
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleToggle = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const result = await toggleEstadoProducto(id, estado);
      if (!result.ok) {
        setErrorMsg(result.error);
        toast.error(result.error);
      } else {
        toast.success(
          estado === "activo"
            ? "Publicación pausada."
            : "Publicación reactivada.",
        );
      }
    });
  };

  const handleConfirmDelete = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const result = await borrarProducto(id);
      if (!result.ok) {
        setErrorMsg(result.error);
        toast.error(result.error);
      } else {
        toast.success("Publicación eliminada correctamente.");
      }
      setConfirmDelete(false);
    });
  };

  return (
    <div className="inline-flex flex-col items-end gap-1">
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

        <DropdownMenuContent align="end" className="w-50">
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
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="w-4 h-4 mr-2" /> Eliminar
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {errorMsg && (
        <span role="alert" className="text-xs text-destructive max-w-52 text-right">
          {errorMsg}
        </span>
      )}

      <AlertDialog
        open={confirmDelete}
        onOpenChange={(open) => {
          if (!open && !isPending) setConfirmDelete(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" /> ¿Eliminar publicación?
            </AlertDialogTitle>
            <AlertDialogDescription>
              El producto dejará de estar disponible en el catálogo de Perfume
              Libre (soft delete).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirmDelete}
            >
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Eliminar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
