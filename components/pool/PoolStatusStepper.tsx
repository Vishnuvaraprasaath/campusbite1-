"use client";

import {
  Check,
  ChefHat,
  Clock,
  Lock,
  MapPin,
  PackageCheck,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import type { OrderPoolWithDetails, PoolStatus } from "@/types";

interface StepConfig {
  status: PoolStatus;
  label: string;
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

const POOL_STEPS: readonly StepConfig[] = [
  { status: "OPEN", label: "Pool Open", Icon: Clock },
  { status: "LOCKED", label: "Locked & Sent", Icon: Lock },
  { status: "PREPARING", label: "Preparing", Icon: ChefHat },
  { status: "AT_PICKUP", label: "At Pickup Point", Icon: MapPin },
  { status: "DELIVERED", label: "Delivered", Icon: PackageCheck },
];

function getContextualCopy(pool: OrderPoolWithDetails): string {
  switch (pool.status) {
    case "OPEN":
      return `Waiting for more hostel mates in your zone to split delivery before the timer closes.`;
    case "LOCKED":
      return `Pool locked! Your combined order has been sent to ${pool.restaurant.name} with split pricing locked in.`;
    case "PREPARING":
      return `${pool.restaurant.name} is freshly preparing everyone's individually labeled bags (${pool.restaurant.prepTimeMins} min est.).`;
    case "AT_PICKUP":
      return `Your rider is at ${pool.pickupPoint}! Show your individual pickup code below to grab your bag.`;
    case "DELIVERED":
      return `Order delivered at ${pool.pickupPoint}. Enjoy your meal and see you for the next campus craving!`;
  }
}

export interface PoolStatusStepperProps {
  pool: OrderPoolWithDetails;
}

export function PoolStatusStepper({ pool }: PoolStatusStepperProps) {
  const activeIndex = Math.max(
    0,
    POOL_STEPS.findIndex((step) => step.status === pool.status)
  );
  const isAllDelivered = pool.status === "DELIVERED";

  return (
    <Card padding="md" className="space-y-4">
      <div className="flex w-full overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:overflow-visible sm:pb-0">
        <ol
          aria-label="Group order status progress"
          className="flex min-w-[460px] flex-1 items-start justify-between sm:min-w-0 sm:grid sm:grid-cols-5"
        >
          {POOL_STEPS.map((step, index) => {
            const isCompleted = isAllDelivered
              ? true
              : index < activeIndex;
            const isActive = !isAllDelivered && index === activeIndex;
            const { Icon } = step;

            return (
              <li
                key={step.status}
                className="relative flex flex-1 flex-col items-center text-center"
              >
                {/* Connector lines */}
                {index > 0 && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute right-1/2 top-4.5 -z-0 h-0.5 w-full -translate-y-1/2 transition-colors duration-300",
                      index <= activeIndex || isAllDelivered
                        ? "bg-[#10B981]"
                        : "bg-[#EFECE6]"
                    )}
                  />
                )}

                <span
                  className={cn(
                    "relative z-10 flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold transition-all duration-300",
                    isCompleted
                      ? "border-[#10B981] bg-[#10B981] text-white shadow-xs"
                      : isActive
                        ? "border-[#FF6B35] bg-[#FF6B35] text-white ring-4 ring-[#FF6B35]/20 shadow-sm"
                        : "border-[#EFECE6] bg-[#FAF9F6] text-[#9CA3AF]"
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Icon className="h-4 w-4" aria-hidden={true} />
                  )}
                </span>

                <span
                  className={cn(
                    "mt-2 px-1 text-[11px] sm:text-xs font-bold leading-tight",
                    isActive
                      ? "text-[#C84010]"
                      : isCompleted
                        ? "text-[#047857]"
                        : "text-[#6B7280]"
                  )}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div
        className={cn(
          "rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium leading-relaxed",
          pool.status === "AT_PICKUP" || pool.status === "DELIVERED"
            ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
            : "border-[#EFECE6] bg-[#FAF9F6] text-[#1F2937]"
        )}
      >
        {getContextualCopy(pool)}
      </div>
    </Card>
  );
}
