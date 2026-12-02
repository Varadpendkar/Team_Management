// src/components/layout/AppShell.tsx
"use client";

import React from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { RealtimeProvider } from "@/components/realtime/RealtimeProvider";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { CommandPalette } from "@/components/layout/CommandPalette";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <RealtimeProvider>
        <div className="flex h-screen bg-background overflow-hidden">
          <Sidebar />
          <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
            <Header />
            <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-background">
              {children}
            </main>
          </div>
        </div>
        <CommandPalette />
      </RealtimeProvider>
    </AuthGuard>
  );
}
