// src/components/common/Logo.tsx
import React, { useId } from "react";

interface LogoProps {
  size?: number;
  className?: string;
}

export function Logo({ size = 32, className }: LogoProps) {
  const rawId = useId();
  const filterId = `bp-glow-${rawId.replace(/:/g, "")}`;

  // Traveling dot coordinates on unrotated ellipse (rx=22, ry=9.5) at angle -0.35 rad
  const dotX = 32 + 22 * Math.cos(-0.35);
  const dotY = 32 + 9.5 * Math.sin(-0.35);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="BrandPulse Logo"
    >
      <defs>
        <filter id={filterId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Rounded square background */}
      <rect width="64" height="64" rx="14" fill="#0C0D0E" />
      <rect
        x="0.75"
        y="0.75"
        width="62.5"
        height="62.5"
        rx="13.25"
        stroke="#23252A"
        strokeWidth="1.5"
      />

      {/* Tilted elliptical orbit ring + traveling dot */}
      <g transform="rotate(-22 32 32)">
        <ellipse
          cx="32"
          cy="32"
          rx="22"
          ry="9.5"
          stroke="#14B8A6"
          strokeWidth="2"
          strokeOpacity="0.9"
        />
        <circle
          cx={dotX}
          cy={dotY}
          r="3.2"
          fill="#14B8A6"
          filter={`url(#${filterId})`}
        />
      </g>

      {/* Central glowing core */}
      <circle
        cx="32"
        cy="32"
        r="7"
        fill="#14B8A6"
        filter={`url(#${filterId})`}
      />
    </svg>
  );
}
