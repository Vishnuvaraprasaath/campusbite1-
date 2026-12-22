import Link from "next/link";
import { Utensils, MapPin, Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#EFECE6] bg-white/70">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-extrabold text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40 rounded-lg"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF6B35] text-white">
                <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="text-base tracking-tight">
                Campus<span className="text-[#FF6B35]">Bite</span>
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-[#6B7280]">
              Built for college hostels — split delivery fees, save together, eat warm.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#FF6B35]" aria-hidden="true" />
              3 Campus Gates (Gate A · Gate B · Gate C)
            </span>
            <Link
              href="/insights"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#FF6B35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35]/40 rounded-md"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#FF6B35]" aria-hidden="true" />
              AI Insights
            </Link>
            <span className="text-[#9CA3AF]">
              Smart Campus Group Ordering
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
