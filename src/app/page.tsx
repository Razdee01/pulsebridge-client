import { fetchPublicRequests } from "@/lib/api";
import { HeroSection } from "@/components/home/HeroSection";
import { PendingRequestsGrid } from "@/components/home/PendingRequestsGrid";
import { BloodCompatibilitySection } from "@/components/home/BloodCompatibilitySection";
import { EligibilitySection } from "@/components/home/EligibilitySection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { ContactSection } from "@/components/home/ContactSection";

export default async function HomePage() {
  const requests = await fetchPublicRequests();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <HeroSection />
      <PendingRequestsGrid requests={requests} />
      <BloodCompatibilitySection />
      <EligibilitySection />
      <HowItWorksSection />
      <ContactSection />
    </main>
  );
}
