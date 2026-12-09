import { PanelShell } from "@/components/layout/PanelShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PanelShell>{children}</PanelShell>;
}
