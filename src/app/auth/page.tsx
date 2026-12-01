// src/app/auth/page.tsx
"use client";

import React, { useState } from "react";
import { supabase } from "@/lib/supabase/client";

export default function AuthPage() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const origin = window.location.origin;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to initiate Google sign in");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0C0D0E] text-[#F4F4F5] flex flex-col justify-center items-center px-4">
      {/* Brand Header */}
      <div className="w-full max-w-sm mb-8 text-center">
        <div className="inline-flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded bg-brand-teal flex items-center justify-center font-bold text-black text-sm">
            BP
          </div>
          <span className="text-xl font-semibold tracking-tight">BrandPulse Tracker</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Team productivity, Kanban pipeline & knowledge base
        </p>
      </div>

      {/* Main Auth Card */}
      <div className="w-full max-w-sm bg-surface border border-border rounded-lg p-6 sm:p-8 text-center shadow-xl">
        <h1 className="text-base font-semibold text-foreground mb-1.5">
          Welcome to BrandPulse
        </h1>
        <p className="text-xs text-muted-foreground mb-6">
          Sign in or create your account instantly with your Google account.
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-950/40 border border-red-800/60 rounded text-xs text-red-200 text-left">
            {errorMsg}
          </div>
        )}

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-surface-elevated hover:bg-surface-hover border border-border text-sm font-medium py-3 px-4 rounded-md transition-colors disabled:opacity-50 cursor-pointer text-foreground"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#EA4335"
              d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"
            />
            <path
              fill="#4285F4"
              d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
            />
            <path
              fill="#FBBC05"
              d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15.2c0 2.8.7 5.5 1.9 7.8l3.7-2.9z"
            />
            <path
              fill="#34A853"
              d="M12 23.5c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16.5C3.7 20.2 7.5 23.5 12 23.5z"
            />
          </svg>
          {loading ? "Connecting..." : "Continue with Google"}
        </button>

        <p className="mt-6 text-[11px] text-muted-foreground">
          Single sign-on via Google OAuth. Instant workspace access.
        </p>
      </div>
    </div>
  );
}
