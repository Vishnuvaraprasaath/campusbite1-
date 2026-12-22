"use client";

import { Clock, MapPin, PlusCircle, Sparkles, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import { calculateSplitDeliveryFee } from "@/lib/pricing";
import { cn, formatCurrency } from "@/lib/utils";
import type {
  HostelZoneInfo,
  OrderPoolWithDetails,
  Restaurant,
} from "@/types";

export type PoolDurationOption = 5 | 8 | 10;
export type PoolMaxParticipantsOption = 4 | 6 | 8;

const DURATION_OPTIONS: readonly PoolDurationOption[] = [5, 8, 10];
const MAX_PARTICIPANTS_OPTIONS: readonly PoolMaxParticipantsOption[] = [4, 6, 8];

export interface PoolModeBannerProps {
  selectedZone: HostelZoneInfo;
  restaurant: Restaurant;
  matchingPools: OrderPoolWithDetails[];
  activePool: OrderPoolWithDetails | null;
  mode: "join" | "create";
  onModeChange: (mode: "join" | "create") => void;
  onSelectPool: (pool: OrderPoolWithDetails) => void;
  durationMinutes: PoolDurationOption;
  onDurationChange: (minutes: PoolDurationOption) => void;
  maxParticipants: PoolMaxParticipantsOption;
  onMaxParticipantsChange: (count: PoolMaxParticipantsOption) => void;
  pickupPoint: string;
  onPickupPointChange: (value: string) => void;
  onPoolExpire?: (poolId: string) => void;
}

export function PoolModeBanner({
  selectedZone,
  restaurant,
  matchingPools,
  activePool,
  mode,
  onModeChange,
  onSelectPool,
  durationMinutes,
  onDurationChange,
  maxParticipants,
  onMaxParticipantsChange,
  pickupPoint,
  onPickupPointChange,
  onPoolExpire,
}: PoolModeBannerProps) {
  const showJoinBanner = mode === "join" && activePool !== null;

  if (showJoinBanner) {
    const isFull = activePool.participantCount >= activePool.maxParticipants;
    const projectedParticipants = isFull
      ? activePool.participantCount
      : activePool.participantCount + 1;
    const splitIfYouJoin = calculateSplitDeliveryFee(
      restaurant.baseDeliveryFee,
      projectedParticipants
    );

    return (
      <section
        aria-label="Active group pool banner"
        className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 sm:p-5 shadow-[0_4px_16px_-4px_rgba(16,185,129,0.14)]"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="open" size="sm">
                Active Pool · {selectedZone.shortName}
              </Badge>
              <CountdownTimer
                expiresAt={activePool.expiresAt}
                onExpire={() => onPoolExpire?.(activePool.id)}
              />
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-[#047857] border border-[#A7F3D0]/70">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {activePool.participantCount}/{activePool.maxParticipants} joined
              </span>
            </div>

            <p className="text-sm sm:text-base font-bold text-[#1F2937]">
              Active pool at{" "}
              <span className="text-[#047857]">{activePool.pickupPoint}</span>{" "}
              — join now to drop delivery to{" "}
              <span className="text-[#047857]">
                {formatCurrency(splitIfYouJoin)}
              </span>
              !
            </p>

            {matchingPools.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-xs font-semibold text-[#047857]">
                  Switch pool:
                </span>
                {matchingPools.map((pool, index) => {
                  const isCurrent = pool.id === activePool.id;
                  return (
                    <button
                      key={pool.id}
                      type="button"
                      onClick={() => onSelectPool(pool)}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                        isCurrent
                          ? "bg-[#10B981] text-white"
                          : "bg-white text-[#047857] border border-[#A7F3D0] hover:bg-[#D1FAE5]"
                      )}
                    >
                      Pool #{index + 1} ({pool.participantCount}/
                      {pool.maxParticipants})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="shrink-0">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<PlusCircle className="h-4 w-4 text-[#FF6B35]" />}
              onClick={() => onModeChange("create")}
            >
              Start New Pool Instead
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Start new group pool settings"
      className="rounded-2xl border border-[#FFD6C7] bg-[#FFF0EB]/75 p-4 sm:p-5 shadow-[0_4px_16px_-4px_rgba(255,107,53,0.1)]"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="timer"
                size="sm"
                icon={<Sparkles className="h-3 w-3" />}
              >
                New Group Pool · {selectedZone.name}
              </Badge>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[#1F2937]">
              Configure your {selectedZone.shortName} group window — hostel mates
              can join before time runs out
            </h2>
          </div>

          {matchingPools.length > 0 && (
            <Button
              variant="success"
              size="sm"
              onClick={() => onModeChange("join")}
            >
              Join Active Pool ({matchingPools.length})
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Time Window */}
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
              <Clock className="h-3.5 w-3.5 text-[#FF6B35]" aria-hidden="true" />
              Time Window
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DURATION_OPTIONS.map((mins) => {
                const active = durationMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onDurationChange(mins)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all duration-150 cursor-pointer",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40",
                      active
                        ? "border-[#FF6B35] bg-[#FF6B35] text-white shadow-xs"
                        : "border-[#FFD6C7] bg-white text-[#1F2937] hover:border-[#FF6B35]/50"
                    )}
                  >
                    {mins} min
                  </button>
                );
              })}
            </div>
          </div>

          {/* Max Participants */}
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
              <Users className="h-3.5 w-3.5 text-[#FF6B35]" aria-hidden="true" />
              Max Participants
            </span>
            <div className="flex flex-wrap gap-1.5">
              {MAX_PARTICIPANTS_OPTIONS.map((count) => {
                const active = maxParticipants === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => onMaxParticipantsChange(count)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all duration-150 cursor-pointer",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40",
                      active
                        ? "border-[#FF6B35] bg-[#FF6B35] text-white shadow-xs"
                        : "border-[#FFD6C7] bg-white text-[#1F2937] hover:border-[#FF6B35]/50"
                    )}
                  >
                    {count} mates
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pickup Point */}
          <div className="space-y-1.5">
            <label
              htmlFor="pool-pickup-point"
              className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#6B7280]"
            >
              <MapPin className="h-3.5 w-3.5 text-[#FF6B35]" aria-hidden="true" />
              Pickup Point
            </label>
            <input
              id="pool-pickup-point"
              type="text"
              value={pickupPoint}
              onChange={(e) => onPickupPointChange(e.target.value)}
              placeholder={selectedZone.deliveryPoint}
              maxLength={60}
              className="h-9 w-full rounded-xl border border-[#FFD6C7] bg-white px-3 text-xs sm:text-sm font-medium text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#FF6B35] focus:outline-none focus:ring-2 focus:ring-[#FF6B35]/30"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
