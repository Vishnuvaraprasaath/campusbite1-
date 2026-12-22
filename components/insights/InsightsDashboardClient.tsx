"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Info, MapPin, Sparkles } from "lucide-react";
import { useZone } from "@/components/providers/ZoneProvider";
import { Badge } from "@/components/ui/Badge";
import { InsightsKpiGrid } from "@/components/insights/InsightsKpiGrid";
import { DemandForecastChart } from "@/components/insights/DemandForecastChart";
import { SmartNudgeCards } from "@/components/insights/SmartNudgeCards";
import type { DemandInsights } from "@/lib/aiPredictor";
import type { HostelZone } from "@/types";

export interface InsightsDashboardClientProps {
  initialInsights: DemandInsights;
}

export function InsightsDashboardClient({
  initialInsights,
}: InsightsDashboardClientProps) {
  const { selectedZone } = useZone();
  const [insights, setInsights] =
    React.useState<DemandInsights>(initialInsights);
  const [isExamWeek, setIsExamWeek] = React.useState(
    initialInsights.isExamWeek
  );
  const [isLoading, setIsLoading] = React.useState(false);

  const loadedKeyRef = React.useRef<string>(
    `${initialInsights.zone}:${initialInsights.isExamWeek}`
  );

  React.useEffect(() => {
    const nextKey = `${selectedZone.code}:${isExamWeek}`;
    if (nextKey === loadedKeyRef.current) return;

    const controller = new AbortController();
    const targetZone: HostelZone = selectedZone.code;
    const targetExamWeek = isExamWeek;

    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          zone: targetZone,
          examWeek: String(targetExamWeek),
        });
        const res = await fetch(`/api/insights?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Failed to fetch insights for ${targetZone}`);
        }
        const data = (await res.json()) as { insights: DemandInsights };
        loadedKeyRef.current = `${targetZone}:${targetExamWeek}`;
        setInsights(data.insights);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("Failed to load campus insights:", error);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [selectedZone.code, isExamWeek]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EFECE6] bg-white px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#1F2937] shadow-2xs transition-colors hover:bg-[#FAF9F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to CampusBite</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Badge
              variant="timer"
              size="sm"
              icon={<Sparkles className="h-3 w-3 text-[#FF6B35]" />}
            >
              AI Demand Predictor
            </Badge>
            <Badge
              variant="open"
              size="sm"
              icon={<MapPin className="h-3 w-3" />}
            >
              {selectedZone.name}
            </Badge>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-[#1F2937] sm:text-3xl">
            Campus Craving Forecast
          </h1>
          <p className="max-w-2xl text-sm text-[#6B7280] leading-relaxed">
            Spot upcoming hostel order surges before they happen, launch early
            group pools, and lock in lower delivery fees across{" "}
            <span className="font-semibold text-[#1F2937]">
              {selectedZone.name}
            </span>
            .
          </p>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <InsightsKpiGrid insights={insights} isLoading={isLoading} />

      {/* 24-Hour Interactive Recharts Area Chart */}
      <DemandForecastChart
        insights={insights}
        isExamWeek={isExamWeek}
        onExamWeekChange={setIsExamWeek}
        isLoading={isLoading}
      />

      {/* Smart Actionable Pool Nudges */}
      <SmartNudgeCards nudges={insights.smartNudges} />

      {/* Honest Methodology Note */}
      <footer className="flex items-start gap-2 rounded-2xl border border-[#EFECE6] bg-white/75 px-4 py-3 text-xs text-[#6B7280]">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B35]"
          aria-hidden="true"
        />
        <p>
          Forecasts modeled from{" "}
          <span className="font-semibold text-[#1F2937]">
            {insights.totalLogsAnalyzed} campus demand logs
          </span>{" "}
          using hourly weighted averages and exam-week multipliers.
        </p>
      </footer>
    </div>
  );
}
