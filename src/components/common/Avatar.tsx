// src/components/common/Avatar.tsx
import React from "react";
import { cn, getInitials } from "@/lib/utils";

interface AvatarProps {
  name?: string | null;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export function Avatar({ name, src, size = "sm", className }: AvatarProps) {
  const sizeStyles = {
    xs: "w-5 h-5 text-[9px]",
    sm: "w-6 h-6 text-[10px]",
    md: "w-8 h-8 text-xs",
    lg: "w-10 h-10 text-sm",
  };

  if (src) {
    return (
      <img
        src={src}
        alt={name || "User Avatar"}
        className={cn(
          "rounded-full object-cover border border-border shrink-0",
          sizeStyles[size],
          className
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        "rounded-full bg-surface-elevated border border-border text-foreground font-medium flex items-center justify-center shrink-0",
        sizeStyles[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
