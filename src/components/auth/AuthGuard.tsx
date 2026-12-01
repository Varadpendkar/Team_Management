// src/components/auth/AuthGuard.tsx
"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isLoading, isInitialized, initAuth, error } = useAuthStore();

  useEffect(() => {
    if (!isInitialized) {
      initAuth();
    }
  }, [isInitialized, initAuth]);

  useEffect(() => {
    if (isInitialized && !isLoading && !user && !error) {
      router.push("/auth");
    }
  }, [isInitialized, isLoading, user, error, router]);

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

  if (!user) {
    return null;
  }

  // User is logged in — grant immediate access
  return <>{children}</>;
}
