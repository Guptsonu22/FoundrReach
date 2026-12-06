import React from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  subtitle?: string;
  className?: string;
}

export function BrandLogo({
  size = "md",
  subtitle,
  className,
}: BrandLogoProps) {
  const boxSize =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
      ? "h-10 w-10 rounded-xl"
      : "h-9 w-9 rounded-lg";

  const textSize =
    size === "sm"
      ? "text-base"
      : size === "lg"
      ? "text-xl"
      : "text-base";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-slate-900 text-white shadow-sm",
          boxSize
        )}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={size === "sm" ? "h-4 w-4" : "h-5 w-5"}
        >
          <circle
            cx="12"
            cy="12"
            r="8.5"
            stroke="#60A5FA"
            strokeWidth="1.75"
            strokeOpacity="0.85"
          />
          <path
            d="M8.5 15.5L11.2 11.2L15.5 8.5L12.8 12.8L8.5 15.5Z"
            fill="#FFFFFF"
          />
          <circle cx="16.5" cy="7.5" r="1.75" fill="#2563EB" />
        </svg>
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            "block font-bold tracking-tight text-slate-900 leading-tight",
            textSize
          )}
        >
          FoundrReach
        </span>
        {subtitle && (
          <span className="block truncate text-[11px] font-medium text-slate-500">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
