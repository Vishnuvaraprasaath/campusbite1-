import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "open" | "timer" | "savings" | "neutral";
export type BadgeSize = "sm" | "md";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: React.ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  open: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]/80",
  timer: "bg-[#FFF0EB] text-[#C84010] border-[#FFD6C7]/80",
  savings: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]/80",
  neutral: "bg-[#F5F2EB] text-[#4B5563] border-[#EFECE6]",
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: "px-2.5 py-0.5 text-xs gap-1.5",
  md: "px-3 py-1 text-xs sm:text-sm gap-1.5",
};

export function Badge({
  className,
  variant = "neutral",
  size = "sm",
  icon,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-semibold leading-tight whitespace-nowrap transition-colors duration-200",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {variant === "open" ? (
        <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
        </span>
      ) : icon ? (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </span>
  );
}
