"use client";

import Link from "next/link";
import { ArrowRight, Clock, Sparkles, Utensils } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn, formatCurrency } from "@/lib/utils";
import type { SmartNudge } from "@/lib/aiPredictor";

export interface SmartNudgeCardsProps {
  nudges: SmartNudge[];
}

export function SmartNudgeCards({ nudges }: SmartNudgeCardsProps) {
  return (
    <section aria-labelledby="smart-nudges-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF6B35]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Actionable Recommendations
          </p>
          <h2
            id="smart-nudges-heading"
            className="mt-0.5 text-xl font-bold tracking-tight text-[#1F2937] sm:text-2xl"
          >
            Smart Pool Timing Nudges
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {nudges.map((nudge) => (
          <Card
            key={nudge.id}
            hoverable
            padding="md"
            className="flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge
                  variant="neutral"
                  size="sm"
                  icon={<Utensils className="h-3 w-3 text-[#FF6B35]" />}
                >
                  {nudge.cuisine}
                </Badge>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B7280]">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {nudge.windowLabel}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#1F2937]">
                  {nudge.title}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-[#6B7280]">
                  {nudge.description}
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-[#EFECE6] pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#1F2937]">
                  {nudge.restaurantName}
                </span>
                <Badge variant="savings" size="sm">
                  Split {formatCurrency(nudge.estimatedSplitFee)} · Save{" "}
                  {formatCurrency(nudge.estimatedSavings)}
                </Badge>
              </div>

              <Link
                href={`/restaurants/${nudge.restaurantId}`}
                className={cn(
                  "inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#FF6B35] px-4 text-xs sm:text-sm font-semibold text-white shadow-sm",
                  "transition-all duration-200 ease-out hover:bg-[#E85A27] hover:shadow-md active:scale-[0.98]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40"
                )}
              >
                <span>Start Early Pool</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
