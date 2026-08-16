import { Loader2 } from "lucide-react";

export default function GlobalLoading() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4 animate-in fade-in duration-500">
      <div className="relative">
        <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse"></div>
        <Loader2 className="w-12 h-12 animate-spin text-primary relative z-10" />
      </div>
      <div className="text-center space-y-1">
        <h3 className="text-lg font-medium text-foreground">
          Cargando datos...
        </h3>
        <p className="text-sm text-muted-foreground">
          Obteniendo información del ecosistema.
        </p>
      </div>
    </div>
  );
}
