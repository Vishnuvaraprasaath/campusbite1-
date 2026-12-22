import * as React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingClasses: Record<NonNullable<CardProps["padding"]>, string> = {
  none: "p-0",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export function Card({
  className,
  hoverable = false,
  padding = "md",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-white border border-[#EFECE6] shadow-[0_4px_20px_-2px_rgba(31,41,55,0.05)]",
        "transition-all duration-200 ease-out",
        hoverable &&
          "hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-4px_rgba(31,41,55,0.09)] hover:border-[#E5DFD3]",
        paddingClasses[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
