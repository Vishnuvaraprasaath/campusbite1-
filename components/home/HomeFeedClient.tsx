"use client";

import * as React from "react";
import { ChevronDown, Map as MapIcon } from "lucide-react";
import { useZone } from "@/components/providers/ZoneProvider";
import { HeroBanner } from "@/components/home/HeroBanner";
import { CampusGateMap } from "@/components/map/CampusGateMap";
import { ActivePoolsSection } from "@/components/home/ActivePoolsSection";
import { RestaurantDiscovery } from "@/components/home/RestaurantDiscovery";
import { cn } from "@/lib/utils";
import type {
  HostelZone,
  OrderPoolWithDetails,
  RestaurantWithMenu,
} from "@/types";

export interface HomeFeedClientProps {
  initialRestaurants: RestaurantWithMenu[];
  initialPools: OrderPoolWithDetails[];
  initialZoneCode?: HostelZone;
  initialPoolCounts?: Partial<Record<HostelZone, number>>;
}

export function HomeFeedClient({
  initialRestaurants,
  initialPools,
  initialZoneCode = "GATE_A",
  initialPoolCounts,
}: HomeFeedClientProps) {
  const { selectedZone, setActivePoolCount } = useZone();
  const [pools, setPools] = React.useState<OrderPoolWithDetails[]>(initialPools);
  const [poolCountsByGate, setPoolCountsByGate] = React.useState<
    Partial<Record<HostelZone, number>>
  >(initialPoolCounts ?? { [initialZoneCode]: initialPools.length });
  const [isLoadingPools, setIsLoadingPools] = React.useState(false);
  const [isMapOpen, setIsMapOpen] = React.useState(true);
  const loadedZoneRef = React.useRef<HostelZone>(initialZoneCode);
  const restaurantsSectionRef = React.useRef<HTMLElement | null>(null);

  // Sync Navbar active pool count on initial hydration
  React.useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setActivePoolCount(initialPools.length);
    }, 0);
    return () => window.clearTimeout(syncTimer);
  }, [initialPools.length, setActivePoolCount]);

  // Refetch active pools whenever selected campus gate changes
  React.useEffect(() => {
    if (selectedZone.code === loadedZoneRef.current) {
      return;
    }

    const controller = new AbortController();
    const targetZone = selectedZone.code;

    const timer = window.setTimeout(async () => {
      setIsLoadingPools(true);
      try {
        const res = await fetch(
          `/api/pools?zone=${encodeURIComponent(targetZone)}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          throw new Error(`Failed to fetch pools for ${targetZone}`);
        }
        const data = (await res.json()) as { pools: OrderPoolWithDetails[] };
        loadedZoneRef.current = targetZone;
        setPools(data.pools);
        setPoolCountsByGate((prev) => ({
          ...prev,
          [targetZone]: data.pools.length,
        }));
        setActivePoolCount(data.pools.length);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("Failed to switch zone pools:", error);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingPools(false);
        }
      }
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [selectedZone.code, setActivePoolCount]);

  const handleScrollToRestaurants = React.useCallback(() => {
    restaurantsSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, []);

  const handlePoolExpire = React.useCallback(
    (expiredPoolId: string) => {
      setPools((prev) => {
        const next = prev.filter((pool) => pool.id !== expiredPoolId);
        setActivePoolCount(next.length);
        setPoolCountsByGate((counts) => ({
          ...counts,
          [selectedZone.code]: next.length,
        }));
        return next;
      });
    },
    [selectedZone.code, setActivePoolCount]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:space-y-10 sm:px-6 sm:py-10">
      <HeroBanner
        selectedZone={selectedZone}
        pools={pools}
        isLoadingPools={isLoadingPools}
        onExploreClick={handleScrollToRestaurants}
      />

      {/* Interactive Campus Gate Map & Building Matcher */}
      <section aria-labelledby="campus-map-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF6B35]">
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Interactive Campus Map
            </p>
            <h2
              id="campus-map-heading"
              className="mt-0.5 text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl"
            >
              Campus Gates &amp; Building Matcher
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setIsMapOpen((prev) => !prev)}
            aria-expanded={isMapOpen}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EFECE6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F2937] shadow-2xs transition-colors hover:bg-[#FAF9F6] cursor-pointer"
          >
            <span>{isMapOpen ? "Hide Map" : "Show Map & Block Matcher"}</span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 text-[#6B7280] transition-transform duration-200",
                isMapOpen && "rotate-180"
              )}
            />
          </button>
        </div>

        {isMapOpen && <CampusGateMap poolCountsByGate={poolCountsByGate} />}
      </section>

      <ActivePoolsSection
        selectedZone={selectedZone}
        pools={pools}
        isLoading={isLoadingPools}
        onStartPoolClick={handleScrollToRestaurants}
        onPoolExpire={handlePoolExpire}
      />

      <RestaurantDiscovery
        initialRestaurants={initialRestaurants}
        activePools={pools}
        selectedZone={selectedZone}
        sectionRef={restaurantsSectionRef}
      />
    </div>
  );
}
