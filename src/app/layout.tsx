import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { resolveAppBaseUrl } from "@/lib/utils";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(resolveAppBaseUrl()),
  icons: {
    icon: "/icon.svg",
  },
  title: {
    default: "TokenTrim — LLM Cost Optimizer by Meterline",
    template: "%s | TokenTrim",
  },
  description:
    "Deterministic LLM API cost breakdown and optimization engine. Cut model, caching, batch, and routing spend without sacrificing output quality.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="min-h-screen bg-[#070B14] text-slate-50 antialiased selection:bg-teal-500/30 selection:text-teal-200">
        {children}
      </body>
    </html>
  );
}
