import Link from "next/link";
import { MeterlineLogo } from "@/components/layout/navbar";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#050811]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <MeterlineLogo />
            <p className="max-w-xs text-xs leading-relaxed text-slate-400">
              Deterministic LLM cost optimization and capacity intelligence built for
              engineering teams and AI-native startups.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Product
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/analyze" className="transition hover:text-teal-300">
                  Cost Analyzer
                </Link>
              </li>
              <li>
                <Link href="/#features" className="transition hover:text-teal-300">
                  Optimization Levers
                </Link>
              </li>
              <li>
                <Link href="/#providers" className="transition hover:text-teal-300">
                  Supported Providers
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Documentation &amp; Methodology
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/methodology" className="transition hover:text-teal-300">
                  Pricing Methodology
                </Link>
              </li>
              <li>
                <Link href="/methodology#pipeline" className="transition hover:text-teal-300">
                  Sequential Pipeline
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition hover:text-teal-300">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Privacy &amp; Contact
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/methodology#privacy" className="transition hover:text-teal-300">
                  Privacy &amp; Data Handling
                </Link>
              </li>
              <li>
                <a
                  href="mailto:hello@meterline.example"
                  className="transition hover:text-teal-300"
                >
                  hello@meterline.example
                </a>
              </li>
              <li className="text-xs text-slate-400">
                Meterline Committed Capacity (Assignment Demo)
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} TokenTrim by Meterline. All rights reserved.</p>
          <p>
            Public pricing figures verified against official provider documentation.
          </p>
        </div>
      </div>
    </footer>
  );
}

