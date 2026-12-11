import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "teal" | "cyan" | "neutral" | "amber" | "emerald" | "rose";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  teal: "border-teal-500/30 bg-teal-500/10 text-teal-300",
  cyan: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
  neutral: "border-slate-700 bg-slate-800/80 text-slate-300",
  amber: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  emerald: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  rose: "border-rose-500/30 bg-rose-500/10 text-rose-300",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        BADGE_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}

