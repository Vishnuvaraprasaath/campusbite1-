"use client";

import * as React from "react";
import Link from "next/link";
import {
  Utensils,
  MapPin,
  ChevronDown,
  Sparkles,
  ShoppingBag,
  Check,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useZone } from "@/components/providers/ZoneProvider";
import { useToast } from "@/components/ui/Toast";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export function Navbar() {
  const {
    selectedZone,
    setSelectedZone,
    zones,
    activePoolCount,
    cartItemCount,
  } = useZone();
  const { showToast } = useToast();
  const displayBadgeCount =
    cartItemCount > 0 ? cartItemCount : activePoolCount;
  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);
  const [isCartOpen, setIsCartOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!isDropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDropdownOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#EFECE6] bg-[#FAF9F6]/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav
            aria-label="Primary navigation"
            className="flex flex-wrap items-center justify-between gap-y-2.5 py-3"
          >
            {/* Brand Mark */}
            <Link
              href="/"
              className="order-1 inline-flex items-center gap-2.5 rounded-xl py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40"
            >
              <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF6B35] text-white shadow-[0_4px_12px_rgba(255,107,53,0.28)] transition-transform duration-200 hover:scale-[1.03]">
                <Utensils className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </span>
              <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#1F2937]">
                Campus<span className="text-[#FF6B35]">Bite</span>
              </span>
            </Link>

            {/* Hostel Zone Selector Pill */}
            <div
              ref={dropdownRef}
              className="relative order-3 w-full sm:order-2 sm:w-auto sm:ml-5"
            >
              <button
                type="button"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                aria-expanded={isDropdownOpen}
                aria-haspopup="listbox"
                aria-label="Select hostel delivery zone"
                className={cn(
                  "flex w-full sm:w-auto items-center justify-between sm:justify-start gap-2 rounded-full border bg-white px-3.5 py-2 text-sm font-semibold text-[#1F2937]",
                  "shadow-[0_2px_10px_-2px_rgba(31,41,55,0.05)] transition-all duration-200 ease-out cursor-pointer",
                  "hover:border-[#FF6B35]/45 hover:bg-[#FFFDFB] active:scale-[0.99]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40",
                  isDropdownOpen
                    ? "border-[#FF6B35]/50 ring-2 ring-[#FF6B35]/15"
                    : "border-[#EFECE6]"
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-[#FF6B35]"
                    aria-hidden="true"
                  />
                  <span className="truncate">{selectedZone.name}</span>
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-[#6B7280] transition-transform duration-200",
                    isDropdownOpen && "rotate-180 text-[#FF6B35]"
                  )}
                  aria-hidden="true"
                />
              </button>

              {isDropdownOpen && (
                <div
                  role="listbox"
                  aria-label="Campus hostel zones"
                  className="absolute left-0 top-full z-50 mt-2 w-full sm:w-72 rounded-2xl border border-[#EFECE6] bg-white p-2 shadow-[0_16px_40px_-10px_rgba(31,41,55,0.16)]"
                >
                  <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Select Campus Drop Gate
                  </div>
                  <div className="mt-1 space-y-1">
                    {zones.map((zone) => {
                      const isSelected = zone.id === selectedZone.id;
                      return (
                        <button
                          key={zone.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            if (zone.id !== selectedZone.id) {
                              setSelectedZone(zone);
                              showToast({
                                title: `Zone switched to ${zone.name}`,
                                description: `Drop point: ${zone.deliveryPoint}`,
                                variant: "info",
                              });
                            }
                            setIsDropdownOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-150 cursor-pointer",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40",
                            isSelected
                              ? "bg-[#FFF0EB] text-[#1F2937]"
                              : "hover:bg-[#FAF9F6] text-[#1F2937]"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={cn(
                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                                isSelected
                                  ? "bg-[#FF6B35] text-white"
                                  : "bg-[#F5F2EB] text-[#6B7280]"
                              )}
                            >
                              <MapPin className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">
                                {zone.name}
                              </p>
                              <p className="truncate text-xs text-[#6B7280]">
                                {zone.deliveryPoint}
                              </p>
                            </div>
                          </div>
                          {isSelected && (
                            <Check
                              className="h-4 w-4 shrink-0 text-[#FF6B35]"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right Actions */}
            <div className="order-2 sm:order-3 sm:ml-auto flex items-center gap-2 sm:gap-2.5">
              <Link
                href="/insights"
                aria-label="AI Insights"
                title="AI Insights"
                className={cn(
                  "inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-full border border-[#EFECE6] bg-white px-3 sm:px-3.5 text-xs sm:text-sm font-semibold text-[#1F2937]",
                  "shadow-[0_1px_4px_rgba(31,41,55,0.03)] transition-all duration-200 ease-out active:scale-[0.98]",
                  "hover:border-[#FF6B35]/40 hover:bg-[#FFF0EB]/70 hover:text-[#C84010]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40"
                )}
              >
                <Sparkles
                  className="h-4 w-4 shrink-0 text-[#FF6B35]"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">AI Insights</span>
              </Link>

              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                aria-label={`Active pool cart (${displayBadgeCount} items)`}
                className={cn(
                  "relative inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#EFECE6] bg-white text-[#1F2937]",
                  "shadow-[0_1px_4px_rgba(31,41,55,0.03)] transition-all duration-200 ease-out cursor-pointer active:scale-[0.98]",
                  "hover:border-[#FF6B35]/40 hover:bg-[#FFF0EB]/60",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40"
                )}
              >
                <ShoppingBag className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                {displayBadgeCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FF6B35] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-[#FAF9F6]">
                    {displayBadgeCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                aria-label="Student profile: V"
                title="Vishnu · Student Account"
                className="inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-[#FFD6C7] bg-[#FFF0EB] text-sm font-extrabold text-[#C84010] shadow-xs transition-all duration-200 hover:bg-[#FFE3D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40 cursor-pointer"
              >
                V
              </button>
            </div>
          </nav>
        </div>
      </header>

      <Modal
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        title={cartItemCount > 0 ? "Your Active Plate" : "Zone Pool Status"}
        description={`Zone: ${selectedZone.name} · ${selectedZone.deliveryPoint}`}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-[#EFECE6] bg-[#FAF9F6] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                <span className="text-sm font-bold text-[#1F2937]">
                  {cartItemCount > 0
                    ? `${cartItemCount} ${cartItemCount === 1 ? "dish" : "dishes"} in your current order`
                    : `${activePoolCount} Open ${activePoolCount === 1 ? "Pool" : "Pools"} in ${selectedZone.shortName}`}
                </span>
              </div>
              <Badge variant="savings" size="sm">
                Split &amp; Save
              </Badge>
            </div>
            <p className="mt-2 text-xs sm:text-sm text-[#6B7280] leading-relaxed">
              {cartItemCount > 0
                ? "Review your split delivery fee and proportional group discount directly in the checkout panel."
                : "Join an active group pool from the home feed or start a new window from any campus restaurant menu."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <Link
              href="/insights"
              onClick={() => setIsCartOpen(false)}
              className="inline-flex h-9 items-center justify-center rounded-full border border-[#EFECE6] bg-white px-4 text-xs font-semibold text-[#1F2937] transition-colors hover:bg-[#FAF9F6]"
            >
              AI Insights
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCartOpen(false)}
            >
              Done
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
