// src/components/common/Skeleton.tsx
import React from "react";
import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded bg-surface-elevated border border-border/40",
        className
      )}
      aria-hidden="true"
    />
  );
}
