"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  Copy,
  Map as MapIcon,
  MapPin,
  ReceiptText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { CampusGateMap } from "@/components/map/CampusGateMap";
import { useZone } from "@/components/providers/ZoneProvider";
import { useToast } from "@/components/ui/Toast";
import { formatCurrency } from "@/lib/utils";
import type { OrderPoolWithDetails, PoolOrder, User } from "@/types";

export interface PickupCoordinationCardProps {
  pool: OrderPoolWithDetails;
  currentOrder: (PoolOrder & { user: User }) | null;
  displayPickupCode?: string;
  isCurrentUserOrder: boolean;
}

export function PickupCoordinationCard({
  pool,
  currentOrder,
  displayPickupCode,
  isCurrentUserOrder,
}: PickupCoordinationCardProps) {
  const [copied, setCopied] = React.useState(false);
  const [isMapModalOpen, setIsMapModalOpen] = React.useState(false);
  const { setSelectedZone } = useZone();
  const { showToast } = useToast();

  const handleOpenGateMap = () => {
    setSelectedZone(pool.hostelZone);
    setIsMapModalOpen(true);
  };

  React.useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopyInviteLink = async () => {
    const relativePath = `/restaurants/${pool.restaurantId}?poolId=${pool.id}`;
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${relativePath}`
        : relativePath;

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      showToast({
        title: "Invite link copied!",
        description: "Share it with hostel mates to split delivery.",
        variant: "success",
      });
    } catch {
      // Fallback for restricted clipboard permissions
      try {
        const textarea = document.createElement("textarea");
        textarea.value = fullUrl;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        setCopied(true);
        showToast({
          title: "Invite link copied!",
          description: "Share it with hostel mates to split delivery.",
          variant: "success",
        });
      } catch {
        setCopied(false);
        showToast({
          title: "Could not copy link automatically",
          description: "Please copy the page URL from your browser bar.",
          variant: "error",
        });
      }
    }
  };

  const pickupCodeToShow =
    displayPickupCode ?? currentOrder?.pickupCode ?? "---";

  return (
    <Card padding="lg" className="flex flex-col justify-between gap-5">
      <div className="space-y-4">
        {/* Header + Prominent Pickup Code */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <Badge variant="neutral" size="sm">
              Smart Pickup Coordination
            </Badge>
            <h2 className="text-lg font-extrabold tracking-tight text-[#1F2937] sm:text-xl">
              Pickup in Under 2 Minutes
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-[#6B7280]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F2937]">
                <MapPin className="h-4 w-4 text-[#FF6B35]" aria-hidden="true" />
                {pool.pickupPoint}
              </span>
              <button
                type="button"
                onClick={handleOpenGateMap}
                className="inline-flex items-center gap-1 rounded-full border border-[#EFECE6] bg-[#FAF9F6] px-2.5 py-0.5 text-xs font-semibold text-[#FF6B35] transition-colors hover:bg-[#FFF0EB] cursor-pointer"
              >
                <MapIcon className="h-3 w-3" aria-hidden="true" />
                <span>View Gate Map</span>
              </button>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
                {pool.restaurant.prepTimeMins} min prep · {pool.restaurant.name}
              </span>
            </div>
          </div>

          {/* Individual Pickup Code Badge */}
          <div className="rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] px-5 py-3 text-center shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#047857]">
              {isCurrentUserOrder ? "Your Pickup Code" : "Order Code"}
            </p>
            <p
              aria-label={`Pickup code ${pickupCodeToShow}`}
              className="mt-0.5 text-2xl font-extrabold tracking-[0.18em] text-[#047857]"
            >
              #{pickupCodeToShow}
            </p>
          </div>
        </div>

        {/* Invite Link Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFECE6] bg-[#FAF9F6] px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1F2937]">
              Invite hostel mates to cut the delivery fee further
            </p>
            <p className="truncate text-xs text-[#6B7280]">
              Share this pool link in your campus WhatsApp group
            </p>
          </div>

          <Button
            variant={copied ? "success" : "outline"}
            size="sm"
            leftIcon={
              copied ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )
            }
            onClick={() => void handleCopyInviteLink()}
          >
            {copied ? "Copied!" : "Copy Invite Link"}
          </Button>
        </div>

        {/* Private "Your Items Only" Receipt */}
        {currentOrder ? (
          <div className="space-y-3 rounded-xl border border-[#EFECE6] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE6] pb-2.5">
              <div className="flex items-center gap-2">
                <ReceiptText
                  className="h-4 w-4 text-[#FF6B35]"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-bold text-[#1F2937]">
                  {isCurrentUserOrder
                    ? "Your Items Only"
                    : `${currentOrder.user.name.split(" ")[0]}'s Sample Receipt`}
                </h3>
              </div>
              <Badge variant="savings" size="sm">
                {currentOrder.paymentStatus}
              </Badge>
            </div>

            <ul className="space-y-2">
              {currentOrder.items.map((item, idx) => (
                <li
                  key={`${item.menuItemId}-${idx}`}
                  className="flex items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <span className="text-[#1F2937]">
                    <span className="font-bold text-[#FF6B35]">
                      {item.qty}×
                    </span>{" "}
                    {item.name}
                  </span>
                  <span className="font-semibold text-[#1F2937] tabular-nums">
                    {formatCurrency(item.unitPrice * item.qty)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-1.5 border-t border-[#EFECE6] pt-2.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between text-[#6B7280]">
                <span>Food Subtotal</span>
                <span className="font-semibold text-[#1F2937]">
                  {formatCurrency(currentOrder.foodSubtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#6B7280]">
                <span>Split Delivery Share</span>
                <span className="font-bold text-[#047857]">
                  {formatCurrency(currentOrder.deliveryShare)}
                </span>
              </div>
              {currentOrder.discountShare > 0 && (
                <div className="flex items-center justify-between text-[#047857]">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Proportional Group Discount
                  </span>
                  <span className="font-bold">
                    -{formatCurrency(currentOrder.discountShare)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-[#EFECE6] pt-2 text-sm sm:text-base font-extrabold text-[#1F2937]">
                <span>Total Paid</span>
                <span>{formatCurrency(currentOrder.finalTotal)}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#DFD9CE] bg-[#FAF9F6] p-4 text-center space-y-2">
            <p className="text-sm font-semibold text-[#1F2937]">
              You haven&apos;t added your own items to this pool yet.
            </p>
            {pool.status === "OPEN" && (
              <Link
                href={`/restaurants/${pool.restaurantId}?poolId=${pool.id}`}
                className="inline-flex items-center justify-center rounded-full bg-[#FF6B35] px-4 py-2 text-xs font-bold text-white hover:bg-[#E85A27]"
              >
                Join This Pool Now
              </Link>
            )}
          </div>
        )}
      </div>

      <p className="inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
        <ShieldCheck
          className="h-4 w-4 shrink-0 text-[#10B981]"
          aria-hidden="true"
        />
        <span>
          Bags are sealed &amp; labeled individually with pickup codes — zero
          item mix-ups.
        </span>
      </p>

      <Modal
        isOpen={isMapModalOpen}
        onClose={() => setIsMapModalOpen(false)}
        title={`Pickup Location · ${pool.pickupPoint}`}
        description="Tap your current campus building to see walking directions to this drop gate."
        maxWidthClassName="max-w-4xl"
      >
        <CampusGateMap compact />
      </Modal>
    </Card>
  );
}
