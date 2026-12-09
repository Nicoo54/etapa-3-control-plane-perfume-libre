import { obtenerUsuarios } from "@/lib/api/usuarios";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Shield } from "lucide-react";
import Link from "next/link";
import { BuscadorUsuarios } from "@/components/usuarios/BuscadorUsuarios";
import { UsuarioAcciones } from "@/components/usuarios/UsuarioAcciones";
import { buildPageQueryHref } from "@/lib/utils";
import { pageSchema, searchQuerySchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const resolvedParams = await searchParams;
  const query = searchQuerySchema.parse(resolvedParams?.q);
  const currentPage = pageSchema.parse(resolvedParams?.page);
  const ITEMS_PER_PAGE = 8;

  const { usuarios, totalCount, totalPages } = await obtenerUsuarios({
    page: currentPage,
    limit: ITEMS_PER_PAGE,
    q: query,
  });

  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/60 pb-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Gestión de Usuarios
          </h2>
          <p className="text-muted-foreground text-sm mt-0.5">
            Directorio global de identidades y control de acceso.
          </p>
        </div>

        <BuscadorUsuarios />
      </div>

      <div className="border border-border/60 rounded-sm bg-card shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/30">
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Registro</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usuarios.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center h-24 text-muted-foreground"
                >
                  No se encontraron usuarios que coincidan con la búsqueda.
                </TableCell>
              </TableRow>
            ) : (
              usuarios.map((user) => (
                <TableRow
                  key={user.id}
                  className="hover:bg-muted/50 transition-colors"
                >
                  <TableCell>
                    <div className="font-semibold text-foreground">
                      {user.nombre}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {user.email}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={user.rol === "Admin" ? "default" : "secondary"}
                    >
                      {user.rol === "Admin" && (
                        <Shield className="w-3 h-3 mr-1" />
                      )}
                      {user.rol}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {new Date(user.fechaRegistro).toLocaleDateString("es-AR")}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        user.estado === "Activo" ? "outline" : "destructive"
                      }
                      className={
                        user.estado === "Activo"
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          : ""
                      }
                    >
                      {user.estado}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <UsuarioAcciones
                      user={{ id: user.id, rol: user.rol, estado: user.estado }}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-2">
          <p className="text-sm text-muted-foreground">
            Mostrando {usuarios.length > 0 ? offset + 1 : 0} a{" "}
            {Math.min(offset + ITEMS_PER_PAGE, totalCount)} de {totalCount}{" "}
            usuarios
          </p>
          <div className="flex gap-2">
            <Link
              href={buildPageQueryHref({
                q: query,
                page: currentPage - 1,
              })}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className:
                  currentPage <= 1 ? "pointer-events-none opacity-50" : "",
              })}
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Anterior
            </Link>
            <Link
              href={buildPageQueryHref({
                q: query,
                page: currentPage + 1,
              })}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className:
                  currentPage >= totalPages
                    ? "pointer-events-none opacity-50"
                    : "",
              })}
            >
              Siguiente <ChevronRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
