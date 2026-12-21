"use client";

import { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { PanelHeader } from "@/components/layout/PanelHeader";

export function PanelShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <PanelHeader onToggleMobileMenu={() => setMobileOpen(true)} />

        <main
          id="main-content"
          className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar p-4 sm:p-6 lg:p-8"
        >
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
