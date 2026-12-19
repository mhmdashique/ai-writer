import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { PricingSection } from "@/components/landing/PricingSection";
import { FaqSection } from "@/components/landing/FaqSection";
import {
  FinalCta,
  Footer,
  Formats,
  HowItWorks,
  ProductIntro,
} from "@/components/landing/LandingSections";

export default function LandingPage() {
  return (
    <div className="bg-editorial-grid min-h-screen text-zinc-950">
      <Navbar />
      <main className="pt-16">
        <Hero />
        <FeaturesSection />
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
          <ProductIntro />
          <Formats />
          <HowItWorks />
        </div>
        <PricingSection />
        <FaqSection />
        <div className="bg-transparent">
          <FinalCta />
          <Footer />
        </div>
      </main>
    </div>
  );
}
