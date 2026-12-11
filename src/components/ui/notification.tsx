import * as React from "react";
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export type NotificationTone = "info" | "success" | "warning" | "error";

const TONE_STYLES: Record<NotificationTone, string> = {
  info: "border-cyan-500/30 bg-cyan-500/10 text-cyan-100",
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-100",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-100",
  error: "border-rose-500/30 bg-rose-500/10 text-rose-100",
};

const TONE_ICONS: Record<NotificationTone, React.ComponentType<{ className?: string }>> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

export interface NotificationBannerProps {
  tone?: NotificationTone;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function NotificationBanner({
  tone = "info",
  title,
  children,
  className,
}: NotificationBannerProps) {
  const Icon = TONE_ICONS[tone];

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        TONE_STYLES[tone],
        className
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-xs leading-relaxed opacity-90 sm:text-sm">{children}</div>
      </div>
    </div>
  );
}

