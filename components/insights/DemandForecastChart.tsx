"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BookOpen, Flame, Sun } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import type { DemandInsights, HourlyDemandPoint } from "@/lib/aiPredictor";

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: HourlyDemandPoint }>;
}

function ForecastTooltip({ active, payload }: CustomTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  return (
    <div className="min-w-[190px] rounded-xl border border-[#EFECE6] bg-white p-3 shadow-[0_12px_32px_-8px_rgba(31,41,55,0.18)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#1F2937]">
          {point.label}
        </span>
        {point.isPeak ? (
          <span className="rounded-full bg-[#FFF0EB] px-2 py-0.5 text-[10px] font-bold text-[#C84010]">
            Peak Hour
          </span>
        ) : point.isLowWait ? (
          <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#047857]">
            Low Wait
          </span>
        ) : null}
      </div>

      <div className="mt-2 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#6B7280]">Predicted orders</span>
          <span className="font-bold text-[#FF6B35]">
            {point.predictedOrders} / hr
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#6B7280]">Top cuisine</span>
          <span className="font-semibold text-[#1F2937]">
            {point.topCuisine}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#6B7280]">Ideal pool size</span>
          <span className="font-semibold text-[#047857]">
            {point.recommendedPoolSize} students
          </span>
        </div>
      </div>
    </div>
  );
}

export interface DemandForecastChartProps {
  insights: DemandInsights;
  isExamWeek: boolean;
  onExamWeekChange: (isExamWeek: boolean) => void;
  isLoading: boolean;
}

export function DemandForecastChart({
  insights,
  isExamWeek,
  onExamWeekChange,
  isLoading,
}: DemandForecastChartProps) {
  const [isChartReady, setIsChartReady] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsChartReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <Card padding="lg" className="space-y-5">
      {/* Header & Normal Day / Exam Week Segmented Control */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-extrabold tracking-tight text-[#1F2937] sm:text-xl">
              24-Hour Campus Demand Forecast
            </h2>
            {isExamWeek && (
              <Badge
                variant="timer"
                size="sm"
                icon={<Flame className="h-3 w-3" />}
              >
                Late-Night Surge Active
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#6B7280]">
            Hourly order forecast for{" "}
            <span className="font-semibold text-[#1F2937]">
              {insights.zoneLabel}
            </span>{" "}
            — hover or tap any hour to inspect cuisine and pool sizing.
          </p>
        </div>

        {/* Segmented Control */}
        <div
          role="group"
          aria-label="Demand forecast scenario"
          className="inline-flex w-full sm:w-auto shrink-0 items-center rounded-full border border-[#EFECE6] bg-[#FAF9F6] p-1"
        >
          <button
            type="button"
            onClick={() => onExamWeekChange(false)}
            aria-pressed={!isExamWeek}
            className={cn(
              "flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200 cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40",
              !isExamWeek
                ? "bg-white text-[#1F2937] shadow-xs"
                : "text-[#6B7280] hover:text-[#1F2937]"
            )}
          >
            <Sun className="h-3.5 w-3.5 text-[#FF6B35]" aria-hidden="true" />
            <span>Normal Day</span>
          </button>

          <button
            type="button"
            onClick={() => onExamWeekChange(true)}
            aria-pressed={isExamWeek}
            className={cn(
              "flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200 cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40",
              isExamWeek
                ? "bg-[#FF6B35] text-white shadow-xs"
                : "text-[#6B7280] hover:text-[#1F2937]"
            )}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exam Week</span>
          </button>
        </div>
      </div>

      {/* Chart Container */}
      <div className="h-[290px] w-full sm:h-[320px]">
        {!isChartReady || isLoading ? (
          <div className="flex h-full w-full flex-col justify-between rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] p-4 animate-pulse">
            <div className="h-3 w-40 rounded-full bg-[#EFECE6]" />
            <div className="flex h-44 items-end gap-2 pt-4">
              {[25, 32, 22, 18, 48, 65, 58, 42, 74, 92, 85, 55].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-lg bg-[#FFD6C7]/70"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
            <div className="h-3 w-full rounded-full bg-[#EFECE6]" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={insights.hourlySeries}
              margin={{ top: 12, right: 12, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="campusbiteDemandFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor="#FF6B35" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#FF6B35" stopOpacity={0.02} />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#EFECE6"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="shortLabel"
                axisLine={false}
                tickLine={false}
                interval={2}
                tick={{ fill: "#6B7280", fontSize: 11, fontWeight: 600 }}
                dy={8}
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
                tick={{ fill: "#6B7280", fontSize: 11, fontWeight: 600 }}
              />

              <Tooltip
                content={<ForecastTooltip />}
                cursor={{ stroke: "#FF6B35", strokeWidth: 1, strokeDasharray: "4 4" }}
              />

              <Area
                type="monotone"
                dataKey="predictedOrders"
                stroke="#FF6B35"
                strokeWidth={2.5}
                fill="url(#campusbiteDemandFill)"
                activeDot={{
                  r: 5,
                  fill: "#FF6B35",
                  stroke: "#FFFFFF",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Subtle legend strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE6] pt-3 text-xs text-[#6B7280]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF6B35]" />
            Predicted Hourly Orders
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            Low-Wait Window ({insights.bestLowWaitWindow.label})
          </span>
        </div>
        <span className="font-medium">
          Late-night surge window: 9:00 PM – 1:00 AM
        </span>
      </div>
    </Card>
  );
}
