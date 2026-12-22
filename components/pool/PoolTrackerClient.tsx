"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, PlusCircle, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import { useToast } from "@/components/ui/Toast";
import { PoolStatusStepper } from "@/components/pool/PoolStatusStepper";
import { PickupCoordinationCard } from "@/components/pool/PickupCoordinationCard";
import { GroupSplitSummaryCard } from "@/components/pool/GroupSplitSummaryCard";
import { DemoControlsBar } from "@/components/pool/DemoControlsBar";
import type { MenuItem, OrderPoolWithDetails } from "@/types";

export interface PoolTrackerClientProps {
  initialPool: OrderPoolWithDetails;
  menuItems: MenuItem[];
  joinedMode?: string;
  pickupCode?: string;
}

export function PoolTrackerClient({
  initialPool,
  menuItems,
  joinedMode,
  pickupCode,
}: PoolTrackerClientProps) {
  const [pool, setPool] = React.useState<OrderPoolWithDetails>(initialPool);
  const [isPoolExpired, setIsPoolExpired] = React.useState(false);
  const [showWelcomeBanner, setShowWelcomeBanner] = React.useState(
    Boolean(joinedMode)
  );
  const { showToast } = useToast();
  const didMountToastRef = React.useRef(false);

  // Sync expiration state safely on mount without SSR Date.now() calls
  React.useEffect(() => {
    if (pool.status !== "OPEN") {
      const resetTimer = window.setTimeout(() => setIsPoolExpired(false), 0);
      return () => window.clearTimeout(resetTimer);
    }

    const checkTimer = window.setTimeout(() => {
      if (new Date(pool.expiresAt).getTime() <= Date.now()) {
        setIsPoolExpired(true);
      }
    }, 0);
    return () => window.clearTimeout(checkTimer);
  }, [pool.status, pool.expiresAt]);

  // Show celebratory welcome toast once after redirect from checkout
  React.useEffect(() => {
    if (didMountToastRef.current || !joinedMode) return;
    didMountToastRef.current = true;

    const timer = window.setTimeout(() => {
      showToast({
        title:
          joinedMode === "created"
            ? "Group pool started!"
            : "You're in the pool!",
        description: pickupCode
          ? `Your individual pickup code is #${pickupCode}.`
          : `Pickup at ${initialPool.pickupPoint}.`,
        variant: "success",
      });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [joinedMode, pickupCode, initialPool.pickupPoint, showToast]);

  // Poll GET /api/pools/[id] every 5 seconds while pool is not yet DELIVERED
  React.useEffect(() => {
    if (pool.status === "DELIVERED") return;

    const interval = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/pools/${encodeURIComponent(pool.id)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { pool?: OrderPoolWithDetails };
        if (data.pool) {
          setPool(data.pool);
        }
      } catch {
        // Ignore transient network polling errors
      }
    }, 5000);

    return () => window.clearInterval(interval);
  }, [pool.id, pool.status]);

  const { currentOrder, isCurrentUserOrder } = React.useMemo(() => {
    if (pickupCode) {
      const byCode = pool.orders.find(
        (o) => o.pickupCode.toUpperCase() === pickupCode.toUpperCase()
      );
      if (byCode) {
        return { currentOrder: byCode, isCurrentUserOrder: true };
      }
    }

    const vishnuOrder = [...pool.orders]
      .reverse()
      .find((o) => o.userId === "user-vishnu");
    if (vishnuOrder) {
      return { currentOrder: vishnuOrder, isCurrentUserOrder: true };
    }

    const fallbackOrder = pool.orders[0] ?? null;
    return { currentOrder: fallbackOrder, isCurrentUserOrder: false };
  }, [pool.orders, pickupCode]);

  const handleDemoUpdate = React.useCallback(
    (updatedPool: OrderPoolWithDetails, message: string) => {
      setPool(updatedPool);
      showToast({
        title: message,
        variant: updatedPool.status === "DELIVERED" ? "success" : "info",
      });
    },
    [showToast]
  );

  const showClosedBanner = pool.status === "OPEN" && isPoolExpired;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-9">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#EFECE6] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#1F2937] shadow-2xs transition-colors hover:bg-[#FAF9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to CampusBite</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {pool.status === "OPEN" ? (
            <CountdownTimer
              expiresAt={pool.expiresAt}
              onExpire={() => setIsPoolExpired(true)}
            />
          ) : (
            <Badge
              variant={pool.status === "DELIVERED" ? "savings" : "timer"}
              size="md"
            >
              {pool.status.replace("_", " ")}
            </Badge>
          )}
        </div>
      </div>

      {/* Friendly Expired Pool Banner */}
      {showClosedBanner && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-[#FFD6C7] bg-[#FFF0EB] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B35]"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <h2 className="text-sm sm:text-base font-extrabold text-[#1F2937]">
                This pool has closed
              </h2>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                The timer window for {pool.restaurant.name} ended. Start a fresh
                pool at {pool.pickupPoint} in one tap!
              </p>
            </div>
          </div>

          <Link
            href={`/restaurants/${pool.restaurantId}?mode=create`}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#FF6B35] px-5 text-xs sm:text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#E85A27] active:scale-[0.98]"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Start a New Pool</span>
          </Link>
        </div>
      )}

      {/* Welcoming Confirmation Banner */}
      {showWelcomeBanner && !showClosedBanner && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3.5 text-sm text-[#047857] shadow-2xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981]" />
            <p className="font-semibold">
              {joinedMode === "created"
                ? `Your ${pool.restaurant.name} pool is live! Share the invite link so hostel mates split the fee.`
                : `You're in the ${pool.restaurant.name} pool! Your split delivery fee updated automatically.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWelcomeBanner(false)}
            aria-label="Dismiss confirmation banner"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#047857] hover:bg-[#D1FAE5] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Hero Title */}
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B35]">
          Live Pool Tracking
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1F2937] sm:text-3xl">
          {pool.restaurant.name} Group Pool
        </h1>
      </div>

      {/* 5-Stage Progress Tracker */}
      <PoolStatusStepper pool={pool} />

      {/* Main 2-Column Tracking Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <PickupCoordinationCard
            pool={pool}
            currentOrder={currentOrder}
            displayPickupCode={pickupCode}
            isCurrentUserOrder={isCurrentUserOrder}
          />
        </div>

        <div className="lg:col-span-6">
          <GroupSplitSummaryCard
            pool={pool}
            currentOrder={currentOrder}
            isCurrentUserOrder={isCurrentUserOrder}
          />
        </div>
      </div>

      {/* Subtle Demo Mode Controls */}
      <DemoControlsBar
        pool={pool}
        menuItems={menuItems}
        isExpired={isPoolExpired}
        onPoolUpdated={handleDemoUpdate}
      />
    </div>
  );
}
