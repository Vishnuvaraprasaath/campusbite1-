"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "info" | "error";

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

interface ToastRecord extends ToastInput {
  id: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (input: ToastInput) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | undefined>(
  undefined
);

const VARIANT_STYLES: Record<
  ToastVariant,
  { container: string; title: string; desc: string }
> = {
  success: {
    container:
      "border-[#A7F3D0] bg-[#ECFDF5]/95 shadow-[0_12px_32px_-8px_rgba(16,185,129,0.22)]",
    title: "text-[#047857]",
    desc: "text-[#047857]/85",
  },
  info: {
    container:
      "border-[#FFD6C7] bg-[#FFF0EB]/95 shadow-[0_12px_32px_-8px_rgba(255,107,53,0.22)]",
    title: "text-[#C84010]",
    desc: "text-[#9A3412]/85",
  },
  error: {
    container:
      "border-[#FCA5A5] bg-[#FEF2F2]/95 shadow-[0_12px_32px_-8px_rgba(220,38,38,0.18)]",
    title: "text-[#B91C1C]",
    desc: "text-[#991B1B]/85",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastRecord[]>([]);
  const timersRef = React.useRef<Map<string, number>>(new Map());

  const dismissToast = React.useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = React.useCallback(
    ({
      title,
      description,
      variant = "info",
      durationMs = 3600,
    }: ToastInput) => {
      const id = `toast-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;

      setToasts((prev) => {
        const next = [...prev, { id, title, description, variant }];
        return next.slice(-3);
      });

      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  React.useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      for (const timer of activeTimers.values()) {
        window.clearTimeout(timer);
      }
      activeTimers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      {/* Viewport Toast Stack */}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col gap-2.5 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-96"
      >
        {toasts.map((toast) => {
          const styles = VARIANT_STYLES[toast.variant];
          return (
            <div
              key={toast.id}
              role="status"
              className={cn(
                "pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 backdrop-blur-md",
                "transition-all duration-200 ease-out",
                styles.container
              )}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                {toast.variant === "success" ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]"
                    aria-hidden="true"
                  />
                ) : toast.variant === "error" ? (
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
                    aria-hidden="true"
                  />
                ) : (
                  <Sparkles
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B35]"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p className={cn("text-xs sm:text-sm font-bold", styles.title)}>
                    {toast.title}
                  </p>
                  {toast.description && (
                    <p
                      className={cn(
                        "mt-0.5 text-xs leading-snug",
                        styles.desc
                      )}
                    >
                      {toast.description}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-black/5 hover:text-[#1F2937] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
