import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  getActivePoolsByZone,
  getPoolById,
  getRestaurantById,
} from "@/lib/repository";
import { RestaurantPageClient } from "@/components/restaurant/RestaurantPageClient";
import type { HostelZone } from "@/types";

function RestaurantPageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="h-64 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
      <div className="h-24 animate-pulse rounded-2xl border border-[#EFECE6] bg-[#ECFDF5]/60" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="h-28 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
          <div className="h-28 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
          <div className="h-28 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
        </div>
        <div className="hidden h-80 animate-pulse rounded-2xl border border-[#EFECE6] bg-white lg:col-span-5 lg:block" />
      </div>
    </div>
  );
}

async function RestaurantPageLoader({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();
  const [{ id }, resolvedSearch] = await Promise.all([params, searchParams]);

  const rawPoolId = resolvedSearch.poolId;
  const requestedPoolId =
    typeof rawPoolId === "string" && rawPoolId.trim()
      ? rawPoolId.trim()
      : undefined;
  const requestedMode =
    resolvedSearch.mode === "create" ? "create" : undefined;

  const [restaurant, requestedPool] = await Promise.all([
    getRestaurantById(id),
    requestedPoolId ? getPoolById(requestedPoolId) : Promise.resolve(null),
  ]);

  if (!restaurant) {
    notFound();
  }

  const initialZoneCode: HostelZone =
    requestedPool && requestedPool.restaurantId === restaurant.id
      ? requestedPool.hostelZone
      : "GATE_A";

  const initialPools = await getActivePoolsByZone(initialZoneCode);

  const isRequestedPoolClosed = Boolean(
    requestedPool &&
      requestedPool.restaurantId === restaurant.id &&
      !initialPools.some((p) => p.id === requestedPool.id)
  );

  return (
    <RestaurantPageClient
      restaurant={restaurant}
      initialPools={initialPools}
      initialZoneCode={initialZoneCode}
      initialRequestedPoolId={
        !isRequestedPoolClosed ? requestedPool?.id : undefined
      }
      initialRequestedPoolClosed={isRequestedPoolClosed}
      initialMode={requestedMode}
    />
  );
}

export default function RestaurantDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<RestaurantPageSkeleton />}>
      <RestaurantPageLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
