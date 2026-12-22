import { Suspense } from "react";
import { connection } from "next/server";
import { getActivePoolsByZone, getRestaurants } from "@/lib/repository";
import { HomeFeedClient } from "@/components/home/HomeFeedClient";

function HomeFeedSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:space-y-10 sm:px-6 sm:py-10">
      <div className="h-64 animate-pulse rounded-2xl border border-[#EFECE6] bg-white p-6 sm:p-10" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
        <div className="h-72 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
        <div className="h-72 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
      </div>
    </div>
  );
}

async function HomeFeedLoader() {
  await connection();
  const [initialRestaurants, poolsGateA, poolsGateB, poolsGateC] =
    await Promise.all([
      getRestaurants(),
      getActivePoolsByZone("GATE_A"),
      getActivePoolsByZone("GATE_B"),
      getActivePoolsByZone("GATE_C"),
    ]);

  return (
    <HomeFeedClient
      initialRestaurants={initialRestaurants}
      initialPools={poolsGateA}
      initialZoneCode="GATE_A"
      initialPoolCounts={{
        GATE_A: poolsGateA.length,
        GATE_B: poolsGateB.length,
        GATE_C: poolsGateC.length,
      }}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeFeedSkeleton />}>
      <HomeFeedLoader />
    </Suspense>
  );
}
