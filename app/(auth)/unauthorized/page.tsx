import { ShieldAlert } from "lucide-react";
import { UserButton } from "@clerk/nextjs";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-4">
      <div className="absolute top-4 right-8">
        <UserButton />
      </div>

      <div className="max-w-md w-full text-center space-y-6 rounded-sm border border-border/60 bg-card p-8 shadow-xs">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-destructive/10 rounded-sm border border-destructive/20 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8 text-destructive" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            Acceso Restringido
          </h1>
          <p className="text-sm text-muted-foreground">
            No tienes los permisos necesarios para acceder al Panel de Control.
            Esta área está restringida exclusivamente para administradores.
          </p>
        </div>
      </div>
    </div>
  );
}
