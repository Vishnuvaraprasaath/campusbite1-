import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getMenuItemsByRestaurant, getPoolById } from "@/lib/repository";
import { PoolTrackerClient } from "@/components/pool/PoolTrackerClient";

function PoolTrackerSkeleton() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-9">
      <div className="h-10 w-40 animate-pulse rounded-full bg-white border border-[#EFECE6]" />
      <div className="h-32 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-80 animate-pulse rounded-2xl border border-[#EFECE6] bg-white lg:col-span-6" />
        <div className="h-80 animate-pulse rounded-2xl border border-[#EFECE6] bg-white lg:col-span-6" />
      </div>
    </div>
  );
}

async function PoolTrackerLoader({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();
  const [{ id }, resolvedSearch] = await Promise.all([params, searchParams]);

  const pool = await getPoolById(id);
  if (!pool) {
    notFound();
  }

  const menuItems = await getMenuItemsByRestaurant(pool.restaurantId);

  const joinedMode =
    typeof resolvedSearch.joined === "string"
      ? resolvedSearch.joined
      : undefined;
  const pickupCode =
    typeof resolvedSearch.code === "string" ? resolvedSearch.code : undefined;

  return (
    <PoolTrackerClient
      initialPool={pool}
      menuItems={menuItems}
      joinedMode={joinedMode}
      pickupCode={pickupCode}
    />
  );
}

export default function PoolTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<PoolTrackerSkeleton />}>
      <PoolTrackerLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
