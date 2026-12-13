import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { HeroSection } from "@/components/landing/hero-section";
import { ProblemSection } from "@/components/landing/problem-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { DashboardPreviewSection } from "@/components/landing/dashboard-preview-section";
import { ProvidersSection } from "@/components/landing/providers-section";
import { TrustSection } from "@/components/landing/trust-section";
import { FaqSection } from "@/components/landing/faq-section";
import { CtaBanner } from "@/components/landing/cta-banner";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#070B14] text-slate-50">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <ProblemSection />
        <HowItWorksSection />
        <div className="cv-auto">
          <FeaturesSection />
          <DashboardPreviewSection />
          <ProvidersSection />
          <TrustSection />
          <FaqSection />
          <CtaBanner />
        </div>
      </main>
      <Footer />
    </div>
  );
}
