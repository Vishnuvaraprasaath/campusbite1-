"use client";

import { Clock, Flame, Sparkles, TrendingUp, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils";
import type { DemandInsights } from "@/lib/aiPredictor";

export interface InsightsKpiGridProps {
  insights: DemandInsights;
  isLoading?: boolean;
}

export function InsightsKpiGrid({
  insights,
  isLoading = false,
}: InsightsKpiGridProps) {
  if (isLoading) {
    return (
      <section
        aria-label="Loading campus demand metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {[0, 1, 2, 3].map((idx) => (
          <Card
            key={idx}
            padding="md"
            className="h-[116px] animate-pulse space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 rounded-full bg-[#EFECE6]" />
              <div className="h-5 w-14 rounded-full bg-[#F3F0E9]" />
            </div>
            <div className="space-y-2">
              <div className="h-6 w-36 rounded-full bg-[#EFECE6]" />
              <div className="h-3 w-44 rounded-full bg-[#F3F0E9]" />
            </div>
          </Card>
        ))}
      </section>
    );
  }

  return (
    <section
      aria-label="Key campus demand metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* 1. Next Predicted Peak */}
      <Card padding="md" className="flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
            <Flame className="h-3.5 w-3.5 text-[#FF6B35]" aria-hidden="true" />
            Next Peak
          </span>
          <Badge variant="timer" size="sm">
            {insights.nextPeakWindow.confidence}% conf.
          </Badge>
        </div>
        <div>
          <p className="text-lg sm:text-xl font-extrabold tracking-tight text-[#1F2937]">
            {insights.nextPeakWindow.label}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Highest group pool formation window
          </p>
        </div>
      </Card>

      {/* 2. Expected Active Students */}
      <Card padding="md" className="flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
            <Users className="h-3.5 w-3.5 text-[#FF6B35]" aria-hidden="true" />
            Peak Velocity
          </span>
          <Badge variant="neutral" size="sm">
            {insights.nextPeakWindow.topCuisine}
          </Badge>
        </div>
        <div>
          <p className="text-lg sm:text-xl font-extrabold tracking-tight text-[#1F2937]">
            {insights.nextPeakWindow.expectedStudents} orders/hr
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Top predicted craving in {insights.zoneLabel}
          </p>
        </div>
      </Card>

      {/* 3. Best Time to Order */}
      <Card padding="md" className="flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
            <Clock className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            Best Low-Wait
          </span>
          <Badge variant="open" size="sm">
            ~{insights.bestLowWaitWindow.expectedPrepMins}m prep
          </Badge>
        </div>
        <div>
          <p className="text-lg sm:text-xl font-extrabold tracking-tight text-[#1F2937]">
            {insights.bestLowWaitWindow.label}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Fastest kitchen turnaround ({insights.bestLowWaitWindow.expectedStudents}{" "}
            orders/hr)
          </p>
        </div>
      </Card>

      {/* 4. Est. Campus Savings Today */}
      <Card
        padding="md"
        className="flex flex-col justify-between gap-3 border-[#A7F3D0] bg-[#ECFDF5]/85"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#047857]">
            <Wallet className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            Est. Savings Today
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#047857]">
            <TrendingUp className="h-3 w-3" aria-hidden="true" />
            Pooled
          </span>
        </div>
        <div>
          <p className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#047857]">
            {formatCurrency(insights.estimatedCampusSavings)}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#047857]/90">
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            If peak orders form 4-mate pools
          </p>
        </div>
      </Card>
    </section>
  );
}
