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
  Shield,
  User,
  UserCheck,
} from "lucide-react";
import { cambiarRolUsuario, toggleEstadoUsuario } from "@/lib/actions/usuarios";
import { toast } from "sonner";

interface UsuarioAccionesProps {
  user: {
    id: string;
    rol: string;
    estado: string;
  };
  showViewDetails?: boolean;
}

type UsuarioConfirmAction = "promote" | "demote" | "ban" | "unban";

const USUARIO_DIALOG_CONFIG: Record<
  UsuarioConfirmAction,
  {
    title: string;
    description: string;
    confirmLabel: string;
    variant: "default" | "destructive";
  }
> = {
  promote: {
    title: "¿Otorgar permisos de Administrador?",
    description:
      "Este usuario tendrá acceso completo al Control Plane para moderar, reembolsar y administrar cuentas.",
    confirmLabel: "Hacer Administrador",
    variant: "default",
  },
  demote: {
    title: "¿Quitar permisos de Administrador?",
    description:
      "El usuario perderá el acceso al Control Plane de inmediato.",
    confirmLabel: "Quitar Admin",
    variant: "destructive",
  },
  ban: {
    title: "¿Suspender esta cuenta?",
    description:
      "El usuario no podrá iniciar sesión ni operar en el ecosistema mientras permanezca suspendido.",
    confirmLabel: "Suspender Cuenta",
    variant: "destructive",
  },
  unban: {
    title: "¿Reactivar esta cuenta?",
    description:
      "El usuario recuperará su acceso habitual a la plataforma.",
    confirmLabel: "Reactivar Cuenta",
    variant: "default",
  },
};

export function UsuarioAcciones({
  user,
  showViewDetails = true,
}: UsuarioAccionesProps) {
  const [isPending, startTransition] = useTransition();
  const [confirmAction, setConfirmAction] =
    useState<UsuarioConfirmAction | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirm = () => {
    if (!confirmAction) return;
    const action = confirmAction;
    setErrorMsg(null);

    startTransition(async () => {
      const result =
        action === "promote"
          ? await cambiarRolUsuario(user.id, "ADMIN")
          : action === "demote"
            ? await cambiarRolUsuario(user.id, "USER")
            : await toggleEstadoUsuario(user.id, user.estado);

      if (!result.ok) {
        setErrorMsg(result.error);
        toast.error(result.error);
      } else {
        const successMessages: Record<UsuarioConfirmAction, string> = {
          promote: "Rol actualizado a Administrador.",
          demote: "Permisos de Administrador removidos.",
          ban: "Cuenta suspendida correctamente.",
          unban: "Cuenta reactivada correctamente.",
        };
        toast.success(successMessages[action]);
      }
      setConfirmAction(null);
    });
  };

  const dialogConfig = confirmAction
    ? USUARIO_DIALOG_CONFIG[confirmAction]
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
                  render={<Link href={`/usuarios/${user.id}`} />}
                  className="cursor-pointer"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Ver Detalles
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
            </>
          )}

          <DropdownMenuGroup>
            <DropdownMenuLabel>Moderación</DropdownMenuLabel>

            {user.rol !== "Admin" ? (
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={() => setConfirmAction("promote")}
              >
                <Shield className="w-4 h-4 mr-2" />
                Hacer Administrador
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={() => setConfirmAction("demote")}
              >
                <User className="w-4 h-4 mr-2" />
                Quitar Admin
              </DropdownMenuItem>
            )}

            <DropdownMenuItem
              className={`cursor-pointer ${
                user.estado === "Activo"
                  ? "text-destructive focus:text-destructive focus:bg-destructive/10"
                  : "text-emerald-600 focus:text-emerald-600 focus:bg-emerald-500/10"
              }`}
              onClick={() =>
                setConfirmAction(user.estado === "Activo" ? "ban" : "unban")
              }
            >
              {user.estado === "Activo" ? (
                <>
                  <Ban className="w-4 h-4 mr-2" />
                  Suspender Cuenta
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4 mr-2" />
                  Reactivar Cuenta
                </>
              )}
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
              <AlertDialogCancel disabled={isPending}>
                Cancelar
              </AlertDialogCancel>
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
