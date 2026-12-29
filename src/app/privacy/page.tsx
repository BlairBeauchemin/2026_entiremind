import { Navigation } from "@/components/landing/navigation";
import { Footer } from "@/components/landing/footer";

export const metadata = {
  title: "Privacy Policy | Entiremind",
  description:
    "Privacy Policy for Entiremind - Learn how we protect your data and handle your information.",
};

export default function PrivacyPage() {
  return (
    <div className="bg-linen text-ink font-sans min-h-screen relative overflow-x-hidden selection:bg-cobalt-wash selection:text-cobalt-deep">
      {/* Background Grain Texture */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-40 bg-grain mix-blend-multiply" />

      {/* Ambient Background Gradients */}

      <Navigation />

      <main className="relative z-10 py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <h1 className="font-serif text-4xl md:text-5xl text-ink mb-4">
            Privacy Policy
          </h1>
          <p className="text-muted mb-12">Last updated: December 28, 2026</p>

          <div className="prose prose-teal max-w-none space-y-8 text-ink">
            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">
                Introduction
              </h2>
              <p className="leading-relaxed">
                Entiremind (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;)
                is committed to protecting your privacy. This Privacy Policy
                explains how we collect, use, disclose, and safeguard your
                information when you use our SMS-based manifestation service.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">
                Information We Collect
              </h2>
              <p className="leading-relaxed mb-4">
                We collect information that you provide directly to us,
                including:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>
                  <strong>Contact Information:</strong> Email address and mobile
                  phone number. Joining the waitlist asks only for your email
                  address and, if you choose, your first name; we ask for a
                  phone number when you enroll in the texts.
                </li>
                <li>
                  <strong>Profile Information:</strong> Name and timezone
                  preferences
                </li>
                <li>
                  <strong>Intention Statements:</strong> The goals and
                  manifestations you share with us
                </li>
                <li>
                  <strong>Message Data:</strong> SMS messages you send and
                  receive through our service
                </li>
                <li>
                  <strong>Behavioral Signals:</strong> Response patterns,
                  engagement timing, and interaction data
                </li>
                <li>
                  <strong>Payment Information:</strong> Subscription and billing
                  data (processed securely by Stripe)
                </li>
                <li>
                  <strong>Website Usage Data:</strong> When you visit our
                  website, we and our advertising partners collect information
                  such as the pages you view, actions you take (for example,
                  joining the waitlist), the ad or link that brought you to us,
                  your IP address, browser type, and cookie identifiers. See
                  &quot;Cookies, Advertising and Analytics&quot; below.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">
                How We Use Your Information
              </h2>
              <p className="leading-relaxed mb-4">
                We use the information we collect to:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Provide and personalize our SMS manifestation service</li>
                <li>Send you reflection prompts and supportive messages</li>
                <li>Learn from your engagement to improve our messaging</li>
                <li>Process your subscription payments</li>
                <li>Communicate with you about your account</li>
                <li>
                  Email you your waitlist invitation and a short weekly note,
                  which you can unsubscribe from at any time
                </li>
                <li>
                  Measure and improve our advertising, including understanding
                  which ads lead people to join
                </li>
                <li>Comply with legal obligations</li>
              </ul>
            </section>

            <section className="bg-surface rounded-sm p-6 border border-rule">
              <h2 className="font-serif text-2xl text-ink mb-4">
                SMS/Mobile Messaging Privacy
              </h2>
              <p className="leading-relaxed mb-4">
                Your mobile phone number is used solely to provide our SMS
                messaging service. We want you to know:
              </p>
              <ul className="list-disc pl-6 space-y-3">
                <li>
                  <strong>
                    No mobile information will be shared with third
                    parties/affiliates for marketing/promotional purposes. All
                    categories of personal data exclude text messaging
                    originator opt-in data and consent; this information will
                    not be shared with any third parties.
                  </strong>
                </li>
                <li>
                  <strong>Message Frequency:</strong> You may receive up to 2
                  messages per day as part of our reflection loop service. The
                  actual frequency depends on your engagement and preferences.
                </li>
                <li>
                  <strong>Message and data rates may apply.</strong> Your
                  carrier&apos;s standard messaging rates will apply to messages
                  you send and receive.
                </li>
                <li>
                  <strong>Opt-Out:</strong> You can stop receiving messages at
                  any time by texting <strong>STOP</strong> to our number.
                </li>
                <li>
                  <strong>Help:</strong> Text <strong>HELP</strong> for
                  assistance with our messaging service.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">
                Data Sharing
              </h2>
              <p className="leading-relaxed mb-4">
                We may share your information only in the following
                circumstances:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>
                  <strong>Service Providers:</strong> With trusted partners who
                  help us operate our service, bound by confidentiality and
                  data-processing terms: Twilio (SMS delivery), Stripe (payment
                  processing), Anthropic (AI processing of the messages you
                  send, so our replies can reflect what you share), Supabase and
                  Vercel (data storage and hosting), and Resend (email)
                </li>
                <li>
                  <strong>Advertising Partners:</strong> With Meta (Facebook and
                  Instagram), TikTok, and Google, to measure and improve our ads
                  and understand how our website is used. This includes website
                  usage data. With Meta and TikTok it also includes, when you
                  join the waitlist or start a trial or subscription, a one-way
                  hashed (scrambled) version of your email address and account
                  ID, and with Meta your name if you gave it, so they can match
                  the action to their users. We never share your phone number or
                  the content of your messages with advertising partners.
                </li>
                <li>
                  <strong>Legal Requirements:</strong> When required by law or
                  to protect our rights
                </li>
                <li>
                  <strong>Business Transfers:</strong> In connection with a
                  merger, acquisition, or sale of assets
                </li>
              </ul>
              <p className="leading-relaxed mt-4">
                We never sell your personal information to third parties.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">
                Cookies, Advertising and Analytics
              </h2>
              <p className="leading-relaxed mb-4">
                Our website uses Google Tag Manager to load the Meta Pixel, the
                TikTok Pixel, Google Analytics, and Google Ads tags. These are
                small pieces of code that set cookies and tell those companies
                when you view a page or take an action such as joining the
                waitlist. Our servers also report sign-ups, trials, and
                purchases to Meta and TikTok directly (Meta&apos;s Conversions
                API and TikTok&apos;s Events API) so ads can be measured even
                when browsers block cookies. We use this only to understand how
                our website and ads are working and to show our ads to people
                likely to find Entiremind useful.
              </p>
              <p className="leading-relaxed mb-4">
                If you arrive from an ad or a tagged link, we also keep our own
                cookie for up to 90 days that remembers which one it was. If you
                join, we save that with your sign-up so we know which ads are
                working.
              </p>
              <p className="leading-relaxed mb-4">
                This includes showing our ads to people who have visited our
                website before (often called retargeting). Meta, TikTok, and
                Google use cookies and similar identifiers to recognize that you
                visited, and may then show you Entiremind ads on their own apps
                and websites and on other sites across the internet.
              </p>
              <p className="leading-relaxed mb-4">
                You can opt out of personalized ads from Google in{" "}
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-cobalt"
                >
                  Google&apos;s Ads Settings
                </a>
                , and from many other advertising companies on the{" "}
                <a
                  href="https://thenai.org/how-to-opt-out/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-cobalt"
                >
                  Network Advertising Initiative opt-out page
                </a>
                .
              </p>
              <p className="leading-relaxed">
                You can also limit this by blocking or deleting cookies in your
                browser settings, and by managing your ad preferences in your
                Facebook, Instagram, TikTok, and Google account settings. You
                can also contact us to ask us to delete your information.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">
                Data Retention
              </h2>
              <p className="leading-relaxed">
                We retain your information for as long as your account is active
                or as needed to provide you services. If you cancel your
                subscription, we will retain your data for a reasonable period
                to comply with legal obligations and resolve disputes. You may
                request deletion of your data at any time by contacting us.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">
                Data Security
              </h2>
              <p className="leading-relaxed">
                We implement appropriate technical and organizational measures
                to protect your personal information. However, no method of
                transmission over the Internet or electronic storage is
                completely secure, and we cannot guarantee absolute security.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">Your Rights</h2>
              <p className="leading-relaxed mb-4">
                Depending on your location, you may have certain rights
                regarding your personal information, including:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Access to your personal data</li>
                <li>Correction of inaccurate data</li>
                <li>Deletion of your data</li>
                <li>Data portability</li>
                <li>Opting out of marketing communications</li>
              </ul>
              <p className="leading-relaxed mt-4">
                To exercise any of these rights, please contact us using the
                information below.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">
                Children&apos;s Privacy
              </h2>
              <p className="leading-relaxed">
                Our service is not intended for individuals under the age of 18.
                We do not knowingly collect personal information from children.
                If you believe we have collected information from a child,
                please contact us immediately.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">
                Changes to This Policy
              </h2>
              <p className="leading-relaxed">
                We may update this Privacy Policy from time to time. We will
                notify you of any material changes by posting the new Privacy
                Policy on this page and updating the &quot;Last updated&quot;
                date.
              </p>
            </section>

            <section>
              <h2 className="font-serif text-2xl text-ink mb-4">Contact Us</h2>
              <p className="leading-relaxed">
                If you have any questions about this Privacy Policy or our data
                practices, please contact us at:
              </p>
              <div className="leading-relaxed mt-4">
                <p>
                  <strong>Email:</strong> privacy@entiremind.com
                </p>
                <p className="mt-2 font-medium">Entiremind</p>
                <p>819 Pacific Avenue</p>
                <p>Alameda, California 94501</p>
                <p>United States</p>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
