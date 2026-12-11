import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" ? "mx-auto max-w-2xl text-center items-center" : "max-w-2xl text-left items-start",
        className
      )}
    >
      {eyebrow && <Badge variant="teal">{eyebrow}</Badge>}
      <h2 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl lg:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="text-sm leading-relaxed text-slate-400 sm:text-base">{description}</p>
      )}
    </div>
  );
}

