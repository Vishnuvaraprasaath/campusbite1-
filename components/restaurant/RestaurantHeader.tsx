import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Clock, MapPin, Sparkles, Star } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { Restaurant } from "@/types";

export interface RestaurantHeaderProps {
  restaurant: Restaurant;
}

export function RestaurantHeader({ restaurant }: RestaurantHeaderProps) {
  return (
    <section aria-labelledby="restaurant-title" className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-[#EFECE6] bg-white shadow-[0_4px_20px_-2px_rgba(31,41,55,0.05)]">
        {/* Cover Image Banner */}
        <div className="relative h-52 w-full sm:h-64">
          <Image
            src={restaurant.imageUrl}
            alt={restaurant.name}
            fill
            priority
            sizes="(max-width: 1200px) 100vw, 1152px"
            className="object-cover"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1F2937]/90 via-[#1F2937]/45 to-black/25"
            aria-hidden="true"
          />

          {/* Top Bar */}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-4 sm:p-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/90 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[#1F2937] shadow-sm backdrop-blur-xs transition-all duration-200 hover:bg-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to CampusBite</span>
            </Link>

            <span className="inline-flex items-center gap-1 rounded-full border border-[#EFECE6] bg-white/95 px-3 py-1.5 text-xs sm:text-sm font-bold text-[#1F2937] shadow-sm backdrop-blur-xs">
              <Star
                className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]"
                aria-hidden="true"
              />
              <span>{restaurant.rating.toFixed(1)}</span>
            </span>
          </div>

          {/* Bottom Title Content */}
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-[#1F2937] backdrop-blur-xs">
              {restaurant.cuisine}
            </span>
            {restaurant.isOnCampus && (
              <span className="inline-flex items-center rounded-full bg-[#FFF0EB]/95 px-2.5 py-0.5 text-xs font-bold text-[#C84010] backdrop-blur-xs">
                On-Campus{restaurant.campusLocation ? ` · ${restaurant.campusLocation}` : ""}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/90 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-xs">
              {restaurant.isOpen ? "Open Now" : "Closed"}
            </span>
          </div>

            <h1
              id="restaurant-title"
              className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
            >
              {restaurant.name}
            </h1>
            <p className="mt-1 max-w-2xl line-clamp-2 text-xs leading-relaxed text-white/90 sm:text-sm">
              {restaurant.description}
            </p>
          </div>
        </div>

        {/* Meta Info Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE6] bg-[#FAF9F6]/70 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-semibold text-[#1F2937]">
            <span className="inline-flex items-center gap-1.5 text-[#6B7280]">
              <Clock className="h-4 w-4 text-[#FF6B35]" aria-hidden="true" />
              <span>{restaurant.prepTimeMins} min prep</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#6B7280]">
              <MapPin className="h-4 w-4 text-[#FF6B35]" aria-hidden="true" />
              <span>{restaurant.distanceKm.toFixed(1)} km away</span>
            </span>
            <span className="text-[#1F2937]">
              {formatCurrency(restaurant.baseDeliveryFee)}{" "}
              {restaurant.isOnCampus ? "runner fee" : "solo delivery"}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD6C7] bg-[#FFF0EB] px-3 py-1 text-xs font-bold text-[#C84010]">
            <Sparkles className="h-3.5 w-3.5 text-[#FF6B35]" aria-hidden="true" />
            <span>
              {formatCurrency(restaurant.groupDiscountAmount)} off orders{" "}
              {formatCurrency(restaurant.minGroupDiscountThreshold)}+
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
