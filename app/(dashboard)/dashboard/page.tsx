import { SystemStatusWidget } from "@/components/SystemStatusWidget";

export default function GeneralPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground mb-1">
          Centro de Comando
        </h1>
        <p className="text-muted-foreground text-sm">
          Visión global del estado operativo del ecosistema Perfume Libre.
        </p>
      </div>

      <SystemStatusWidget />
    </div>
  );
}
