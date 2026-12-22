"use client";

import { Flame, PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ActivePoolCard } from "@/components/home/ActivePoolCard";
import type { HostelZoneInfo, OrderPoolWithDetails } from "@/types";

export interface ActivePoolsSectionProps {
  selectedZone: HostelZoneInfo;
  pools: OrderPoolWithDetails[];
  isLoading: boolean;
  onStartPoolClick: () => void;
  onPoolExpire?: (poolId: string) => void;
}

function PoolCardSkeleton() {
  return (
    <Card padding="md" className="w-[84vw] max-w-[330px] shrink-0 sm:w-[340px] lg:w-auto lg:max-w-none">
      <div className="animate-pulse space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 rounded-xl bg-[#EFECE6]" />
            <div className="space-y-2">
              <div className="h-4 w-28 rounded-full bg-[#EFECE6]" />
              <div className="h-3 w-16 rounded-full bg-[#F3F0E9]" />
            </div>
          </div>
          <div className="h-7 w-16 rounded-full bg-[#FFF0EB]" />
        </div>
        <div className="h-3 w-40 rounded-full bg-[#F3F0E9]" />
        <div className="h-14 w-full rounded-xl bg-[#ECFDF5]/80" />
        <div className="space-y-2">
          <div className="h-3 w-48 rounded-full bg-[#F3F0E9]" />
          <div className="h-2 w-full rounded-full bg-[#EFECE6]" />
        </div>
        <div className="h-10 w-full rounded-full bg-[#EFECE6]" />
      </div>
    </Card>
  );
}

export function ActivePoolsSection({
  selectedZone,
  pools,
  isLoading,
  onStartPoolClick,
  onPoolExpire,
}: ActivePoolsSectionProps) {
  return (
    <section aria-labelledby="active-pools-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF6B35]">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Live Zone Matching
          </p>
          <h2
            id="active-pools-heading"
            className="mt-0.5 text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl"
          >
            Active Pools Near You
          </h2>
        </div>

        <Badge variant={pools.length > 0 ? "open" : "neutral"} size="sm">
          {selectedZone.name} · {pools.length}{" "}
          {pools.length === 1 ? "pool open" : "pools open"}
        </Badge>
      </div>

      {isLoading ? (
        <div className="flex w-full gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:pb-0">
          <PoolCardSkeleton />
          <PoolCardSkeleton />
          <PoolCardSkeleton />
        </div>
      ) : pools.length === 0 ? (
        <Card
          padding="lg"
          className="border-dashed border-[#DFD9CE] bg-white/80 text-center"
        >
          <div className="mx-auto max-w-md space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF0EB] text-[#FF6B35]">
              <PlusCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[#1F2937] sm:text-lg">
              No active pools in {selectedZone.name} right now — be the first to
              start one!
            </h3>
            <p className="text-sm text-[#6B7280] leading-relaxed">
              Pick a campus restaurant below to open a 15-minute group pool at{" "}
              {selectedZone.deliveryPoint} and let hostel mates split the fee
              with you.
            </p>
            <div className="pt-1">
              <Button
                variant="primary"
                size="md"
                onClick={onStartPoolClick}
              >
                Browse Campus Restaurants
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="flex w-full gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:pb-0">
          {pools.map((pool) => (
            <div
              key={pool.id}
              className="w-[84vw] max-w-[330px] shrink-0 snap-start sm:w-[340px] lg:w-auto lg:max-w-none"
            >
              <ActivePoolCard pool={pool} onExpire={onPoolExpire} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
