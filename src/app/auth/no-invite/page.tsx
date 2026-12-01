// src/app/auth/no-invite/page.tsx
"use client";

import React from "react";
import Link from "next/link";
import { Lock, ArrowLeft } from "lucide-react";

export default function NoInvitePage() {
  return (
    <div className="min-h-screen bg-[#0C0D0E] text-[#F4F4F5] flex flex-col justify-center items-center px-4">
      <div className="w-full max-w-md mb-8 text-center">
        <div className="inline-flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded bg-brand-teal flex items-center justify-center font-bold text-black text-sm">
            BP
          </div>
          <span className="text-xl font-semibold tracking-tight">BrandPulse Tracker</span>
        </div>
      </div>

      <div className="w-full max-w-md bg-surface border border-border rounded-lg p-6 sm:p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-surface-elevated border border-border flex items-center justify-center mx-auto mb-4 text-brand-amber">
          <Lock className="w-6 h-6" />
        </div>

        <h1 className="text-base font-semibold text-foreground mb-2">
          Invitation Required
        </h1>

        <p className="text-xs text-muted-foreground leading-relaxed mb-6">
          This email hasn&apos;t been invited to a BrandPulse workspace. Ask your admin for an invite, or contact the team.
        </p>

        <Link
          href="/auth"
          className="inline-flex items-center justify-center gap-2 w-full bg-surface-elevated hover:bg-surface-hover border border-border text-sm font-medium py-2.5 px-4 rounded-md transition-colors text-foreground"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
