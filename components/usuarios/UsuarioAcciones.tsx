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
  Shield,
  Ban,
  Eye,
  UserCheck,
  Loader2,
  User,
} from "lucide-react";
import Link from "next/link";
import { cambiarRolUsuario, toggleEstadoUsuario } from "@/lib/actions/usuarios";

interface UsuarioAccionesProps {
  user: {
    id: string;
    rol: string;
    estado: string;
  };
  showViewDetails?: boolean;
}

export function UsuarioAcciones({
  user,
  showViewDetails = true,
}: UsuarioAccionesProps) {
  const [isPending, startTransition] = useTransition();

  const handleCambiarRol = (nuevoRol: "ADMIN" | "USER") => {
    startTransition(async () => {
      await cambiarRolUsuario(user.id, nuevoRol);
    });
  };

  const handleToggleEstado = () => {
    startTransition(async () => {
      await toggleEstadoUsuario(user.id, user.estado);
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
              onClick={() => handleCambiarRol("ADMIN")}
            >
              <Shield className="w-4 h-4 mr-2" />
              Hacer Administrador
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => handleCambiarRol("USER")}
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
            onClick={handleToggleEstado}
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
  );
}
