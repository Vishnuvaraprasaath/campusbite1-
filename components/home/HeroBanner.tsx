"use client";

import * as React from "react";
import { ArrowDown, MapPin, Sparkles, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { calculateSplitDeliveryFee } from "@/lib/pricing";
import { formatCurrency } from "@/lib/utils";
import type { HostelZoneInfo, OrderPoolWithDetails } from "@/types";

export interface HeroBannerProps {
  selectedZone: HostelZoneInfo;
  pools: OrderPoolWithDetails[];
  isLoadingPools: boolean;
  onExploreClick: () => void;
}

export function HeroBanner({
  selectedZone,
  pools,
  isLoadingPools,
  onExploreClick,
}: HeroBannerProps) {
  const maxDeliverySavings = React.useMemo(() => {
    if (pools.length === 0) return 0;
    return Math.max(
      ...pools.map((pool) => {
        const nextSplit = calculateSplitDeliveryFee(
          pool.restaurant.baseDeliveryFee,
          pool.participantCount + 1
        );
        return Math.max(0, pool.restaurant.baseDeliveryFee - nextSplit);
      })
    );
  }, [pools]);

  const fastestPool = pools[0];
  const sampleBaseFee = fastestPool ? fastestPool.restaurant.baseDeliveryFee : 60;
  const sampleJoinCount = fastestPool ? fastestPool.participantCount + 1 : 4;
  const sampleSplitFee = calculateSplitDeliveryFee(
    sampleBaseFee,
    sampleJoinCount
  );

  return (
    <section aria-labelledby="hero-heading">
      <div className="relative overflow-hidden rounded-2xl border border-[#EFECE6] bg-white p-6 shadow-[0_4px_20px_-2px_rgba(31,41,55,0.05)] sm:p-8 lg:p-10">
        {/* Soft warm background accents */}
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#FFF0EB] opacity-85 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-[#ECFDF5] opacity-75 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-4">
            {/* Live status pills */}
            <div className="flex flex-wrap items-center gap-2.5">
              {isLoadingPools ? (
                <Badge variant="neutral" size="md">
                  Checking pools in {selectedZone.shortName}...
                </Badge>
              ) : pools.length > 0 ? (
                <Badge variant="open" size="md">
                  {pools.length} Open {pools.length === 1 ? "Pool" : "Pools"} Right Now
                </Badge>
              ) : (
                <Badge variant="neutral" size="md">
                  0 Open Pools in {selectedZone.shortName}
                </Badge>
              )}

              <Badge
                variant="savings"
                size="md"
                icon={<Wallet className="h-3.5 w-3.5" />}
              >
                {maxDeliverySavings > 0
                  ? `Save up to ${formatCurrency(maxDeliverySavings)} on delivery`
                  : "Split fees up to 75% per order"}
              </Badge>
            </div>

            <div className="space-y-2.5">
              <h1
                id="hero-heading"
                className="text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl lg:text-[42px] lg:leading-[1.14]"
              >
                Hungry in{" "}
                <span className="text-[#FF6B35]">{selectedZone.name}</span>?
              </h1>
              <p className="text-sm leading-relaxed text-[#6B7280] sm:text-base">
                Join an open group order with hostel mates heading to{" "}
                <span className="font-semibold text-[#1F2937]">
                  {selectedZone.deliveryPoint}
                </span>
                —split the delivery fee automatically and unlock bulk restaurant
                discounts together.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                variant="primary"
                size="md"
                rightIcon={<ArrowDown className="h-4 w-4" />}
                onClick={onExploreClick}
              >
                Explore Restaurants
              </Button>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                <Sparkles
                  className="h-3.5 w-3.5 text-[#FF6B35]"
                  aria-hidden="true"
                />
                Instant proportional discount split
              </span>
            </div>
          </div>

          {/* Right Split-Math Preview Card */}
          <Card
            padding="md"
            className="relative w-full shrink-0 bg-[#FAF9F6]/90 lg:w-80"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                <MapPin
                  className="h-3.5 w-3.5 text-[#FF6B35]"
                  aria-hidden="true"
                />
                {selectedZone.shortName} Dropoff
              </span>
              <Badge variant={fastestPool ? "open" : "timer"} size="sm">
                {fastestPool ? "Live Pool" : "Start One"}
              </Badge>
            </div>

            <p className="mt-2 truncate text-sm font-bold text-[#1F2937]">
              {fastestPool
                ? `${fastestPool.restaurant.name} Group`
                : selectedZone.deliveryPoint}
            </p>

            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between text-[#6B7280]">
                <span>Solo delivery fee</span>
                <span className="font-semibold line-through">
                  {formatCurrency(sampleBaseFee)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#1F2937]">
                <span className="inline-flex items-center gap-1.5">
                  <Users
                    className="h-4 w-4 text-[#10B981]"
                    aria-hidden="true"
                  />
                  Split across {sampleJoinCount} mates
                </span>
                <span className="font-extrabold text-[#047857]">
                  {formatCurrency(sampleSplitFee)} each
                </span>
              </div>
            </div>

            <div className="mt-3.5 flex items-center justify-between rounded-xl border border-[#A7F3D0]/70 bg-[#ECFDF5] px-3.5 py-2 text-xs font-semibold text-[#047857]">
              <span>You save on delivery</span>
              <span className="text-sm font-extrabold">
                {formatCurrency(Math.max(0, sampleBaseFee - sampleSplitFee))}
              </span>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
