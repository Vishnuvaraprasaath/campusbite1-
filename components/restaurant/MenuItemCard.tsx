"use client";

import { Minus, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn, formatCurrency } from "@/lib/utils";
import type { MenuItem } from "@/types";

export interface MenuItemCardProps {
  item: MenuItem;
  quantity: number;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
}

export function MenuItemCard({
  item,
  quantity,
  onAdd,
  onIncrement,
  onDecrement,
}: MenuItemCardProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-2xl border bg-white p-4 transition-all duration-200",
        quantity > 0
          ? "border-[#FF6B35]/45 shadow-[0_6px_20px_-4px_rgba(255,107,53,0.12)]"
          : "border-[#EFECE6] shadow-[0_2px_12px_-2px_rgba(31,41,55,0.04)] hover:border-[#DFD9CE]"
      )}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Classic Veg / Non-Veg Square Indicator */}
          <span
            aria-label={item.isVeg ? "Vegetarian" : "Non-vegetarian"}
            title={item.isVeg ? "Veg" : "Non-Veg"}
            className={cn(
              "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px]",
              item.isVeg ? "border-[#10B981]" : "border-[#EF4444]"
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                item.isVeg ? "bg-[#10B981]" : "bg-[#EF4444]"
              )}
            />
          </span>

          <Badge variant="neutral" size="sm">
            {item.category}
          </Badge>

          {!item.isAvailable && (
            <Badge variant="timer" size="sm">
              Sold Out
            </Badge>
          )}
        </div>

        <h3 className="text-sm font-bold text-[#1F2937] sm:text-base">
          {item.name}
        </h3>

        <p className="line-clamp-2 text-xs leading-relaxed text-[#6B7280] sm:text-sm">
          {item.description}
        </p>

        <p className="pt-0.5 text-sm font-extrabold text-[#1F2937] sm:text-base">
          {formatCurrency(item.price)}
        </p>
      </div>

      {/* Add / Stepper Pill */}
      <div className="shrink-0">
        {!item.isAvailable ? (
          <span className="inline-flex h-9 items-center rounded-full bg-[#F5F2EB] px-4 text-xs font-semibold text-[#9CA3AF]">
            Unavailable
          </span>
        ) : quantity === 0 ? (
          <button
            type="button"
            onClick={onAdd}
            className={cn(
              "inline-flex h-9 min-w-[84px] items-center justify-center gap-1 rounded-full border border-[#FF6B35]/35 bg-[#FFF0EB] px-4 text-xs sm:text-sm font-bold text-[#C84010]",
              "transition-all duration-200 ease-out cursor-pointer active:scale-[0.96]",
              "hover:border-[#FF6B35] hover:bg-[#FF6B35] hover:text-white",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40"
            )}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        ) : (
          <div className="inline-flex h-9 items-center rounded-full bg-[#FF6B35] p-1 text-white shadow-sm">
            <button
              type="button"
              onClick={onDecrement}
              aria-label={`Decrease quantity of ${item.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-[#E85A27] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span
              aria-live="polite"
              className="min-w-[26px] text-center text-xs sm:text-sm font-extrabold tabular-nums"
            >
              {quantity}
            </span>
            <button
              type="button"
              onClick={onIncrement}
              aria-label={`Increase quantity of ${item.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-[#E85A27] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
