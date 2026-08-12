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
import { Shield } from "lucide-react";
import { BuscadorUsuarios } from "@/components/usuarios/BuscadorUsuarios";
import { UsuarioAcciones } from "@/components/usuarios/UsuarioAcciones";

export const dynamic = "force-dynamic";

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const resolvedParams = await searchParams;
  const query = resolvedParams?.q?.toLowerCase() || "";

  let usuarios = await obtenerUsuarios();

  if (query) {
    usuarios = usuarios.filter(
      (user) =>
        user.nombre.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query),
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            Gestión de Usuarios
          </h2>
          <p className="text-muted-foreground">
            Directorio global de identidades y control de acceso.
          </p>
        </div>

        <BuscadorUsuarios />
      </div>

      <div className="border rounded-xl bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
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
    </div>
  );
}
