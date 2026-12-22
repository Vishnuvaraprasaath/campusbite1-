"use client";

import { Lock, Sparkles, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn, formatCurrency } from "@/lib/utils";
import type { OrderPoolWithDetails, PoolOrder, User } from "@/types";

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

export interface GroupSplitSummaryCardProps {
  pool: OrderPoolWithDetails;
  currentOrder: (PoolOrder & { user: User }) | null;
  isCurrentUserOrder: boolean;
}

export function GroupSplitSummaryCard({
  pool,
  currentOrder,
  isCurrentUserOrder,
}: GroupSplitSummaryCardProps) {
  const soloFee = pool.restaurant.baseDeliveryFee;
  const splitFee = pool.currentDeliveryShare;
  const deliverySavedForYou = Math.max(0, soloFee - splitFee);
  const yourTotalSavings =
    deliverySavedForYou + (currentOrder?.discountShare ?? 0);

  const totalSquadSavings =
    Math.max(0, soloFee * Math.max(1, pool.participantCount) - soloFee) +
    pool.totalDiscountApplied;

  const progressPct = Math.min(
    100,
    Math.round(
      (pool.totalFoodSubtotal /
        Math.max(1, pool.restaurant.minGroupDiscountThreshold)) *
        100
    )
  );

  return (
    <Card padding="lg" className="space-y-5">
      {/* Header + Savings Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
            Real-Time Split Math
          </p>
          <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-[#1F2937] sm:text-xl">
            Group Split Summary
          </h2>
        </div>

        <Badge variant="savings" size="md">
          {yourTotalSavings > 0
            ? `You saved ${formatCurrency(yourTotalSavings)} ${currentOrder?.discountShare ? "total" : "on delivery"}`
            : `Split ${pool.participantCount} ways`}
        </Badge>
      </div>

      {/* Key Numbers Row */}
      <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-[#EFECE6] bg-[#FAF9F6] p-3.5">
        <div>
          <p className="text-[11px] font-medium text-[#6B7280]">Solo Fee</p>
          <p className="mt-0.5 text-sm sm:text-base font-bold text-[#9CA3AF] line-through">
            {formatCurrency(soloFee)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#6B7280]">Split Fee</p>
          <p className="mt-0.5 text-sm sm:text-base font-extrabold text-[#047857]">
            {formatCurrency(splitFee)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#6B7280]">
            Squad Saved
          </p>
          <p className="mt-0.5 text-sm sm:text-base font-extrabold text-[#FF6B35]">
            {formatCurrency(totalSquadSavings)}
          </p>
        </div>
      </div>

      {/* Group Discount Progress Bar */}
      <div className="space-y-1.5 rounded-xl border border-[#EFECE6] bg-white p-3.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 font-bold",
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
              : `${formatCurrency(pool.amountToDiscountThreshold)} away from ${formatCurrency(pool.restaurant.groupDiscountAmount)} group discount`}
          </span>
          <span className="font-bold text-[#6B7280] tabular-nums">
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
              "h-full rounded-full transition-all duration-300",
              pool.discountUnlocked ? "bg-[#10B981]" : "bg-[#FF6B35]"
            )}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Participants List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
            <Users className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            Participants ({pool.participantCount}/{pool.maxParticipants})
          </h3>
          <span className="text-[11px] font-medium text-[#6B7280]">
            Paid independently
          </span>
        </div>

        <ul className="space-y-2">
          {pool.orders.map((order, idx) => {
            const firstName = order.user.name.split(" ")[0];
            const isSelf =
              isCurrentUserOrder && currentOrder?.id === order.id;
            const totalItemCount = order.items.reduce(
              (sum, item) => sum + item.qty,
              0
            );

            return (
              <li
                key={order.id}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors",
                  isSelf
                    ? "border-[#A7F3D0] bg-[#ECFDF5]/60"
                    : "border-[#EFECE6] bg-[#FAF9F6]/60"
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      AVATAR_TONES[idx % AVATAR_TONES.length]
                    )}
                  >
                    {getInitials(order.user.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-bold text-[#1F2937]">
                      {firstName}
                      {isSelf && (
                        <span className="ml-1.5 text-xs font-semibold text-[#047857]">
                          (You)
                        </span>
                      )}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-[#6B7280]">
                      <Lock className="h-3 w-3 text-[#9CA3AF]" aria-hidden="true" />
                      <span>
                        {totalItemCount}{" "}
                        {totalItemCount === 1 ? "item" : "items"} · Private
                        receipt
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs font-semibold text-[#6B7280]">
                    Fee {formatCurrency(order.deliveryShare)}
                  </span>
                  <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#047857]">
                    {order.paymentStatus}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
