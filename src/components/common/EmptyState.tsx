// src/components/common/EmptyState.tsx
import React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center bg-surface border border-border rounded-lg",
        compact ? "p-6" : "p-10",
        className
      )}
    >
      <div
        className={cn(
          "rounded-full bg-surface-elevated border border-border flex items-center justify-center text-brand-teal mb-3",
          compact ? "w-9 h-9" : "w-11 h-11"
        )}
      >
        <Icon className={compact ? "w-4 h-4" : "w-5 h-5"} />
      </div>

      <h3 className={cn("font-semibold text-foreground", compact ? "text-xs" : "text-sm")}>
        {title}
      </h3>
      <p className="text-xs text-muted-foreground mt-1 max-w-xs leading-relaxed">
        {description}
      </p>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-1.5 bg-brand-teal hover:bg-brand-teal-muted text-black font-medium text-xs px-3.5 py-2 rounded motion-fast cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
