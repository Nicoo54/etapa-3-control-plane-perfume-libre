"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  Loader2,
  Trash2,
} from "lucide-react";
import { ejecutarModeracion } from "@/lib/actions/moderacion";
import { toast } from "sonner";

type Decision = "RECHAZAR" | "OCULTAR" | "ELIMINAR";

const DECISION_CONFIG: Record<
  Decision,
  {
    title: string;
    description: string;
    confirmLabel: string;
    variant: "default" | "destructive";
  }
> = {
  RECHAZAR: {
    title: "¿Desestimar reporte?",
    description:
      "La reseña es válida y no viola las políticas. El ticket se marcará como resuelto.",
    confirmLabel: "Confirmar",
    variant: "default",
  },
  OCULTAR: {
    title: "¿Ocultar Reseña del Marketplace?",
    description:
      "La reseña no se eliminará de la base de datos, pero dejará de ser visible públicamente.",
    confirmLabel: "Ocultar",
    variant: "default",
  },
  ELIMINAR: {
    title: "Peligro: Acción irreversible",
    description:
      "Estás a punto de eliminar esta reseña definitivamente de la base de datos.",
    confirmLabel: "Eliminar",
    variant: "destructive",
  },
};

export function ModeracionAcciones({ idReporte }: { idReporte: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirmDecision, setConfirmDecision] = useState<Decision | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirm = () => {
    if (!confirmDecision) return;
    const decision = confirmDecision;
    setErrorMsg(null);

    startTransition(async () => {
      const result = await ejecutarModeracion(idReporte, decision);
      if (!result.ok) {
        setErrorMsg(result.error);
        toast.error(result.error);
        setConfirmDecision(null);
        return;
      }
      toast.success("Acción de moderación ejecutada.");
      setConfirmDecision(null);
      router.push("/moderacion");
      router.refresh();
    });
  };

  const activeConfig = confirmDecision
    ? DECISION_CONFIG[confirmDecision]
    : null;

  return (
    <div className="space-y-3">
      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <Button
        variant="outline"
        className="w-full justify-start"
        disabled={isPending}
        onClick={() => setConfirmDecision("RECHAZAR")}
      >
        <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-500" />
        Desestimar Reporte
      </Button>

      <Button
        variant="secondary"
        className="w-full justify-start"
        disabled={isPending}
        onClick={() => setConfirmDecision("OCULTAR")}
      >
        <EyeOff className="w-4 h-4 mr-2 text-amber-500" />
        Ocultar Reseña
      </Button>

      <Button
        variant="destructive"
        className="w-full justify-start"
        disabled={isPending}
        onClick={() => setConfirmDecision("ELIMINAR")}
      >
        <Trash2 className="w-4 h-4 mr-2" />
        Eliminar Permanente
      </Button>

      <AlertDialog
        open={confirmDecision !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setConfirmDecision(null);
        }}
      >
        {activeConfig && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle
                className={
                  activeConfig.variant === "destructive"
                    ? "text-destructive flex items-center gap-2"
                    : ""
                }
              >
                {activeConfig.variant === "destructive" && (
                  <AlertTriangle className="w-5 h-5" />
                )}
                {activeConfig.title}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {activeConfig.description}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>
                Cancelar
              </AlertDialogCancel>
              <Button
                variant={activeConfig.variant}
                disabled={isPending}
                onClick={handleConfirm}
              >
                {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {activeConfig.confirmLabel}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}
