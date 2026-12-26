"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { analytics, type PlanId } from "@/lib/analytics";

const STORAGE_KEY = "em_purchase_tracked";

interface PurchaseTrackerProps {
  plan: string;
  stripeSubscriptionId: string | null;
}

/**
 * Fires the purchase event when the user returns from Stripe Checkout with
 * ?success=true, then strips the query param so refreshes and bookmarks
 * can't re-fire it. A sessionStorage guard covers back-navigation before
 * the replace lands. Must be mounted inside <Suspense> (useSearchParams).
 */
export function PurchaseTracker({
  plan,
  stripeSubscriptionId,
}: PurchaseTrackerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const success = searchParams.get("success") === "true";
  const checkoutSessionId = searchParams.get("session_id");

  useEffect(() => {
    if (!success) return;
    if (!sessionStorage.getItem(STORAGE_KEY)) {
      sessionStorage.setItem(STORAGE_KEY, "1");
      // The Checkout Session id (from success_url) is the id the Stripe
      // webhook reports to Meta's Conversions API, so the two copies of this
      // purchase dedupe. Older links lack it: fall back to the subscription
      // id, which may be missing if the webhook hasn't landed yet.
      const transactionId =
        checkoutSessionId || stripeSubscriptionId || `purchase_${Date.now()}`;
      const purchasedPlan: PlanId = plan === "yearly" ? "yearly" : "monthly";
      analytics.purchase(purchasedPlan, transactionId);
    }
    router.replace("/dashboard/settings");
  }, [success, checkoutSessionId, plan, stripeSubscriptionId, router]);

  return null;
}
