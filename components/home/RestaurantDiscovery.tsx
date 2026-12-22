"use client";

import * as React from "react";
import { Search, Store, UtensilsCrossed, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RestaurantCard } from "@/components/home/RestaurantCard";
import type { RestaurantSourceFilter } from "@/lib/repository";
import { cn } from "@/lib/utils";
import type {
  HostelZoneInfo,
  OrderPoolWithDetails,
  RestaurantWithMenu,
} from "@/types";

export interface RestaurantDiscoveryProps {
  initialRestaurants: RestaurantWithMenu[];
  activePools: OrderPoolWithDetails[];
  selectedZone: HostelZoneInfo;
  sectionRef?: React.RefObject<HTMLElement | null>;
}

function RestaurantCardSkeleton() {
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="animate-pulse">
        <div className="aspect-[16/10] w-full bg-[#EFECE6]" />
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="h-5 w-36 rounded-full bg-[#EFECE6]" />
            <div className="h-5 w-16 rounded-full bg-[#F3F0E9]" />
          </div>
          <div className="space-y-1.5">
            <div className="h-3.5 w-full rounded-full bg-[#F3F0E9]" />
            <div className="h-3.5 w-3/4 rounded-full bg-[#F3F0E9]" />
          </div>
          <div className="h-8 w-full rounded-xl bg-[#FFF0EB]/70" />
        </div>
      </div>
    </Card>
  );
}

export function RestaurantDiscovery({
  initialRestaurants,
  activePools,
  selectedZone,
  sectionRef,
}: RestaurantDiscoveryProps) {
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [sourceFilter, setSourceFilter] =
    React.useState<RestaurantSourceFilter>("all");
  const [selectedCuisine, setSelectedCuisine] = React.useState<string>("All");
  const [restaurants, setRestaurants] =
    React.useState<RestaurantWithMenu[]>(initialRestaurants);
  const [isFiltering, setIsFiltering] = React.useState(false);

  const sourceCounts = React.useMemo(() => {
    const campus = initialRestaurants.filter((r) => r.isOnCampus).length;
    const outside = initialRestaurants.length - campus;
    return {
      all: initialRestaurants.length,
      campus,
      outside,
    };
  }, [initialRestaurants]);

  const cuisineFilters = React.useMemo(() => {
    const seen = new Set<string>();
    const scoped =
      sourceFilter === "campus"
        ? initialRestaurants.filter((r) => r.isOnCampus)
        : sourceFilter === "outside"
          ? initialRestaurants.filter((r) => !r.isOnCampus)
          : initialRestaurants;
    for (const r of scoped) {
      seen.add(r.cuisine);
    }
    return ["All", ...Array.from(seen)];
  }, [initialRestaurants, sourceFilter]);

  // Debounce search input cleanly
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Fetch matching restaurants via /api/restaurants when filters change
  React.useEffect(() => {
    if (
      sourceFilter === "all" &&
      selectedCuisine === "All" &&
      debouncedSearch === ""
    ) {
      const resetTimer = window.setTimeout(() => {
        setRestaurants(initialRestaurants);
        setIsFiltering(false);
      }, 0);
      return () => window.clearTimeout(resetTimer);
    }

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setIsFiltering(true);
      try {
        const params = new URLSearchParams();
        if (sourceFilter !== "all") {
          params.set("source", sourceFilter);
        }
        if (selectedCuisine !== "All") {
          params.set("cuisine", selectedCuisine);
        }
        if (debouncedSearch) {
          params.set("search", debouncedSearch);
        }
        const res = await fetch(`/api/restaurants?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to filter restaurants");
        const data = (await res.json()) as {
          restaurants: RestaurantWithMenu[];
        };
        setRestaurants(data.restaurants);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("Error filtering restaurants:", error);
      } finally {
        if (!controller.signal.aborted) {
          setIsFiltering(false);
        }
      }
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [sourceFilter, selectedCuisine, debouncedSearch, initialRestaurants]);

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSourceFilter("all");
    setSelectedCuisine("All");
  };

  return (
    <section
      ref={sectionRef}
      id="restaurants-section"
      aria-labelledby="restaurants-heading"
      className="scroll-mt-24 space-y-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B35]">
            On-Campus Canteens &amp; Gate Delivery
          </p>
          <h2
            id="restaurants-heading"
            className="mt-0.5 text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl"
          >
            Food Outlets for {selectedZone.shortName}
          </h2>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search Cafeteria, AS Block, Shivam, Pizza..."
            aria-label="Search campus food outlets and restaurants"
            className={cn(
              "h-11 w-full rounded-full border border-[#EFECE6] bg-white pl-10 pr-10 text-sm text-[#1F2937] placeholder:text-[#9CA3AF]",
              "shadow-[0_2px_10px_-2px_rgba(31,41,55,0.04)] transition-all duration-200",
              "focus:border-[#FF6B35]/50 focus:outline-none focus:ring-2 focus:ring-[#FF6B35]/30",
              "[&::-webkit-search-cancel-button]:appearance-none"
            )}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#F3F0E9] hover:text-[#1F2937] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Source Segmented Filter: All / On-Campus / Outside */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter by outlet location"
          className="inline-flex w-full sm:w-auto items-center rounded-full border border-[#EFECE6] bg-white p-1 shadow-2xs"
        >
          {(
            [
              { key: "all", label: `All (${sourceCounts.all})` },
              { key: "campus", label: `On-Campus (${sourceCounts.campus})` },
              { key: "outside", label: `Outside (${sourceCounts.outside})` },
            ] as const
          ).map((tab) => {
            const active = sourceFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSourceFilter(tab.key);
                  setSelectedCuisine("All");
                }}
                className={cn(
                  "flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-all duration-150 cursor-pointer",
                  active
                    ? "bg-[#1F2937] text-white shadow-xs"
                    : "text-[#6B7280] hover:text-[#1F2937]"
                )}
              >
                {tab.key === "campus" && (
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal Scrollable Cuisine Filter Pills */}
      <div
        role="tablist"
        aria-label="Filter outlets by cuisine"
        className="flex w-full items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cuisineFilters.map((cuisine) => {
          const isSelected = selectedCuisine === cuisine;
          return (
            <button
              key={cuisine}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCuisine(cuisine)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer active:scale-[0.98]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40",
                isSelected
                  ? "border-[#FF6B35] bg-[#FF6B35] text-white shadow-sm"
                  : "border-[#EFECE6] bg-white text-[#6B7280] hover:border-[#DFD9CE] hover:text-[#1F2937]"
              )}
            >
              {cuisine}
            </button>
          );
        })}
      </div>

      {/* Restaurants Grid / Loading Skeletons / Empty State */}
      {isFiltering ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <RestaurantCardSkeleton />
          <RestaurantCardSkeleton />
          <RestaurantCardSkeleton />
        </div>
      ) : restaurants.length === 0 ? (
        <Card
          padding="lg"
          className="border-dashed border-[#DFD9CE] bg-white/80 text-center"
        >
          <div className="mx-auto max-w-md space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF0EB] text-[#FF6B35]">
              <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[#1F2937] sm:text-lg">
              No campus food stores match your search
            </h3>
            <p className="text-sm text-[#6B7280]">
              Try clearing your filter or searching for Cafeteria, Shivam
              Canteen, Kasthuri Bakes, Hema Delights, or Biryani.
            </p>
            <div className="pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
              >
                Reset Filters
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((restaurant) => {
            const matchingPools = activePools.filter(
              (pool) => pool.restaurantId === restaurant.id
            );
            return (
              <RestaurantCard
                key={restaurant.id}
                restaurant={restaurant}
                matchingPools={matchingPools}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
