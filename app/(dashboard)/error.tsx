"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DashboardError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error("Error en segmento dashboard:", error);
  }, [error]);

  return (
    <div className="flex items-center justify-center min-h-[60vh] px-4">
      <Card className="max-w-lg w-full border-destructive/30 bg-card shadow-sm">
        <CardContent className="p-6 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7 text-destructive" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-foreground">
              No se pudo cargar el módulo
            </h2>
            <p className="text-sm text-muted-foreground">
              Ocurrió un error al consultar los servicios del ecosistema o
              validar la configuración del panel.
            </p>
            {error.digest && (
              <p className="text-xs font-mono text-muted-foreground/80">
                Ref: {error.digest}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Button onClick={() => unstable_retry()}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Reintentar
            </Button>
            <Link
              href="/dashboard"
              className={buttonVariants({ variant: "outline" })}
            >
              Ir al Dashboard
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
