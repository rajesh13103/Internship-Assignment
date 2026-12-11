import * as React from "react";
import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TooltipProps {
  content: string;
  children?: React.ReactNode;
  className?: string;
}

export function Tooltip({ content, children, className }: TooltipProps) {
  const id = React.useId();

  return (
    <span className={cn("group relative inline-flex items-center", className)}>
      <button
        type="button"
        aria-describedby={id}
        className="inline-flex items-center text-slate-400 transition hover:text-teal-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
      >
        {children ?? <HelpCircle className="h-3.5 w-3.5" aria-label={content} />}
      </button>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-2 w-60 -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs leading-relaxed text-slate-200 opacity-0 shadow-xl transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
      >
        {content}
      </span>
    </span>
  );
}

