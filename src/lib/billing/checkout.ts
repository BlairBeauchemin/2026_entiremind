import { stripe, getPriceId, type PlanType } from "../stripe";
import { createServiceRoleClient } from "../supabase";
import type { MetaContext } from "../meta/capi";
import type { TikTokContext } from "../tiktok/events-api";

/**
 * Shared Stripe Checkout session creation — used by the authenticated
 * dashboard route (/api/checkout) and the tokenized SMS upgrade path
 * (/api/upgrade-checkout). One implementation so customer reuse and
 * webhook metadata can never drift between the two.
 */
export async function createCheckoutSessionForUser(params: {
  userId: string;
  email: string | null;
  plan: PlanType;
  origin: string;
  /** Attribution recorded in session metadata (e.g. "sms-upgrade-link"). */
  source?: string;
  successUrl?: string;
  cancelUrl?: string;
  /**
   * The buyer's Meta cookies, IP and user agent. Stored on the session so the
   * Stripe webhook, which has no browser, can attach them to the Purchase it
   * reports to Meta's Conversions API.
   */
  metaContext?: MetaContext;
  /** The same for TikTok's Events API. */
  tiktokContext?: TikTokContext;
}): Promise<{ url: string | null }> {
  const {
    userId,
    email,
    plan,
    origin,
    source,
    successUrl,
    cancelUrl,
    metaContext,
    tiktokContext,
  } = params;

  const priceId = getPriceId(plan);
  if (!priceId) {
    throw new Error(`Price ID not configured for plan: ${plan}`);
  }

  const serviceClient = createServiceRoleClient();

  const { data: subscription, error: subError } = await serviceClient
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", userId)
    .single();

  if (subError && subError.code !== "PGRST116") {
    // PGRST116 = not found
    throw new Error(`Failed to fetch subscription: ${subError.message}`);
  }

  let stripeCustomerId = subscription?.stripe_customer_id;

  if (!stripeCustomerId) {
    const customer = await stripe.customers.create({
      email: email ?? undefined,
      metadata: { supabase_user_id: userId },
    });
    stripeCustomerId = customer.id;

    const { error: updateError } = await serviceClient
      .from("subscriptions")
      .update({ stripe_customer_id: stripeCustomerId })
      .eq("user_id", userId);

    if (updateError) {
      console.error("Error updating stripe_customer_id:", updateError);
      // Continue anyway - we can still create the checkout session
    }
  }

  const session = await stripe.checkout.sessions.create({
    customer: stripeCustomerId,
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: priceId, quantity: 1 }],
    // session_id lets the browser's purchase event use the same id the
    // webhook reports to Meta (Stripe fills in the placeholder).
    success_url:
      successUrl ??
      `${origin}/dashboard/settings?success=true&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: cancelUrl ?? `${origin}/dashboard/settings?canceled=true`,
    metadata: {
      supabase_user_id: userId,
      plan,
      ...(source ? { source } : {}),
      ...metaMetadata(metaContext),
      ...tiktokMetadata(tiktokContext),
    },
  });

  return { url: session.url };
}

/** Stripe metadata values are strings of at most 500 characters. */
function metaMetadata(context?: MetaContext): Record<string, string> {
  if (!context) return {};
  const out: Record<string, string> = {};
  if (context.fbp) out.meta_fbp = context.fbp.slice(0, 500);
  if (context.fbc) out.meta_fbc = context.fbc.slice(0, 500);
  if (context.ip) out.meta_ip = context.ip.slice(0, 500);
  if (context.userAgent) out.meta_ua = context.userAgent.slice(0, 500);
  return out;
}

/** The buyer's Meta context back out of the session metadata. */
export function metaContextFromMetadata(
  metadata: Record<string, string> | null | undefined,
): MetaContext {
  return {
    fbp: metadata?.meta_fbp || undefined,
    fbc: metadata?.meta_fbc || undefined,
    ip: metadata?.meta_ip || undefined,
    userAgent: metadata?.meta_ua || undefined,
  };
}

/**
 * TikTok's ids only: the IP and user agent are already stored under meta_*.
 * An id too long for Stripe is left out, since half an id matches nothing.
 */
function tiktokMetadata(context?: TikTokContext): Record<string, string> {
  const out: Record<string, string> = {};
  if (context?.ttp && context.ttp.length <= 500) out.tt_ttp = context.ttp;
  if (context?.ttclid && context.ttclid.length <= 500)
    out.tt_ttclid = context.ttclid;
  return out;
}

/** The buyer's TikTok context back out of the session metadata. */
export function tiktokContextFromMetadata(
  metadata: Record<string, string> | null | undefined,
): TikTokContext {
  return {
    ttp: metadata?.tt_ttp || undefined,
    ttclid: metadata?.tt_ttclid || undefined,
    ip: metadata?.meta_ip || undefined,
    userAgent: metadata?.meta_ua || undefined,
  };
}
