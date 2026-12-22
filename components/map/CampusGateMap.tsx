"use client";

import * as React from "react";
import Image from "next/image";
import { Compass, Footprints, MapPin, Navigation, Search, X } from "lucide-react";
import { useZone } from "@/components/providers/ZoneProvider";
import { useToast } from "@/components/ui/Toast";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import {
  CAMPUS_LANDMARKS,
  GATE_PINS,
  type CampusLandmark,
  type LandmarkCategory,
} from "@/lib/campus-map";
import { cn } from "@/lib/utils";
import type { HostelZone } from "@/types";

const CATEGORY_TABS: readonly ("All" | LandmarkCategory)[] = [
  "All",
  "Hostels & Quarters",
  "Academic Blocks",
  "Dining & Sports",
];

const ALL_GATES: readonly HostelZone[] = ["GATE_A", "GATE_B", "GATE_C"];

export interface CampusGateMapProps {
  poolCountsByGate?: Partial<Record<HostelZone, number>>;
  compact?: boolean;
  onGateSelect?: (zone: HostelZone) => void;
}

export function CampusGateMap({
  poolCountsByGate,
  compact = false,
  onGateSelect,
}: CampusGateMapProps) {
  const {
    selectedZone,
    setSelectedZone,
    selectedLandmarkId,
    setSelectedLandmarkId,
  } = useZone();
  const { showToast } = useToast();

  const [category, setCategory] = React.useState<"All" | LandmarkCategory>("All");
  const [searchQuery, setSearchQuery] = React.useState("");

  const activeLandmark = React.useMemo<CampusLandmark | null>(
    () =>
      CAMPUS_LANDMARKS.find((item) => item.id === selectedLandmarkId) ?? null,
    [selectedLandmarkId]
  );

  const filteredLandmarks = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CAMPUS_LANDMARKS.filter((landmark) => {
      if (category !== "All" && landmark.category !== category) {
        return false;
      }
      if (q && !landmark.name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [category, searchQuery]);

  const handleSelectGate = (gateCode: HostelZone) => {
    const pin = GATE_PINS[gateCode];
    if (selectedZone.code !== gateCode) {
      setSelectedZone(gateCode);
      showToast({
        title: `Selected ${pin.label}`,
        description: pin.subtitle,
        variant: "info",
      });
    }
    if (activeLandmark && activeLandmark.recommendedGate !== gateCode) {
      setSelectedLandmarkId(null);
    }
    onGateSelect?.(gateCode);
  };

  const handleSelectLandmark = (landmark: CampusLandmark) => {
    if (selectedLandmarkId === landmark.id) {
      setSelectedLandmarkId(null);
      return;
    }

    const targetPin = GATE_PINS[landmark.recommendedGate];
    setSelectedLandmarkId(landmark.id);
    setSelectedZone(landmark.recommendedGate);
    showToast({
      title: `Nearest gate for ${landmark.name}: ${targetPin.label}`,
      description: `~${landmark.walkMins} min walk · switched drop gate`,
      variant: "success",
    });
    onGateSelect?.(landmark.recommendedGate);
  };

  const activeGatePin = GATE_PINS[selectedZone.code];

  const routePathPoints = activeLandmark
    ? activeLandmark.routePoints.map(([x, y]) => `${x},${y}`).join(" ")
    : "";

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-5 items-start",
        compact ? "lg:grid-cols-12" : "lg:grid-cols-12 lg:gap-6"
      )}
    >
      {/* Left Column: Gate Selector + Building-to-Gate Matcher */}
      <div className={cn("space-y-4", compact ? "lg:col-span-6" : "lg:col-span-7")}>
        {/* 3 Gate Quick Selector Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          {ALL_GATES.map((gateCode) => {
            const pin = GATE_PINS[gateCode];
            const isSelected = selectedZone.code === gateCode;
            const poolCount = poolCountsByGate?.[gateCode];

            return (
              <button
                key={gateCode}
                type="button"
                onClick={() => handleSelectGate(gateCode)}
                className={cn(
                  "flex flex-col items-start justify-between gap-1.5 rounded-2xl border p-3 text-left transition-all duration-200 cursor-pointer active:scale-[0.98]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40",
                  isSelected
                    ? "border-[#FF6B35] bg-[#FFF0EB] shadow-[0_4px_14px_-4px_rgba(255,107,53,0.22)]"
                    : "border-[#EFECE6] bg-white hover:border-[#DFD9CE] hover:bg-[#FAF9F6]"
                )}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold",
                      isSelected
                        ? "bg-[#FF6B35] text-white"
                        : "bg-[#F5F2EB] text-[#1F2937]"
                    )}
                  >
                    {pin.shortTag}
                  </span>
                  {poolCount !== undefined && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold",
                        poolCount > 0
                          ? "bg-[#ECFDF5] text-[#047857]"
                          : "bg-[#F5F2EB] text-[#6B7280]"
                      )}
                    >
                      {poolCount} {poolCount === 1 ? "pool" : "pools"}
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-[#1F2937]">
                    {pin.label}
                  </p>
                  <p className="line-clamp-1 text-[10px] sm:text-[11px] text-[#6B7280]">
                    {pin.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Building / Gate Recommendation Card */}
        {activeLandmark ? (
          <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Navigation
                  className="h-4 w-4 text-[#10B981]"
                  aria-hidden="true"
                />
                <span className="text-sm font-extrabold text-[#1F2937]">
                  {activeLandmark.name} →{" "}
                  <span className="text-[#047857]">
                    {GATE_PINS[activeLandmark.recommendedGate].label}
                  </span>
                </span>
              </div>
              <Badge variant="open" size="sm">
                <Footprints className="h-3 w-3" aria-hidden="true" />
                {activeLandmark.walkMins} min walk
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-[#047857]/90 leading-relaxed">
              {activeLandmark.routeNote}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] p-4 space-y-1">
            <div className="flex items-center gap-2">
              <Compass
                className="h-4 w-4 text-[#FF6B35]"
                aria-hidden="true"
              />
              <span className="text-xs sm:text-sm font-bold text-[#1F2937]">
                Active Gate: {activeGatePin.label} ({activeGatePin.subtitle})
              </span>
            </div>
            <p className="text-xs text-[#6B7280] leading-relaxed">
              Tap your hostel or academic block below to find the closest gate
              and trace the walking route on the map.
            </p>
          </div>
        )}

        {/* Building-to-Gate Matcher Search + Category Pills */}
        <Card padding="md" className="space-y-3.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#1F2937]">
                Find Your Nearest Gate
              </h3>
              <p className="text-xs text-[#6B7280]">
                Pick where you are on campus right now
              </p>
            </div>

            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search block or hostel..."
                aria-label="Search campus building"
                className="h-9 w-full rounded-full border border-[#EFECE6] bg-[#FAF9F6] pl-8 pr-8 text-xs text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#FF6B35]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]/30 [&::-webkit-search-cancel-button]:appearance-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear building search"
                  className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#EFECE6] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div className="flex w-full items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCategory(tab)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                    active
                      ? "border-[#1F2937] bg-[#1F2937] text-white"
                      : "border-[#EFECE6] bg-[#FAF9F6] text-[#6B7280] hover:text-[#1F2937]"
                  )}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {filteredLandmarks.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#6B7280]">
              No matching campus buildings found.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {filteredLandmarks.map((landmark) => {
                const isSelected = activeLandmark?.id === landmark.id;
                const gateShort = GATE_PINS[landmark.recommendedGate].shortTag;
                return (
                  <button
                    key={landmark.id}
                    type="button"
                    onClick={() => handleSelectLandmark(landmark)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-[0.98]",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40",
                      isSelected
                        ? "border-[#10B981] bg-[#ECFDF5] text-[#047857] shadow-2xs"
                        : "border-[#EFECE6] bg-white text-[#1F2937] hover:border-[#FF6B35]/45 hover:bg-[#FFF0EB]/50"
                    )}
                  >
                    <MapPin
                      className={cn(
                        "h-3 w-3 shrink-0",
                        isSelected ? "text-[#10B981]" : "text-[#9CA3AF]"
                      )}
                      aria-hidden="true"
                    />
                    <span>{landmark.name}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-extrabold",
                        isSelected
                          ? "bg-[#10B981] text-white"
                          : "bg-[#F5F2EB] text-[#6B7280]"
                      )}
                    >
                      Gate {gateShort}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Right Column: Interactive Campus Map Image with Gate & Route Overlay */}
      <div className={cn(compact ? "lg:col-span-6" : "lg:col-span-5")}>
        <div className="rounded-2xl border border-[#EFECE6] bg-white p-2.5 shadow-[0_4px_20px_-2px_rgba(31,41,55,0.05)]">
          <div className="relative mx-auto aspect-[724/1024] w-full max-w-[420px] overflow-hidden rounded-xl border border-[#EFECE6] bg-[#FAF9F6]">
            <Image
              src="/images/campus-map.jpg"
              alt="Campus map showing Gate A, Gate B, Gate C and campus buildings"
              fill
              sizes="(max-width: 1024px) 100vw, 420px"
              className="object-contain"
            />

            {/* Orthogonal Walking Route Overlay */}
            {activeLandmark && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <polyline
                  points={routePathPoints}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="2.2 1.6"
                />
              </svg>
            )}

            {/* Selected Building Landmark Marker */}
            {activeLandmark && (
              <div
                style={{
                  left: `${activeLandmark.x}%`,
                  top: `${activeLandmark.y}%`,
                }}
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
              >
                <span className="relative flex h-4 w-4 items-center justify-center">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
                  <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-[#10B981] shadow-md" />
                </span>
                <span
                  className={cn(
                    "absolute top-4 whitespace-nowrap rounded-full bg-[#047857] px-2 py-0.5 text-[10px] font-bold text-white shadow-md",
                    activeLandmark.x > 68
                      ? "right-0"
                      : activeLandmark.x < 30
                        ? "left-0"
                        : "left-1/2 -translate-x-1/2"
                  )}
                >
                  {activeLandmark.name}
                </span>
              </div>
            )}

            {/* Interactive Gate A, Gate B, Gate C Pins */}
            {ALL_GATES.map((gateCode) => {
              const pin = GATE_PINS[gateCode];
              const isSelected = selectedZone.code === gateCode;
              const poolCount = poolCountsByGate?.[gateCode];

              return (
                <button
                  key={gateCode}
                  type="button"
                  onClick={() => handleSelectGate(gateCode)}
                  aria-label={`Select ${pin.label}`}
                  style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                  className={cn(
                    "absolute z-20 -translate-y-1/2 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap shadow-md transition-all duration-200 cursor-pointer",
                    pin.anchor === "left" ? "translate-x-0" : "-translate-x-1/2",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]",
                    isSelected
                      ? "scale-105 border-white bg-[#FF6B35] text-white ring-4 ring-[#FF6B35]/30"
                      : "border-[#EFECE6] bg-white/95 text-[#1F2937] hover:scale-105 hover:border-[#FF6B35]"
                  )}
                >
                  <MapPin
                    className={cn(
                      "h-3 w-3 shrink-0",
                      isSelected ? "text-white" : "text-[#FF6B35]"
                    )}
                    aria-hidden="true"
                  />
                  <span>{pin.label}</span>
                  {poolCount !== undefined && poolCount > 0 && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.2 text-[9px] font-extrabold",
                        isSelected
                          ? "bg-white text-[#FF6B35]"
                          : "bg-[#ECFDF5] text-[#047857]"
                      )}
                    >
                      {poolCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1.5 text-[11px] text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#FF6B35]" />
              Selected Drop Gate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
              Your Building &amp; Walking Route
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
