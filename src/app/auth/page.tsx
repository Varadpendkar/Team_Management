// src/app/auth/page.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage() {
  const router = useRouter();
  const initAuth = useAuthStore((s) => s.initAuth);

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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

  const validateForm = (): boolean => {
    let valid = true;
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setEmailError("Email address is required.");
      valid = false;
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      setEmailError("Please enter a valid email address.");
      valid = false;
    } else {
      setEmailError(null);
    }

    if (!password) {
      setPasswordError("Password is required.");
      valid = false;
    } else if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      valid = false;
    } else {
      setPasswordError(null);
    }

    return valid;
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!validateForm()) return;

    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;

        // Verify invite / active membership via server-side check
        const res = await fetch("/api/auth/verify-invite", { method: "POST" });
        const data = await res.json();

        if (!res.ok || !data.allowed) {
          router.push("/auth/no-invite");
          return;
        }

        await initAuth();
        router.push("/dashboard");
      } else {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;

        setSuccessMsg("Check your email to confirm your account before signing in.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (newMode: "signin" | "signup") => {
    setMode(newMode);
    setErrorMsg(null);
    setSuccessMsg(null);
    setEmailError(null);
    setPasswordError(null);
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
          Team productivity, Kanban pipeline &amp; knowledge base
        </p>
      </div>

      {/* Main Auth Card */}
      <div className="w-full max-w-sm bg-surface border border-border rounded-lg p-6 sm:p-8 shadow-xl">
        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-surface-subtle border border-border rounded-md mb-6">
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className={`py-1.5 text-xs font-medium rounded transition-colors ${
              mode === "signin"
                ? "bg-surface-elevated text-foreground border border-border"
                : "text-muted-foreground hover:text-foreground border border-transparent"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode("signup")}
            className={`py-1.5 text-xs font-medium rounded transition-colors ${
              mode === "signup"
                ? "bg-surface-elevated text-foreground border border-border"
                : "text-muted-foreground hover:text-foreground border border-transparent"
            }`}
          >
            Sign Up
          </button>
        </div>

        <h1 className="text-base font-semibold text-foreground mb-1 text-center">
          {mode === "signin" ? "Sign in to BrandPulse" : "Create your account"}
        </h1>
        <p className="text-xs text-muted-foreground mb-5 text-center">
          {mode === "signin"
            ? "Access your invited team workspace."
            : "Invite-only workspace access via email confirmation."}
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-950/40 border border-red-800/60 rounded text-xs text-red-200 text-left">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 bg-brand-teal-surface border border-brand-teal/40 rounded text-xs text-brand-teal-text text-left">
            {successMsg}
          </div>
        )}

        {/* Email / Password Form */}
        <form onSubmit={handleEmailSubmit} noValidate className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              placeholder="teammate@company.com"
              className="w-full bg-surface-elevated border border-border rounded-md px-3 py-2 text-xs text-foreground focus:outline-none focus:border-brand-teal placeholder:text-muted-foreground/50"
            />
            {emailError && (
              <p className="mt-1 text-[11px] text-red-400">{emailError}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError(null);
                }}
                placeholder="••••••••"
                className="w-full bg-surface-elevated border border-border rounded-md px-3 py-2 pr-9 text-xs text-foreground focus:outline-none focus:border-brand-teal placeholder:text-muted-foreground/50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            {passwordError && (
              <p className="mt-1 text-[11px] text-red-400">{passwordError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center bg-surface-elevated hover:bg-surface-hover border border-border text-sm font-medium py-2.5 px-4 rounded-md transition-colors disabled:opacity-50 cursor-pointer text-foreground"
          >
            {loading
              ? "Processing..."
              : mode === "signin"
              ? "Sign In"
              : "Create Account"}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-surface px-2 text-muted-foreground">or</span>
          </div>
        </div>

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

        <p className="mt-5 text-[11px] text-muted-foreground text-center">
          Invite-only workspace. Ask your admin if you need access.
        </p>
      </div>
    </div>
  );
}
