"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, PlusCircle } from "lucide-react";
import { useZone } from "@/components/providers/ZoneProvider";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { RestaurantHeader } from "@/components/restaurant/RestaurantHeader";
import {
  PoolModeBanner,
  type PoolDurationOption,
  type PoolMaxParticipantsOption,
} from "@/components/restaurant/PoolModeBanner";
import { MenuSection } from "@/components/restaurant/MenuSection";
import {
  CheckoutDrawer,
  type CartEntry,
} from "@/components/restaurant/CheckoutDrawer";
import type {
  HostelZone,
  OrderPoolWithDetails,
  PoolOrder,
  PoolOrderItem,
  RestaurantWithMenu,
} from "@/types";

export interface RestaurantPageClientProps {
  restaurant: RestaurantWithMenu;
  initialPools: OrderPoolWithDetails[];
  initialZoneCode: HostelZone;
  initialRequestedPoolId?: string;
  initialRequestedPoolClosed?: boolean;
  initialMode?: "join" | "create";
}

export function RestaurantPageClient({
  restaurant,
  initialPools,
  initialZoneCode,
  initialRequestedPoolId,
  initialRequestedPoolClosed = false,
  initialMode,
}: RestaurantPageClientProps) {
  const router = useRouter();
  const { selectedZone, setSelectedZone, setCartItemCount } = useZone();
  const { showToast } = useToast();

  const [zonePools, setZonePools] =
    React.useState<OrderPoolWithDetails[]>(initialPools);
  const [closedPoolDismissed, setClosedPoolDismissed] = React.useState(false);
  const [hadLivePoolExpire, setHadLivePoolExpire] = React.useState(false);
  const loadedZoneRef = React.useRef<HostelZone>(initialZoneCode);
  const didSyncRequestedZoneRef = React.useRef(false);

  const matchingPools = React.useMemo(
    () =>
      zonePools.filter(
        (pool) =>
          pool.restaurantId === restaurant.id && pool.status === "OPEN"
      ),
    [zonePools, restaurant.id]
  );

  const [selectedPoolId, setSelectedPoolId] = React.useState<string | null>(
    () => {
      if (
        initialRequestedPoolId &&
        initialPools.some(
          (p) =>
            p.id === initialRequestedPoolId && p.restaurantId === restaurant.id
        )
      ) {
        return initialRequestedPoolId;
      }
      return (
        initialPools.find((p) => p.restaurantId === restaurant.id)?.id ?? null
      );
    }
  );

  const [mode, setMode] = React.useState<"join" | "create">(() => {
    if (initialMode) return initialMode;
    return initialPools.some((p) => p.restaurantId === restaurant.id)
      ? "join"
      : "create";
  });

  const [durationMinutes, setDurationMinutes] =
    React.useState<PoolDurationOption>(8);
  const [maxParticipants, setMaxParticipants] =
    React.useState<PoolMaxParticipantsOption>(6);
  const [pickupPoint, setPickupPoint] = React.useState<string>(
    selectedZone.deliveryPoint
  );

  const [cartQuantities, setCartQuantities] = React.useState<
    Record<string, number>
  >({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  // If URL includes ?poolId=..., ensure ZoneProvider aligns with that pool's zone once on mount
  React.useEffect(() => {
    if (didSyncRequestedZoneRef.current || !initialRequestedPoolId) return;
    didSyncRequestedZoneRef.current = true;
    if (selectedZone.code !== initialZoneCode) {
      const timer = window.setTimeout(() => {
        setSelectedZone(initialZoneCode);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [initialRequestedPoolId, initialZoneCode, selectedZone.code, setSelectedZone]);

  // Refetch pools when hostel zone changes
  React.useEffect(() => {
    if (selectedZone.code === loadedZoneRef.current) return;

    const controller = new AbortController();
    const targetZone = selectedZone.code;
    const defaultPoint = selectedZone.deliveryPoint;

    const timer = window.setTimeout(async () => {
      setPickupPoint(defaultPoint);
      try {
        const res = await fetch(
          `/api/pools?zone=${encodeURIComponent(targetZone)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Failed to load pools for zone");
        const data = (await res.json()) as { pools: OrderPoolWithDetails[] };
        loadedZoneRef.current = targetZone;
        setZonePools(data.pools);

        const nextMatches = data.pools.filter(
          (pool) =>
            pool.restaurantId === restaurant.id && pool.status === "OPEN"
        );
        if (nextMatches.length > 0) {
          setSelectedPoolId(nextMatches[0].id);
          setMode("join");
        } else {
          setSelectedPoolId(null);
          setMode("create");
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("Failed to fetch pools on zone change:", error);
      }
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [selectedZone.code, selectedZone.deliveryPoint, restaurant.id]);

  // Keep Navbar bag count synced with restaurant cart
  const totalCartItems = React.useMemo(
    () => Object.values(cartQuantities).reduce((sum, qty) => sum + qty, 0),
    [cartQuantities]
  );

  React.useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setCartItemCount(totalCartItems);
    }, 0);
    return () => window.clearTimeout(syncTimer);
  }, [totalCartItems, setCartItemCount]);

  React.useEffect(() => {
    return () => {
      setCartItemCount(0);
    };
  }, [setCartItemCount]);

  const activePool = React.useMemo(() => {
    if (matchingPools.length === 0) return null;
    return (
      matchingPools.find((pool) => pool.id === selectedPoolId) ??
      matchingPools[0]
    );
  }, [matchingPools, selectedPoolId]);

  const cartEntries = React.useMemo<CartEntry[]>(() => {
    const entries: CartEntry[] = [];
    for (const item of restaurant.menuItems) {
      const qty = cartQuantities[item.id] ?? 0;
      if (qty > 0) {
        entries.push({ menuItem: item, qty });
      }
    }
    return entries;
  }, [restaurant.menuItems, cartQuantities]);

  const handleAddItem = React.useCallback((menuItemId: string) => {
    setSubmitError(null);
    setCartQuantities((prev) => ({
      ...prev,
      [menuItemId]: (prev[menuItemId] ?? 0) + 1,
    }));
  }, []);

  const handleDecrementItem = React.useCallback((menuItemId: string) => {
    setSubmitError(null);
    setCartQuantities((prev) => {
      const nextQty = (prev[menuItemId] ?? 0) - 1;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[menuItemId];
        return copy;
      }
      return { ...prev, [menuItemId]: nextQty };
    });
  }, []);

  const handleRemoveItem = React.useCallback((menuItemId: string) => {
    setSubmitError(null);
    setCartQuantities((prev) => {
      const copy = { ...prev };
      delete copy[menuItemId];
      return copy;
    });
  }, []);

  const handlePoolExpire = React.useCallback(
    (expiredId: string) => {
      setHadLivePoolExpire(true);
      setClosedPoolDismissed(false);
      setZonePools((prev) => {
        const remaining = prev.filter((p) => p.id !== expiredId);
        const remainingForRest = remaining.filter(
          (p) => p.restaurantId === restaurant.id && p.status === "OPEN"
        );
        if (remainingForRest.length === 0) {
          setSelectedPoolId(null);
          setMode("create");
        } else if (selectedPoolId === expiredId) {
          setSelectedPoolId(remainingForRest[0].id);
        }
        return remaining;
      });
      showToast({
        title: "Pool window closed",
        description: "You can start a fresh pool below in one tap.",
        variant: "info",
      });
    },
    [restaurant.id, selectedPoolId, showToast]
  );

  const handleSubmitOrder = async () => {
    if (cartEntries.length === 0 || isSubmitting) return;

    setSubmitError(null);
    setIsSubmitting(true);

    const items: PoolOrderItem[] = cartEntries.map(({ menuItem, qty }) => ({
      menuItemId: menuItem.id,
      name: menuItem.name,
      qty,
      unitPrice: menuItem.price,
    }));

    const isJoining = mode === "join" && activePool !== null;

    try {
      const endpoint = isJoining
        ? `/api/pools/${encodeURIComponent(activePool.id)}/join`
        : "/api/pools/create";

      const payload = isJoining
        ? { userId: "user-vishnu", items }
        : {
            restaurantId: restaurant.id,
            hostelZone: selectedZone.code,
            pickupPoint: pickupPoint.trim() || selectedZone.deliveryPoint,
            maxParticipants,
            durationMinutes,
            userId: "user-vishnu",
            items,
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        pool?: OrderPoolWithDetails;
        poolOrder?: PoolOrder;
        error?: string;
      };

      if (!res.ok || !data.pool || !data.poolOrder) {
        if (res.status === 409 && activePool) {
          handlePoolExpire(activePool.id);
        }
        throw new Error(data.error ?? "Unable to complete your group order");
      }

      setCartQuantities({});
      setCartItemCount(0);

      const joinedFlag = isJoining ? "true" : "created";
      router.push(
        `/pools/${encodeURIComponent(data.pool.id)}?joined=${joinedFlag}&code=${encodeURIComponent(data.poolOrder.pickupCode)}`
      );
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
      setIsSubmitting(false);
    }
  };

  const showClosedPoolAlert =
    !closedPoolDismissed && (initialRequestedPoolClosed || hadLivePoolExpire);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:pb-12">
      <RestaurantHeader restaurant={restaurant} />

      {showClosedPoolAlert && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-[#FFD6C7] bg-[#FFF0EB] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B35]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-extrabold text-[#1F2937]">
                This pool has closed
              </p>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                The invite link you opened is no longer accepting orders. Launch
                a fresh {selectedZone.shortName} pool for {restaurant.name}!
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            leftIcon={<PlusCircle className="h-4 w-4" />}
            onClick={() => {
              setMode("create");
              setClosedPoolDismissed(true);
              document
                .getElementById("pool-pickup-point")
                ?.focus({ preventScroll: false });
            }}
          >
            Start a New Pool
          </Button>
        </div>
      )}

      <PoolModeBanner
        selectedZone={selectedZone}
        restaurant={restaurant}
        matchingPools={matchingPools}
        activePool={activePool}
        mode={mode}
        onModeChange={(nextMode) => {
          setSubmitError(null);
          setMode(nextMode);
        }}
        onSelectPool={(pool) => {
          setSubmitError(null);
          setSelectedPoolId(pool.id);
          setMode("join");
        }}
        durationMinutes={durationMinutes}
        onDurationChange={setDurationMinutes}
        maxParticipants={maxParticipants}
        onMaxParticipantsChange={setMaxParticipants}
        pickupPoint={pickupPoint}
        onPickupPointChange={setPickupPoint}
        onPoolExpire={handlePoolExpire}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <MenuSection
            menuItems={restaurant.menuItems}
            cartQuantities={cartQuantities}
            onAddItem={(item) => handleAddItem(item.id)}
            onIncrementItem={handleAddItem}
            onDecrementItem={handleDecrementItem}
          />
        </div>

        <div className="lg:col-span-5">
          <CheckoutDrawer
            restaurant={restaurant}
            selectedZone={selectedZone}
            mode={mode}
            activePool={activePool}
            cartEntries={cartEntries}
            onIncrementItem={handleAddItem}
            onDecrementItem={handleDecrementItem}
            onRemoveItem={handleRemoveItem}
            onSubmitOrder={handleSubmitOrder}
            isSubmitting={isSubmitting}
            submitError={submitError}
          />
        </div>
      </div>
    </div>
  );
}
