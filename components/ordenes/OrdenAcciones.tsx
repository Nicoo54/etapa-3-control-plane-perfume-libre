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
  Ban,
  Eye,
  Loader2,
  MoreHorizontal,
  Undo2,
} from "lucide-react";
import { cancelarOrden, reembolsarOrden } from "@/lib/actions/ordenes";
import { toast } from "sonner";

type OrdenConfirmAction = "refund" | "cancel";

const ORDEN_DIALOG_CONFIG: Record<
  OrdenConfirmAction,
  {
    title: string;
    description: string;
    confirmLabel: string;
    variant: "default" | "destructive";
  }
> = {
  refund: {
    title: "¿Forzar reembolso de la orden?",
    description:
      "Esta acción solicitará el reembolso al servicio correspondiente y modificará el estado financiero de la orden.",
    confirmLabel: "Confirmar Reembolso",
    variant: "default",
  },
  cancel: {
    title: "¿Cancelar esta orden?",
    description:
      "La orden pasará a estado Cancelado. Verificá si corresponde notificar al comprador o al vendedor.",
    confirmLabel: "Cancelar Orden",
    variant: "destructive",
  },
};

export function OrdenAcciones({
  id,
  showViewDetails = true,
}: {
  id: string;
  showViewDetails?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [confirmAction, setConfirmAction] = useState<OrdenConfirmAction | null>(
    null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirm = () => {
    if (!confirmAction) return;
    const action = confirmAction;
    setErrorMsg(null);

    startTransition(async () => {
      const result =
        action === "refund"
          ? await reembolsarOrden(id)
          : await cancelarOrden(id);

      if (!result.ok) {
        setErrorMsg(result.error);
        toast.error(result.error);
      } else {
        toast.success(
          action === "refund"
            ? "Reembolso solicitado correctamente."
            : "Orden cancelada correctamente.",
        );
      }
      setConfirmAction(null);
    });
  };

  const dialogConfig = confirmAction
    ? ORDEN_DIALOG_CONFIG[confirmAction]
    : null;

  return (
    <div className="inline-flex flex-col items-end gap-1">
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
              onClick={() => setConfirmAction("refund")}
            >
              <Undo2 className="w-4 h-4 mr-2" /> Forzar Reembolso
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer text-destructive focus:text-destructive"
              onClick={() => setConfirmAction("cancel")}
            >
              <Ban className="w-4 h-4 mr-2" /> Cancelar Orden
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
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setConfirmAction(null);
        }}
      >
        {dialogConfig && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle
                className={
                  dialogConfig.variant === "destructive"
                    ? "text-destructive flex items-center gap-2"
                    : ""
                }
              >
                {dialogConfig.variant === "destructive" && (
                  <AlertTriangle className="w-5 h-5" />
                )}
                {dialogConfig.title}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {dialogConfig.description}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>Volver</AlertDialogCancel>
              <Button
                variant={dialogConfig.variant}
                disabled={isPending}
                onClick={handleConfirm}
              >
                {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {dialogConfig.confirmLabel}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}
