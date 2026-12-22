"use client";

import * as React from "react";
import {
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { calculatePoolPricing } from "@/lib/pricing";
import { formatCurrency } from "@/lib/utils";
import type {
  HostelZoneInfo,
  MenuItem,
  OrderPoolWithDetails,
  Restaurant,
} from "@/types";

export interface CartEntry {
  menuItem: MenuItem;
  qty: number;
}

export interface CheckoutDrawerProps {
  restaurant: Restaurant;
  selectedZone: HostelZoneInfo;
  mode: "join" | "create";
  activePool: OrderPoolWithDetails | null;
  cartEntries: CartEntry[];
  onIncrementItem: (menuItemId: string) => void;
  onDecrementItem: (menuItemId: string) => void;
  onRemoveItem: (menuItemId: string) => void;
  onSubmitOrder: () => Promise<void>;
  isSubmitting: boolean;
  submitError: string | null;
}

function CheckoutSummaryContent({
  restaurant,
  selectedZone,
  mode,
  activePool,
  cartEntries,
  onIncrementItem,
  onDecrementItem,
  onRemoveItem,
  onSubmitOrder,
  isSubmitting,
  submitError,
  onCloseMobileSheet,
}: CheckoutDrawerProps & { onCloseMobileSheet?: () => void }) {
  const isJoining = mode === "join" && activePool !== null;

  const cartSubtotal = React.useMemo(
    () =>
      cartEntries.reduce(
        (sum, entry) => sum + entry.menuItem.price * entry.qty,
        0
      ),
    [cartEntries]
  );

  const pricing = React.useMemo(() => {
    const existingOrders =
      isJoining && activePool
        ? activePool.orders.map((order) => ({
            id: order.id,
            foodSubtotal: order.foodSubtotal,
          }))
        : [];

    return calculatePoolPricing({
      baseDeliveryFee: restaurant.baseDeliveryFee,
      minGroupDiscountThreshold: restaurant.minGroupDiscountThreshold,
      groupDiscountAmount: restaurant.groupDiscountAmount,
      orders: [
        ...existingOrders,
        { id: "current-user", foodSubtotal: cartSubtotal },
      ],
    });
  }, [isJoining, activePool, restaurant, cartSubtotal]);

  const mySplit = pricing.orders.find((o) => o.id === "current-user") ?? {
    foodSubtotal: cartSubtotal,
    deliveryShare: pricing.deliverySharePerParticipant,
    discountShare: 0,
    finalTotal: cartSubtotal + pricing.deliverySharePerParticipant,
  };

  const progressPct = Math.min(
    100,
    Math.round(
      (pricing.totalFoodSubtotal /
        Math.max(1, restaurant.minGroupDiscountThreshold)) *
        100
    )
  );

  const deliverySaved = Math.max(
    0,
    restaurant.baseDeliveryFee - mySplit.deliveryShare
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Header & Order Mode Badge */}
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1.5">
          <Badge
            variant={isJoining ? "open" : "timer"}
            size="sm"
          >
            {isJoining
              ? `Joining ${selectedZone.shortName} Pool`
              : `Starting New ${selectedZone.shortName} Pool`}
          </Badge>
          <h2 className="text-lg font-extrabold tracking-tight text-[#1F2937]">
            Your Group Split
          </h2>
        </div>

        {onCloseMobileSheet && (
          <button
            type="button"
            onClick={onCloseMobileSheet}
            aria-label="Close checkout drawer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#F3F0E9] hover:text-[#1F2937] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Cart Items */}
      {cartEntries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#DFD9CE] bg-[#FAF9F6] p-6 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF0EB] text-[#FF6B35]">
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-sm font-bold text-[#1F2937]">
            Your plate is empty
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Add dishes from the menu to see your live split delivery fee and
            group discount.
          </p>
        </div>
      ) : (
        <>
          <ul className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
            {cartEntries.map(({ menuItem, qty }) => (
              <li
                key={menuItem.id}
                className="flex items-center justify-between gap-2.5 rounded-xl border border-[#EFECE6] bg-[#FAF9F6]/70 p-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs sm:text-sm font-bold text-[#1F2937]">
                    {menuItem.name}
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    {formatCurrency(menuItem.price)} × {qty} ={" "}
                    <span className="font-semibold text-[#1F2937]">
                      {formatCurrency(menuItem.price * qty)}
                    </span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <div className="inline-flex h-7 items-center rounded-full border border-[#EFECE6] bg-white px-1">
                    <button
                      type="button"
                      onClick={() => onDecrementItem(menuItem.id)}
                      aria-label={`Remove one ${menuItem.name}`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#FFF0EB] hover:text-[#FF6B35] cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-[20px] text-center text-xs font-bold tabular-nums text-[#1F2937]">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onIncrementItem(menuItem.id)}
                      aria-label={`Add one ${menuItem.name}`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#FFF0EB] hover:text-[#FF6B35] cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(menuItem.id)}
                    aria-label={`Remove ${menuItem.name} from order`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#9CA3AF] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* Live Smart Cost Split Card */}
          <div className="space-y-3 rounded-xl border border-[#EFECE6] bg-[#FAF9F6] p-4">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="text-[#6B7280]">Food Subtotal</span>
              <span className="font-bold text-[#1F2937]">
                {formatCurrency(mySplit.foodSubtotal)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="text-[#6B7280]">
                Delivery Share{" "}
                <span className="text-[11px] font-medium text-[#047857]">
                  ({pricing.totalParticipants}{" "}
                  {pricing.totalParticipants === 1 ? "student" : "mates"})
                </span>
              </span>
              <div className="flex items-center gap-2">
                {deliverySaved > 0 && (
                  <span className="text-xs text-[#9CA3AF] line-through">
                    {formatCurrency(restaurant.baseDeliveryFee)}
                  </span>
                )}
                <span className="font-extrabold text-[#10B981]">
                  {formatCurrency(mySplit.deliveryShare)}
                </span>
              </div>
            </div>

            {!isJoining && (
              <p className="rounded-lg bg-[#ECFDF5] px-2.5 py-1.5 text-[11px] font-medium text-[#047857]">
                Drops to{" "}
                <span className="font-bold">
                  {formatCurrency(Math.ceil(restaurant.baseDeliveryFee / 2))}
                </span>{" "}
                as soon as 1 hostel mate joins your pool!
              </p>
            )}

            {/* Group Discount Line / Progress Bar */}
            {pricing.isDiscountUnlocked && mySplit.discountShare > 0 ? (
              <div className="flex items-center justify-between rounded-lg border border-[#A7F3D0]/80 bg-[#ECFDF5] px-2.5 py-2 text-xs sm:text-sm">
                <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Group Discount
                </span>
                <span className="font-extrabold text-[#047857]">
                  -{formatCurrency(mySplit.discountShare)}{" "}
                  <span className="text-[11px] font-medium">
                    (Your share)
                  </span>
                </span>
              </div>
            ) : (
              <div className="space-y-1.5 pt-0.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#C84010]">
                  <span>
                    Add {formatCurrency(pricing.amountToDiscountThreshold)} more
                    to unlock {formatCurrency(restaurant.groupDiscountAmount)}{" "}
                    group discount
                  </span>
                  <span className="tabular-nums">{progressPct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                  <div
                    className="h-full rounded-full bg-[#FF6B35] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[#EFECE6] pt-3">
              <span className="text-sm font-bold text-[#1F2937]">
                Your Individual Total
              </span>
              <span className="text-lg font-extrabold text-[#1F2937]">
                {formatCurrency(mySplit.finalTotal)}
              </span>
            </div>
          </div>
        </>
      )}

      {/* Reassurance */}
      <p className="inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
        <ShieldCheck
          className="h-4 w-4 shrink-0 text-[#10B981]"
          aria-hidden="true"
        />
        <span>
          You pay only for your own items. No awkward bill splitting later.
        </span>
      </p>

      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#B91C1C]"
        >
          {submitError}
        </div>
      )}

      <Button
        variant="primary"
        size="lg"
        className="w-full"
        disabled={cartEntries.length === 0}
        loading={isSubmitting}
        rightIcon={<ArrowRight className="h-4 w-4" />}
        onClick={() => void onSubmitOrder()}
      >
        {isJoining ? "Pay & Join Pool" : "Pay & Start Pool"}
      </Button>
    </div>
  );
}

export function CheckoutDrawer(props: CheckoutDrawerProps) {
  const [isMobileSheetOpen, setIsMobileSheetOpen] = React.useState(false);

  const totalItems = React.useMemo(
    () => props.cartEntries.reduce((sum, e) => sum + e.qty, 0),
    [props.cartEntries]
  );

  const cartSubtotal = React.useMemo(
    () =>
      props.cartEntries.reduce(
        (sum, e) => sum + e.menuItem.price * e.qty,
        0
      ),
    [props.cartEntries]
  );

  React.useEffect(() => {
    if (!isMobileSheetOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileSheetOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isMobileSheetOpen]);

  return (
    <>
      {/* Desktop Sticky Panel */}
      <aside
        aria-label="Checkout summary"
        className="hidden lg:block lg:sticky lg:top-24"
      >
        <div className="rounded-2xl border border-[#EFECE6] bg-white p-5 shadow-[0_4px_20px_-2px_rgba(31,41,55,0.05)]">
          <CheckoutSummaryContent {...props} />
        </div>
      </aside>

      {/* Mobile Floating Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#EFECE6] bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(31,41,55,0.08)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#6B7280]">
              {totalItems === 0
                ? "Add dishes to start splitting"
                : `${totalItems} ${totalItems === 1 ? "item" : "items"} · ${formatCurrency(cartSubtotal)}`}
            </p>
            <p className="truncate text-xs font-bold text-[#10B981]">
              {props.mode === "join" && props.activePool
                ? `Joining ${props.selectedZone.shortName} Pool`
                : `Starting ${props.selectedZone.shortName} Pool`}
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            disabled={totalItems === 0}
            onClick={() => setIsMobileSheetOpen(true)}
          >
            View Split
          </Button>
        </div>
      </div>

      {/* Mobile Slide-Over Sheet */}
      {isMobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Group checkout drawer"
          className="fixed inset-0 z-50 flex items-end justify-center lg:hidden"
        >
          <div
            className="fixed inset-0 bg-[#1F2937]/40 backdrop-blur-[2px]"
            onClick={() => setIsMobileSheetOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 max-h-[88vh] w-full overflow-y-auto rounded-t-2xl border-t border-[#EFECE6] bg-white p-5 shadow-2xl">
            <CheckoutSummaryContent
              {...props}
              onCloseMobileSheet={() => setIsMobileSheetOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}
