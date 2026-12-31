import { Navigation } from "@/components/landing/navigation";
import { Footer } from "@/components/landing/footer";
import { Check } from "lucide-react";
import Link from "next/link";
import { quizPath } from "@/lib/quiz-link";

export const metadata = {
  title: "You're on the list | Entiremind",
  description: "Thank you for joining the Entiremind waitlist.",
};

// Email-first signups (the on-page form, no phone) arrive with ?via=email
// and are promised an email; pop-up signups gave a phone and SMS choice.
export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ via?: string; lead?: string }>;
}) {
  const { via, lead } = await searchParams;
  const viaEmail = via === "email";

  return (
    <div className="bg-linen text-ink font-sans min-h-screen relative overflow-x-hidden selection:bg-cobalt-wash selection:text-cobalt-deep">
      {/* Background Grain Texture */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-40 bg-grain mix-blend-multiply" />

      {/* Ambient Background Gradients */}

      <Navigation />

      <main className="relative z-10 py-40 px-6">
        <div className="max-w-xl mx-auto text-center">
          <div className="w-16 h-16 rounded-full bg-cobalt-wash flex items-center justify-center mx-auto mb-8">
            <Check className="w-8 h-8 text-ink" />
          </div>

          <h1 className="font-serif text-4xl md:text-5xl text-ink mb-6">
            You&apos;re on the list
          </h1>

          {viaEmail ? (
            <>
              <p className="text-lg text-muted leading-relaxed">
                Two quick steps to get started:
              </p>
              <ol className="mt-10 space-y-8 text-left">
                <Step number="01" title="Find our email.">
                  We just sent you a quick hello. If it&apos;s in Promotions or
                  spam, please move it to your primary inbox so you don&apos;t
                  miss your invitation.
                </Step>
                <Step number="02" title="Take the two-minute quiz.">
                  Discover your manifestation archetype and the inner-critic
                  pattern that may be getting in your way. It&apos;s eight quick
                  questions, and you&apos;ll see your full reading right away.
                </Step>
              </ol>
              <Link
                href={quizPath(lead)}
                className="mt-10 inline-block bg-cobalt text-linen px-10 py-4 rounded-sm text-lg font-medium hover:bg-cobalt-deep transition-all duration-300"
              >
                Take the quiz
              </Link>
            </>
          ) : (
            <>
              <p className="text-lg text-muted font-light leading-relaxed mb-4">
                We&apos;ll text you when it&apos;s your turn to begin the loop.
              </p>

              <p className="text-sm text-muted font-light">
                Keep an eye on your inbox for updates.
              </p>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

function Step({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span className="font-serif italic text-cobalt text-xl w-7 shrink-0 leading-snug">
        {number}
      </span>
      <div>
        <h2 className="font-serif text-xl text-ink leading-snug">{title}</h2>
        <p className="mt-2 text-base text-muted leading-relaxed">{children}</p>
      </div>
    </li>
  );
}
