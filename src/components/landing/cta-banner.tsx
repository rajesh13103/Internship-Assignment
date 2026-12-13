import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export function CtaBanner() {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-teal-500/30 bg-[radial-gradient(ellipse_70%_60%_at_50%_0%,rgba(20,184,166,0.16),transparent_65%),linear-gradient(135deg,#0D1A2D,#0B1424,#08101C)] p-8 text-center shadow-[0_20px_60px_-20px_rgba(20,184,166,0.25)] sm:p-12">
          <h2 className="relative text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
            See what your current LLM stack actually costs
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Get an instant, auditable breakdown in under a minute—no login, no credit card,
            and no fabricated savings.
          </p>
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/analyze"
              className={buttonVariants({ variant: "primary", size: "lg" })}
            >
              Analyze My AI Costs
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/methodology"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              Read Methodology
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

