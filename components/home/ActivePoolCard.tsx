"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, Sparkles, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import { calculateSplitDeliveryFee } from "@/lib/pricing";
import { cn, formatCurrency } from "@/lib/utils";
import type { OrderPoolWithDetails } from "@/types";

export interface ActivePoolCardProps {
  pool: OrderPoolWithDetails;
  onExpire?: (poolId: string) => void;
  className?: string;
}

const AVATAR_TONES = [
  "bg-[#FFF0EB] text-[#C84010]",
  "bg-[#ECFDF5] text-[#047857]",
  "bg-[#FEF3C7] text-[#B45309]",
  "bg-[#EFF6FF] text-[#1D4ED8]",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ActivePoolCard({
  pool,
  onExpire,
  className,
}: ActivePoolCardProps) {
  const isFull = pool.participantCount >= pool.maxParticipants;
  const joinParticipants = isFull
    ? pool.participantCount
    : pool.participantCount + 1;
  const splitFeeIfYouJoin = calculateSplitDeliveryFee(
    pool.restaurant.baseDeliveryFee,
    joinParticipants
  );
  const deliverySavings = Math.max(
    0,
    pool.restaurant.baseDeliveryFee - splitFeeIfYouJoin
  );

  const progressPct = Math.min(
    100,
    Math.round(
      (pool.totalFoodSubtotal /
        Math.max(1, pool.restaurant.minGroupDiscountThreshold)) *
        100
    )
  );

  const visibleOrders = pool.orders.slice(0, 4);
  const participantNames = pool.orders
    .slice(0, 2)
    .map((order) => order.user.name.split(" ")[0])
    .join(", ");

  return (
    <Card
      hoverable
      padding="md"
      className={cn("flex h-full flex-col justify-between gap-4", className)}
    >
      <div className="space-y-3.5">
        {/* Top Row: Restaurant Thumb, Title/Cuisine, Countdown */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-xl border border-[#EFECE6] bg-[#FAF9F6]">
              <Image
                src={pool.restaurant.imageUrl}
                alt={pool.restaurant.name}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-[#1F2937]">
                {pool.restaurant.name}
              </h3>
              <div className="mt-1 flex items-center gap-1.5">
                <Badge variant="neutral" size="sm">
                  {pool.restaurant.cuisine}
                </Badge>
              </div>
            </div>
          </div>

          <CountdownTimer
            expiresAt={pool.expiresAt}
            onExpire={() => onExpire?.(pool.id)}
            className="shrink-0"
          />
        </div>

        {/* Pickup Location */}
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
          <MapPin
            className="h-3.5 w-3.5 shrink-0 text-[#FF6B35]"
            aria-hidden="true"
          />
          <span className="truncate">{pool.pickupPoint}</span>
        </div>

        {/* Participants Stack */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex -space-x-2">
              {visibleOrders.map((order, idx) => (
                <span
                  key={order.id}
                  title={order.user.name}
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ring-2 ring-white",
                    AVATAR_TONES[idx % AVATAR_TONES.length]
                  )}
                >
                  {getInitials(order.user.name)}
                </span>
              ))}
            </div>
            <span className="truncate text-xs text-[#6B7280]">
              {participantNames
                ? `${participantNames}${pool.orders.length > 2 ? ` +${pool.orders.length - 2}` : ""}`
                : "Ready to join"}
            </span>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#1F2937]">
            <Users className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            {pool.participantCount}/{pool.maxParticipants} joined
          </span>
        </div>

        {/* Mint Savings Highlight Box */}
        <div className="rounded-xl border border-[#A7F3D0]/75 bg-[#ECFDF5] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-medium text-[#6B7280] line-through">
                {formatCurrency(pool.restaurant.baseDeliveryFee)}
              </span>
              <span className="text-base font-extrabold text-[#047857]">
                {formatCurrency(splitFeeIfYouJoin)}
              </span>
              <span className="text-xs font-medium text-[#047857]/90">
                delivery if you join
              </span>
            </div>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#047857] shadow-2xs">
              Save {formatCurrency(deliverySavings)} now
            </span>
          </div>
        </div>

        {/* Group Discount Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-1 font-semibold",
                pool.discountUnlocked ? "text-[#047857]" : "text-[#1F2937]"
              )}
            >
              <Sparkles
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  pool.discountUnlocked ? "text-[#10B981]" : "text-[#FF6B35]"
                )}
                aria-hidden="true"
              />
              {pool.discountUnlocked
                ? `${formatCurrency(pool.restaurant.groupDiscountAmount)} Group Discount Unlocked!`
                : `${formatCurrency(pool.amountToDiscountThreshold)} away from ${formatCurrency(pool.restaurant.groupDiscountAmount)} group discount!`}
            </span>
            <span className="shrink-0 font-semibold text-[#6B7280] tabular-nums">
              {progressPct}%
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Group discount progress"
          >
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300 ease-out",
                pool.discountUnlocked ? "bg-[#10B981]" : "bg-[#FF6B35]"
              )}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Primary CTA */}
      <div className="pt-1">
        {isFull ? (
          <span className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#F3F0E9] px-5 text-sm font-semibold text-[#6B7280]">
            Pool Full
          </span>
        ) : (
          <Link
            href={`/restaurants/${pool.restaurantId}?poolId=${pool.id}`}
            className={cn(
              "inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#FF6B35] px-5 text-sm font-semibold text-white shadow-sm",
              "transition-all duration-200 ease-out hover:bg-[#E85A27] hover:shadow-md active:scale-[0.98]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            )}
          >
            <span>Join Pool</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </Card>
  );
}
