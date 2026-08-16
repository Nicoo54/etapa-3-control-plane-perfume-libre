"use client";

import Link from "next/link";
import { FileQuestion, ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function GlobalNotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center animate-in fade-in duration-500">
      <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
        <FileQuestion className="w-10 h-10 text-muted-foreground" />
      </div>

      <h1 className="text-4xl font-bold tracking-tight text-foreground mb-2">
        404 - No Encontrado
      </h1>
      <p className="text-lg text-muted-foreground mb-8 max-w-md">
        El recurso, usuario o página que estás buscando no existe o fue
        eliminado del ecosistema.
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <Link href="/" className={buttonVariants({ variant: "default" })}>
          Volver al Dashboard
        </Link>
        <button
          onClick={() => window.history.back()}
          className={buttonVariants({ variant: "outline" })}
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Volver atrás
        </button>
      </div>
    </div>
  );
}
