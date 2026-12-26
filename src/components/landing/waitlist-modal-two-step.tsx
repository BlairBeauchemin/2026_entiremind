"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import {
  formatPhoneInput,
  cleanPhoneNumber,
  isValidUSPhone,
} from "@/lib/utils/phone";
import { analytics, newEventId } from "@/lib/analytics";

const SMS_CONSENT_LANGUAGE =
  "I agree to receive recurring automated SMS messages from Entiremind (up to 2 msgs/day depending on engagement). Msg & data rates may apply. Reply HELP for help or STOP to cancel. Consent not required for purchase.";

interface WaitlistModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WaitlistModal({ isOpen, onClose }: WaitlistModalProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [termsConsent, setTermsConsent] = useState(false);
  const [smsConsent, setSmsConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      return () => document.removeEventListener("keydown", handleEscape);
    }
  }, [isOpen]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [isOpen]);

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Please enter your name");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email");
      return;
    }

    setStep(2);
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidUSPhone(phone)) {
      setError("Please enter a valid 10-digit phone number");
      return;
    }

    if (!termsConsent) {
      setError("Please agree to the Terms of Service and Privacy Policy");
      return;
    }

    if (!smsConsent) {
      setError("Please agree to receive SMS messages");
      return;
    }

    setIsSubmitting(true);

    try {
      // One id for this signup: sent to the API (Conversions API) and with
      // the dataLayer event (Meta Pixel), so Meta counts it once.
      const eventId = newEventId();
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          name,
          email,
          phone: cleanPhoneNumber(phone),
          smsConsent,
          smsConsentLanguage: SMS_CONSENT_LANGUAGE,
          // Share attribution (?src=share-{archetype}); server validates.
          source: new URLSearchParams(window.location.search).get("src"),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Something went wrong");
      }

      analytics.generateLead({
        event_id: eventId,
        lead_source: "waitlist_modal",
        modal_version: "two_step",
      });
      router.push("/thank-you");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setStep(1);
    setName("");
    setEmail("");
    setPhone("");
    setTermsConsent(false);
    setSmsConsent(false);
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/60 z-50"
          />

          {/* Modal */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="waitlist-modal-title"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md"
          >
            <div className="bg-surface rounded-sm p-8 mx-4">
              {/* Close button */}
              <button
                onClick={handleClose}
                className="absolute top-6 right-6 text-muted hover:text-cobalt transition-colors"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>

              {/* Progress dots */}
              <div className="flex justify-center gap-2 mb-6">
                <div
                  className={`w-2 h-2 rounded-full transition-colors ${
                    step >= 1 ? "bg-cobalt" : "bg-rule"
                  }`}
                />
                <div
                  className={`w-2 h-2 rounded-full transition-colors ${
                    step >= 2 ? "bg-cobalt" : "bg-rule"
                  }`}
                />
              </div>

              <AnimatePresence mode="wait">
                {step === 1 ? (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                  >
                    <h2
                      id="waitlist-modal-title"
                      className="font-serif text-2xl text-ink text-center mb-2"
                    >
                      Join waitlist
                    </h2>
                    <p className="text-sm text-muted text-center mb-6">
                      Be the first to experience Entiremind via SMS.
                    </p>

                    <form onSubmit={handleStep1Submit} className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-ink mb-2 ml-1 uppercase tracking-wider">
                          Name
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your name"
                          className="input-autofill-fix w-full px-4 py-3 bg-linen border border-rule rounded-sm focus:outline-none focus:ring-2 focus:ring-cobalt focus:border-cobalt text-ink placeholder-muted transition-all font-sans"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-ink mb-2 ml-1 uppercase tracking-wider">
                          Email
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="input-autofill-fix w-full px-4 py-3 bg-linen border border-rule rounded-sm focus:outline-none focus:ring-2 focus:ring-cobalt focus:border-cobalt text-ink placeholder-muted transition-all font-sans"
                          required
                        />
                      </div>

                      {error && (
                        <p className="text-sm text-destructive text-center">
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        className="w-full bg-cobalt text-linen py-3.5 rounded-sm font-medium hover:bg-cobalt-deep transition-all duration-300 font-sans"
                      >
                        Continue
                      </button>
                    </form>
                  </motion.div>
                ) : (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.2 }}
                  >
                    <h2
                      id="waitlist-modal-title"
                      className="font-serif text-2xl text-ink text-center mb-2"
                    >
                      Almost there
                    </h2>
                    <p className="text-sm text-muted text-center mb-6">
                      Enter your phone number to receive Entiremind SMS
                      messages.
                    </p>

                    <form onSubmit={handleStep2Submit}>
                      <div className="mb-5">
                        <label className="block text-xs font-medium text-ink mb-2 ml-1 uppercase tracking-wider">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) =>
                            setPhone(formatPhoneInput(e.target.value))
                          }
                          placeholder="(555) 000-0000"
                          className="input-autofill-fix w-full px-4 py-3 bg-linen border border-rule rounded-sm focus:outline-none focus:ring-2 focus:ring-cobalt focus:border-cobalt text-ink placeholder-muted transition-all font-sans"
                          required
                        />
                      </div>

                      {/* Terms checkbox */}
                      <label className="flex items-start gap-3 cursor-pointer mb-4">
                        <input
                          type="checkbox"
                          checked={termsConsent}
                          onChange={(e) => setTermsConsent(e.target.checked)}
                          className="mt-1 w-4 h-4 rounded border-rule text-ink focus:ring-cobalt"
                          required
                        />
                        <span className="text-xs text-muted leading-relaxed">
                          I agree to the{" "}
                          <Link
                            href="/terms"
                            className="underline hover:text-cobalt"
                            target="_blank"
                          >
                            Terms of Service
                          </Link>{" "}
                          and{" "}
                          <Link
                            href="/privacy"
                            className="underline hover:text-cobalt"
                            target="_blank"
                          >
                            Privacy Policy
                          </Link>
                          .
                        </span>
                      </label>

                      {/* SMS consent - two-part layout */}
                      <div className="mb-1">
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={smsConsent}
                            onChange={(e) => setSmsConsent(e.target.checked)}
                            className="mt-1 w-4 h-4 rounded border-rule text-ink focus:ring-cobalt"
                            required
                          />
                          <span className="text-xs text-muted leading-relaxed">
                            I agree to receive recurring automated SMS messages
                            from Entiremind (up to 2 msgs/day depending on
                            engagement).
                          </span>
                        </label>
                        <p className="text-[10px] text-muted leading-relaxed mt-1.5 ml-7 max-w-[280px]">
                          Msg &amp; data rates may apply. Reply HELP for help or
                          STOP to cancel. Consent not required for purchase.
                          View{" "}
                          <Link
                            href="/terms"
                            className="underline hover:text-cobalt"
                            target="_blank"
                          >
                            Terms
                          </Link>
                          ,{" "}
                          <Link
                            href="/privacy"
                            className="underline hover:text-cobalt"
                            target="_blank"
                          >
                            Privacy Policy
                          </Link>
                          , and{" "}
                          <Link
                            href="/sms-policy"
                            className="underline hover:text-cobalt"
                            target="_blank"
                          >
                            SMS Policy
                          </Link>
                          .
                        </p>
                      </div>

                      {error && (
                        <p className="text-sm text-destructive text-center mt-4">
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-cobalt text-linen py-3.5 rounded-sm font-medium hover:bg-cobalt-deep transition-all duration-300 font-sans disabled:opacity-50 mt-6"
                      >
                        {isSubmitting ? "Submitting..." : "Reserve My Spot"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="w-full text-sm text-muted hover:text-cobalt transition-colors mt-3"
                      >
                        Back
                      </button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
