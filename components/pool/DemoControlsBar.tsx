"use client";

import * as React from "react";
import { ChevronDown, FastForward, FlaskConical, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn, formatCurrency } from "@/lib/utils";
import type { MenuItem, OrderPoolWithDetails, PoolOrder } from "@/types";

const SIMULATED_STUDENT_IDS = [
  "user-karthik",
  "user-sneha",
  "user-priya",
  "user-arjun",
  "user-sim-rohan",
  "user-sim-ananya",
  "user-sim-kabir",
  "user-sim-meera",
  "user-sim-devika",
] as const;

const STATUS_LABELS: Record<OrderPoolWithDetails["status"], string> = {
  OPEN: "Pool Open",
  LOCKED: "Locked & Sent",
  PREPARING: "Preparing",
  AT_PICKUP: "At Pickup Point",
  DELIVERED: "Delivered",
};

export interface DemoControlsBarProps {
  pool: OrderPoolWithDetails;
  menuItems: MenuItem[];
  isExpired?: boolean;
  onPoolUpdated: (pool: OrderPoolWithDetails, message: string) => void;
}

export function DemoControlsBar({
  pool,
  menuItems,
  isExpired = false,
  onPoolUpdated,
}: DemoControlsBarProps) {
  const [isExpanded, setIsExpanded] = React.useState(true);
  const [isSimulatingJoin, setIsSimulatingJoin] = React.useState(false);
  const [isAdvancingStatus, setIsAdvancingStatus] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const isFull = pool.participantCount >= pool.maxParticipants;
  const isOpen = pool.status === "OPEN" && !isExpired;
  const isDelivered = pool.status === "DELIVERED";

  const handleSimulateJoin = async () => {
    if (!isOpen || isFull || isSimulatingJoin) return;
    setErrorMsg(null);
    setIsSimulatingJoin(true);

    const existingUserIds = new Set(pool.orders.map((o) => o.userId));
    const availableIds = SIMULATED_STUDENT_IDS.filter(
      (id) => !existingUserIds.has(id)
    );
    const candidateUserId =
      availableIds.length > 0
        ? availableIds[Math.floor(Math.random() * availableIds.length)]
        : SIMULATED_STUDENT_IDS[
            pool.orders.length % SIMULATED_STUDENT_IDS.length
          ];

    const availableMenu = menuItems.filter((item) => item.isAvailable);
    const itemPool = availableMenu.length > 0 ? availableMenu : menuItems;
    const pickedItems = [];

    if (itemPool.length > 0) {
      const firstIdx = Math.floor(Math.random() * itemPool.length);
      const first = itemPool[firstIdx];
      pickedItems.push({
        menuItemId: first.id,
        name: first.name,
        qty: 1,
        unitPrice: first.price,
      });

      if (itemPool.length > 1 && Math.random() > 0.45) {
        const second = itemPool[(firstIdx + 1) % itemPool.length];
        pickedItems.push({
          menuItemId: second.id,
          name: second.name,
          qty: 1,
          unitPrice: second.price,
        });
      }
    }

    const previousFee = pool.currentDeliveryShare;

    try {
      const res = await fetch(
        `/api/pools/${encodeURIComponent(pool.id)}/join`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: candidateUserId,
            items: pickedItems,
          }),
        }
      );

      const data = (await res.json()) as {
        pool?: OrderPoolWithDetails;
        poolOrder?: PoolOrder;
        error?: string;
      };

      if (!res.ok || !data.pool) {
        throw new Error(data.error ?? "Could not simulate student joining");
      }

      const joinedOrder =
        data.pool.orders[data.pool.orders.length - 1] ?? data.poolOrder;
      const joinedName =
        joinedOrder && "user" in joinedOrder && joinedOrder.user
          ? joinedOrder.user.name.split(" ")[0]
          : "A classmate";
      const nextFee = data.pool.currentDeliveryShare;

      const toastText =
        nextFee < previousFee
          ? `${joinedName} joined! Delivery fee dropped from ${formatCurrency(previousFee)} → ${formatCurrency(nextFee)}`
          : `${joinedName} joined the pool!`;

      onPoolUpdated(data.pool, toastText);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : "Simulation failed"
      );
    } finally {
      setIsSimulatingJoin(false);
    }
  };

  const handleAdvanceStatus = async () => {
    if (isDelivered || isAdvancingStatus) return;
    setErrorMsg(null);
    setIsAdvancingStatus(true);

    try {
      const res = await fetch(
        `/api/pools/${encodeURIComponent(pool.id)}/status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }
      );

      const data = (await res.json()) as {
        pool?: OrderPoolWithDetails;
        error?: string;
      };

      if (!res.ok || !data.pool) {
        throw new Error(data.error ?? "Could not advance pool status");
      }

      onPoolUpdated(
        data.pool,
        `Pool status updated to ${STATUS_LABELS[data.pool.status]}`
      );
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : "Status advance failed"
      );
    } finally {
      setIsAdvancingStatus(false);
    }
  };

  return (
    <Card
      padding="md"
      className="border-dashed border-[#DFD9CE] bg-white/85"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFF0EB] text-[#FF6B35]">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#1F2937]">
                Demo Mode Controls
              </span>
              <Badge variant="neutral" size="sm">
                Live Simulator
              </Badge>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[#6B7280] hover:bg-[#F3F0E9] hover:text-[#1F2937] cursor-pointer"
        >
          <span>{isExpanded ? "Hide" : "Show"}</span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-200",
              isExpanded && "rotate-180"
            )}
          />
        </button>
      </div>

      {isExpanded && (
        <div className="mt-3.5 space-y-3 border-t border-[#EFECE6] pt-3.5">
          <p className="text-xs text-[#6B7280]">
            Test live group-splitting math and fulfillment transitions without
            waiting for another student or restaurant webhook.
          </p>

          {errorMsg && (
            <p className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              loading={isSimulatingJoin}
              disabled={!isOpen || isFull}
              leftIcon={<UserPlus className="h-4 w-4 text-[#10B981]" />}
              onClick={() => void handleSimulateJoin()}
            >
              {isFull
                ? "Pool Full"
                : !isOpen
                  ? "Pool Closed to Joins"
                  : "Simulate Student Joining"}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              loading={isAdvancingStatus}
              disabled={isDelivered}
              leftIcon={<FastForward className="h-4 w-4 text-[#FF6B35]" />}
              onClick={() => void handleAdvanceStatus()}
            >
              {isDelivered ? "Pool Delivered" : "Advance Pool Status"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
