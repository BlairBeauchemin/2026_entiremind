import { Navigation } from "@/components/landing/navigation";
import { SacredHero } from "@/components/landing-v2/sacred-hero";
import { SacredValues } from "@/components/landing-v2/sacred-values";
import { SacredLoop } from "@/components/landing-v2/sacred-loop";
import { SacredCTA } from "@/components/landing-v2/sacred-cta";
import { SacredFooter } from "@/components/landing-v2/sacred-footer";
import { stagingMetadata } from "@/config/site";

export const metadata = stagingMetadata;

export default function LandingV2() {
  return (
    <div className="bg-linen text-ink font-sans min-h-screen relative overflow-x-hidden selection:bg-cobalt-wash selection:text-cobalt-deep">
      {/* Background Grain Texture */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-30 bg-grain mix-blend-multiply" />

      <Navigation />
      <SacredHero />
      <SacredValues />
      <SacredLoop />
      {/* No testimonial here on purpose: Entiremind is pre-launch and has no
          customers. An invented quote ("Sarah M., Early Adopter") sat here until
          December 2026. Real proof goes here when it exists, with the person's
          consent, and not before. See PRODUCT.md, "Evidence on Hand". */}
      <SacredCTA />
      <SacredFooter />
    </div>
  );
}
