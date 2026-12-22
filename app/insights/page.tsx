import { Suspense } from "react";
import { connection } from "next/server";
import { getDemandLogs, getRestaurants } from "@/lib/repository";
import { generateDemandInsights } from "@/lib/aiPredictor";
import { InsightsDashboardClient } from "@/components/insights/InsightsDashboardClient";

function InsightsPageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      <div className="h-24 w-80 animate-pulse rounded-2xl bg-white border border-[#EFECE6]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-28 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
        <div className="h-28 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
        <div className="h-28 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
        <div className="h-28 animate-pulse rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5]" />
      </div>
      <div className="h-96 animate-pulse rounded-2xl border border-[#EFECE6] bg-white" />
    </div>
  );
}

async function InsightsLoader() {
  await connection();
  const [logs, restaurants] = await Promise.all([
    getDemandLogs(),
    getRestaurants(),
  ]);

  const initialInsights = generateDemandInsights(
    logs,
    "GATE_A",
    false,
    restaurants
  );

  return <InsightsDashboardClient initialInsights={initialInsights} />;
}

export default function InsightsPage() {
  return (
    <Suspense fallback={<InsightsPageSkeleton />}>
      <InsightsLoader />
    </Suspense>
  );
}
