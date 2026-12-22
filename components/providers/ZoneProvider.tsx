"use client";

import * as React from "react";
import type { HostelZone, HostelZoneInfo, HostelZoneName } from "@/types";

export const HOSTEL_ZONES: HostelZoneInfo[] = [
  {
    id: "gate-a",
    code: "GATE_A",
    name: "Gate A",
    shortName: "Gate A",
    deliveryPoint: "Gate A",
    campusArea: "North-East Entrance · Research Park & Computing",
  },
  {
    id: "gate-b",
    code: "GATE_B",
    name: "Gate B",
    shortName: "Gate B",
    deliveryPoint: "Gate B",
    campusArea: "North-West Entrance · IB Block & Football Ground",
  },
  {
    id: "gate-c",
    code: "GATE_C",
    name: "Gate C",
    shortName: "Gate C",
    deliveryPoint: "Gate C",
    campusArea: "South-West Entrance · Girls Hostel & Cafeteria",
  },
];

const DEFAULT_ZONE = HOSTEL_ZONES[0]; // Gate A
const STORAGE_KEY = "campusbite_selected_zone";

interface ZoneContextValue {
  selectedZone: HostelZoneInfo;
  setSelectedZone: (
    zone: HostelZoneInfo | HostelZone | HostelZoneName
  ) => void;
  zones: HostelZoneInfo[];
  activePoolCount: number;
  setActivePoolCount: React.Dispatch<React.SetStateAction<number>>;
  cartItemCount: number;
  setCartItemCount: React.Dispatch<React.SetStateAction<number>>;
  selectedLandmarkId: string | null;
  setSelectedLandmarkId: React.Dispatch<React.SetStateAction<string | null>>;
}

const ZoneContext = React.createContext<ZoneContextValue | undefined>(undefined);

export function ZoneProvider({ children }: { children: React.ReactNode }) {
  const [selectedZone, setSelectedZoneState] =
    React.useState<HostelZoneInfo>(DEFAULT_ZONE);
  const [activePoolCount, setActivePoolCount] = React.useState<number>(2);
  const [cartItemCount, setCartItemCount] = React.useState<number>(0);
  const [selectedLandmarkId, setSelectedLandmarkId] = React.useState<
    string | null
  >(null);

  React.useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const matched = HOSTEL_ZONES.find(
            (zone) => zone.code === saved || zone.name === saved
          );
          if (matched) {
            setSelectedZoneState(matched);
          } else {
            window.localStorage.setItem(STORAGE_KEY, DEFAULT_ZONE.code);
          }
        }
      } catch {
        // Ignore storage read errors in restricted environments
      }
    }, 0);

    return () => window.clearTimeout(syncTimer);
  }, []);

  const setSelectedZone = React.useCallback(
    (zoneOrKey: HostelZoneInfo | HostelZone | HostelZoneName) => {
      const resolved =
        typeof zoneOrKey === "string"
          ? HOSTEL_ZONES.find(
              (zone) => zone.code === zoneOrKey || zone.name === zoneOrKey
            )
          : zoneOrKey;

      if (!resolved) return;

      setSelectedZoneState(resolved);
      try {
        window.localStorage.setItem(STORAGE_KEY, resolved.code);
      } catch {
        // Ignore storage write errors
      }
    },
    []
  );

  const value = React.useMemo<ZoneContextValue>(
    () => ({
      selectedZone,
      setSelectedZone,
      zones: HOSTEL_ZONES,
      activePoolCount,
      setActivePoolCount,
      cartItemCount,
      setCartItemCount,
      selectedLandmarkId,
      setSelectedLandmarkId,
    }),
    [
      selectedZone,
      setSelectedZone,
      activePoolCount,
      cartItemCount,
      selectedLandmarkId,
    ]
  );

  return <ZoneContext.Provider value={value}>{children}</ZoneContext.Provider>;
}

export function useZone(): ZoneContextValue {
  const context = React.useContext(ZoneContext);
  if (!context) {
    throw new Error("useZone must be used within a ZoneProvider");
  }
  return context;
}
