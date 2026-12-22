"use client";

import * as React from "react";
import { MenuItemCard } from "@/components/restaurant/MenuItemCard";
import { cn } from "@/lib/utils";
import type { MenuItem } from "@/types";

export interface MenuSectionProps {
  menuItems: MenuItem[];
  cartQuantities: Record<string, number>;
  onAddItem: (item: MenuItem) => void;
  onIncrementItem: (menuItemId: string) => void;
  onDecrementItem: (menuItemId: string) => void;
}

export function MenuSection({
  menuItems,
  cartQuantities,
  onAddItem,
  onIncrementItem,
  onDecrementItem,
}: MenuSectionProps) {
  const categories = React.useMemo(() => {
    const seen = new Set<string>();
    for (const item of menuItems) {
      seen.add(item.category);
    }
    return ["All", ...Array.from(seen)];
  }, [menuItems]);

  const [selectedCategory, setSelectedCategory] = React.useState<string>("All");

  const groupedItems = React.useMemo(() => {
    const filtered =
      selectedCategory === "All"
        ? menuItems
        : menuItems.filter((item) => item.category === selectedCategory);

    const groups = new Map<string, MenuItem[]>();
    for (const item of filtered) {
      const existing = groups.get(item.category) ?? [];
      existing.push(item);
      groups.set(item.category, existing);
    }
    return Array.from(groups.entries());
  }, [menuItems, selectedCategory]);

  return (
    <section aria-labelledby="menu-heading" className="space-y-5">
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="menu-heading"
            className="text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl"
          >
            Menu
          </h2>
          <span className="text-xs font-semibold text-[#6B7280]">
            {menuItems.length} dishes
          </span>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter menu by category"
          className="flex w-full items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer active:scale-[0.98]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40",
                  active
                    ? "border-[#FF6B35] bg-[#FF6B35] text-white shadow-xs"
                    : "border-[#EFECE6] bg-white text-[#6B7280] hover:border-[#DFD9CE] hover:text-[#1F2937]"
                )}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Dish Lists */}
      <div className="space-y-6">
        {groupedItems.map(([categoryName, items]) => (
          <div key={categoryName} className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-2">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#6B7280]">
                {categoryName}
              </h3>
              <span className="text-xs font-semibold text-[#9CA3AF]">
                {items.length}
              </span>
            </div>

            <div className="space-y-3">
              {items.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  quantity={cartQuantities[item.id] ?? 0}
                  onAdd={() => onAddItem(item)}
                  onIncrement={() => onIncrementItem(item.id)}
                  onDecrement={() => onDecrementItem(item.id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
