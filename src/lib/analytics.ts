/**
 * Typed dataLayer event layer for Google Tag Manager.
 *
 * All marketing pixels (GA4, Google Ads, Meta, TikTok) are configured inside
 * the GTM container and triggered off these events — see
 * docs/marketing/gtm-setup.md for the container configuration guide.
 *
 * Event names follow GA4 recommended events (generate_lead, sign_up,
 * begin_checkout, purchase) so mapping to each ad platform in GTM is trivial.
 *
 * Call sites are client components only. When NEXT_PUBLIC_GTM_ID is unset,
 * GTM never loads and these pushes accumulate harmlessly in the dataLayer.
 *
 * NOTE: both waitlist modal variants (waitlist-modal-single.tsx and
 * waitlist-modal-two-step.tsx) must fire generateLead — keep any future
 * variant in sync.
 */

type DataLayerObject = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: DataLayerObject[];
  }
}

export type PlanId = "monthly" | "yearly";

// PLACEHOLDER prices — update when real pricing is final. Used only for ad
// platform conversion values; Stripe remains the source of truth for billing.
const PLAN_VALUES: Record<PlanId, number> = { monthly: 29, yearly: 199 };
const CURRENCY = "USD";

function planItems(plan: PlanId) {
  return [
    {
      item_id: `entiremind_${plan}`,
      item_name: `Entiremind ${plan === "monthly" ? "Monthly" : "Yearly"}`,
      price: PLAN_VALUES[plan],
      quantity: 1,
    },
  ];
}

export function trackEvent(event: string, params: DataLayerObject = {}) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}

/**
 * A fresh id for one conversion. The browser sends it with the dataLayer
 * event (the Meta and TikTok pixel tags in GTM pass it on) and to our API,
 * which reports the same conversion to both platforms' server APIs with the
 * same id, so each counts it once.
 */
export function newEventId(): string {
  return crypto.randomUUID();
}

export type CtaLocation = "nav" | "hero" | "benefits" | "intro" | "bottom_cta";
/**
 * Which signup UI produced the event: the SMS-consent modals ("single",
 * "two_step"), the email-only form on the page ("inline"), or the email-only
 * pop-up ("email_modal").
 */
export type ModalVersion = "single" | "two_step" | "inline" | "email_modal";
/** Where the email-only form was: on the page, or the ask that opened it. */
export type FormLocation = CtaLocation;

export const analytics = {
  /**
   * A landing-page CTA asked for the waitlist form: it opened the modal or,
   * on the email-first page, scrolled to an on-page form.
   */
  leadFormOpen(ctaLocation: CtaLocation) {
    trackEvent("lead_form_open", { cta_location: ctaLocation });
  },

  /** Someone first focused a field of an email-only waitlist form. */
  leadFormStart(
    formLocation: FormLocation,
    modalVersion: "inline" | "email_modal",
  ) {
    trackEvent("lead_form_start", {
      form_location: formLocation,
      modal_version: modalVersion,
    });
  },

  /**
   * Waitlist form submitted successfully (lead saved). `event_id` is the id
   * the form also sent to /api/leads (see newEventId).
   */
  generateLead(params: {
    event_id: string;
    lead_source: string;
    modal_version: ModalVersion;
    form_location?: FormLocation;
  }) {
    trackEvent("generate_lead", { currency: CURRENCY, value: 0, ...params });
  },

  /** User arrived authenticated (proxy: first /onboarding visit per session). */
  signUp(method: string = "magic_link") {
    trackEvent("sign_up", { method });
  },

  /** Onboarding completed — welcome SMS on its way. */
  onboardingComplete() {
    trackEvent("onboarding_complete", {});
  },

  /** User clicked upgrade and is being sent to Stripe Checkout. */
  beginCheckout(plan: PlanId) {
    trackEvent("begin_checkout", {
      currency: CURRENCY,
      value: PLAN_VALUES[plan],
      items: planItems(plan),
    });
  },

  /** Returned from Stripe Checkout with a completed payment. */
  purchase(plan: PlanId, transactionId: string) {
    trackEvent("purchase", {
      transaction_id: transactionId,
      currency: CURRENCY,
      value: PLAN_VALUES[plan],
      items: planItems(plan),
    });
  },

  // --- Public quiz funnel (/quiz) ---

  /** First question of the public quiz rendered. */
  quizStart() {
    trackEvent("quiz_start", {});
  },

  /** A quiz step was answered (step id, 1-based position). */
  quizStep(step: string, position: number) {
    trackEvent("quiz_step", { step, position });
  },

  /** Partial reveal shown (archetype name + hook, pre-gate). */
  quizPartialReveal(archetype: string) {
    trackEvent("quiz_partial_reveal", { archetype });
  },

  /**
   * Email gate submitted successfully — this IS the lead conversion, so it
   * also fires GA4 generate_lead (same event the waitlist modals use).
   */
  quizGateSubmit(archetype: string, withPhone: boolean, eventId: string) {
    trackEvent("quiz_gate_submit", { archetype, with_phone: withPhone });
    trackEvent("generate_lead", {
      event_id: eventId,
      currency: CURRENCY,
      value: 0,
      lead_source: "quiz",
      archetype,
    });
  },

  /** Full reading rendered post-gate. */
  quizComplete(archetype: string) {
    trackEvent("quiz_complete", { archetype });
  },

  /** Share button used on the full reveal. */
  quizShareClick(archetype: string) {
    trackEvent("quiz_share_click", { archetype });
  },
};
