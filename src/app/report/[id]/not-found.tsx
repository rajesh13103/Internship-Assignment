import Link from "next/link";
import { ArrowRight, FileQuestion } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { buttonVariants } from "@/components/ui/button";

export default function ReportNotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#070B14] text-slate-50">
      <Navbar />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-teal-300">
          <FileQuestion className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold text-slate-50 sm:text-3xl">
          Report not found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          This optimization report link may be invalid, expired, or removed. You can run a
          fresh cost analysis anytime without signing in.
        </p>
        <div className="mt-7 flex gap-3">
          <Link
            href="/analyze"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Analyze My AI Costs
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/" className={buttonVariants({ variant: "outline", size: "md" })}>
            Home
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

