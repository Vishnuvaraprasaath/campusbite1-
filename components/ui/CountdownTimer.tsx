"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CountdownTimerProps {
  expiresAt: string;
  onExpire?: () => void;
  className?: string;
  showIcon?: boolean;
}

function formatMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function CountdownTimer({
  expiresAt,
  onExpire,
  className,
  showIcon = true,
}: CountdownTimerProps) {
  const [remainingSeconds, setRemainingSeconds] = React.useState<number | null>(
    null
  );
  const onExpireRef = React.useRef(onExpire);
  const hasExpiredRef = React.useRef(false);

  React.useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  React.useEffect(() => {
    if (!expiresAt) return;

    hasExpiredRef.current = false;
    const targetMs = new Date(expiresAt).getTime();

    const updateRemaining = () => {
      if (Number.isNaN(targetMs)) {
        setRemainingSeconds(0);
        return;
      }

      const diffSeconds = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
      setRemainingSeconds(diffSeconds);

      if (diffSeconds <= 0 && !hasExpiredRef.current) {
        hasExpiredRef.current = true;
        onExpireRef.current?.();
      }
    };

    const initTimer = window.setTimeout(updateRemaining, 0);
    const interval = window.setInterval(updateRemaining, 1000);

    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [expiresAt]);

  const isExpired = remainingSeconds !== null && remainingSeconds <= 0;
  const isUrgent =
    remainingSeconds !== null && remainingSeconds > 0 && remainingSeconds < 120;

  return (
    <span
      role="timer"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap transition-colors duration-200",
        isExpired
          ? "bg-[#F5F2EB] text-[#6B7280] border-[#EFECE6]"
          : isUrgent
            ? "bg-[#FFF0EB] text-[#D9381E] border-[#FF6B35]/40 shadow-[0_0_0_3px_rgba(255,107,53,0.08)]"
            : "bg-[#FFF0EB] text-[#C84010] border-[#FFD6C7]/80",
        className
      )}
    >
      {showIcon && (
        <Clock
          className={cn(
            "h-3.5 w-3.5 shrink-0",
            isUrgent && "animate-pulse text-[#FF6B35]"
          )}
          aria-hidden="true"
        />
      )}
      <span>
        {remainingSeconds === null
          ? "--:--"
          : isExpired
            ? "00:00 · Closed"
            : formatMMSS(remainingSeconds)}
      </span>
    </span>
  );
}
