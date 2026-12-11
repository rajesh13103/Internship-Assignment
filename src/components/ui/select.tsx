import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options?: SelectOption[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, helperText, error, options, children, id, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;
    const descId = error ? `${selectId}-error` : helperText ? `${selectId}-help` : undefined;

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={selectId} className="text-xs font-medium text-slate-300">
            {label}
          </label>
        )}
        <div className="relative">
          <select
            id={selectId}
            ref={ref}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={descId}
            className={cn(
              "h-10 w-full appearance-none rounded-lg border bg-[#070B14] pl-3 pr-9 text-sm text-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/50",
              error
                ? "border-rose-500/70 focus:border-rose-400"
                : "border-slate-700/80 hover:border-slate-600 focus:border-teal-400",
              className
            )}
            {...props}
          >
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#0D1424] text-slate-100">
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        </div>
        {error ? (
          <p id={`${selectId}-error`} role="alert" className="text-xs text-rose-400">
            {error}
          </p>
        ) : helperText ? (
          <p id={`${selectId}-help`} className="text-xs text-slate-400">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);
Select.displayName = "Select";

