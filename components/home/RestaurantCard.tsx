"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, Sparkles, Star } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { calculateSplitDeliveryFee } from "@/lib/pricing";
import { formatCurrency } from "@/lib/utils";
import type { OrderPoolWithDetails, RestaurantWithMenu } from "@/types";

export interface RestaurantCardProps {
  restaurant: RestaurantWithMenu;
  matchingPools: OrderPoolWithDetails[];
}

export function RestaurantCard({
  restaurant,
  matchingPools,
}: RestaurantCardProps) {
  const bestSplitFee =
    matchingPools.length > 0
      ? Math.min(
          ...matchingPools.map((pool) =>
            calculateSplitDeliveryFee(
              restaurant.baseDeliveryFee,
              pool.participantCount + 1
            )
          )
        )
      : null;

  return (
    <Link
      href={`/restaurants/${restaurant.id}`}
      className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F6]"
    >
      <Card hoverable padding="none" className="flex h-full flex-col overflow-hidden">
        {/* Image Header */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F5F2EB]">
          <Image
            src={restaurant.imageUrl}
            alt={restaurant.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />

          {/* Subtle gradient scrim for pill contrast */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/15"
            aria-hidden="true"
          />

          {/* Top-left Active Pool Badge */}
          {bestSplitFee !== null && (
            <div className="absolute left-3 top-3 max-w-[calc(100%-5.25rem)]">
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5]/95 px-2.5 py-1 text-xs font-bold text-[#047857] shadow-sm backdrop-blur-xs">
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
                </span>
                <span className="truncate">
                  {matchingPools.length}{" "}
                  {matchingPools.length === 1 ? "Pool" : "Pools"} Open · Split{" "}
                  {formatCurrency(bestSplitFee)}
                </span>
              </span>
            </div>
          )}

          {/* Top-right Rating Pill */}
          <div className="absolute right-3 top-3">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#EFECE6] bg-white/95 px-2.5 py-1 text-xs font-bold text-[#1F2937] shadow-sm backdrop-blur-xs">
              <Star
                className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]"
                aria-hidden="true"
              />
              <span>{restaurant.rating.toFixed(1)}</span>
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-base font-bold tracking-tight text-[#1F2937] transition-colors group-hover:text-[#FF6B35] sm:text-lg">
                {restaurant.name}
              </h3>
              <Badge variant="neutral" size="sm" className="shrink-0">
                {restaurant.cuisine}
              </Badge>
            </div>
            {restaurant.isOnCampus ? (
              <div className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#047857]">
                <span>
                  On-Campus
                  {restaurant.campusLocation
                    ? ` · ${restaurant.campusLocation}`
                    : ""}
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1 rounded-full border border-[#EFECE6] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B7280]">
                <span>Outside Delivery</span>
              </div>
            )}
            <p className="line-clamp-2 text-xs leading-relaxed text-[#6B7280] sm:text-sm">
              {restaurant.description}
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#6B7280]">
              <span className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
                  {restaurant.distanceKm.toFixed(1)} km
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#9CA3AF]" aria-hidden="true" />
                  {restaurant.prepTimeMins} min
                </span>
              </span>
              <span className="font-semibold text-[#1F2937]">
                {formatCurrency(restaurant.baseDeliveryFee)}{" "}
                {restaurant.isOnCampus ? "runner" : "solo"}
              </span>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-[#FFD6C7]/70 bg-[#FFF0EB]/70 px-3 py-2 text-xs font-semibold text-[#C84010]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FF6B35]" aria-hidden="true" />
              <span className="truncate">
                {formatCurrency(restaurant.groupDiscountAmount)} off orders{" "}
                {formatCurrency(restaurant.minGroupDiscountThreshold)}+
              </span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
