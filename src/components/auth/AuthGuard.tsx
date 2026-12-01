// src/components/auth/AuthGuard.tsx
"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, currentTeam, membership, isLoading, isInitialized, initAuth, signOut, error } = useAuthStore();

  useEffect(() => {
    if (!isInitialized) {
      initAuth();
    }
  }, [isInitialized, initAuth]);

  useEffect(() => {
    if (isInitialized && !isLoading && !error) {
      if (!user) {
        router.push("/auth");
      } else if (!membership || !currentTeam) {
        signOut().then(() => {
          router.push("/auth/no-invite");
        });
      }
    }
  }, [isInitialized, isLoading, user, membership, currentTeam, error, router, signOut]);

  if (error) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-muted-foreground gap-3">
        <p className="text-sm text-red-400">{error}</p>
        <button
          onClick={() => initAuth()}
          className="text-xs px-3 py-1.5 border border-white/20 rounded hover:bg-surface-elevated transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (isLoading || !isInitialized) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-muted-foreground">
        <div className="w-6 h-6 border-2 border-brand-teal border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs tracking-wider uppercase font-mono">Loading BrandPulse...</p>
      </div>
    );
  }

  if (!user || !membership || !currentTeam) {
    return null;
  }

  return <>{children}</>;
}
