// src/components/common/Badge.tsx
import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "teal" | "amber" | "violet" | "outline" | "danger";
  size?: "sm" | "md";
  className?: string;
}

export function Badge({ children, variant = "default", size = "sm", className }: BadgeProps) {
  const variantStyles = {
    default: "bg-surface-elevated text-muted-foreground border-border",
    teal: "bg-brand-teal-surface text-brand-teal-text border-brand-teal/30",
    amber: "bg-brand-amber-surface text-brand-amber-text border-brand-amber/30",
    violet: "bg-brand-violet-surface text-brand-violet-text border-brand-violet/30",
    outline: "bg-transparent text-muted-foreground border-border",
    danger: "bg-red-950/40 text-red-300 border-red-800/40",
  };

  const sizeStyles = {
    sm: "text-[10px] px-1.5 py-0.5",
    md: "text-xs px-2 py-0.5",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded border",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {children}
    </span>
  );
}
