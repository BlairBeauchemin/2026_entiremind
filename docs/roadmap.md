# Roadmap

Planning notes, moved out of `CLAUDE.md` in December 2026 (CLAUDE.md now holds only rules
and gotchas). This is the founder's November 2026 ordering and may be out of date — the
founder sets priorities per task.


Now: design tweaks to the landing page (`claude/landing-design-tweaks`).

1. **Ad tracking.** GTM is live (`GTM-WBJQRSNT`); remaining work is inside GTM plus our
   server. Decided, Meta first: browser Pixel via **hand-built** GTM Custom HTML tags
   mapped to our dataLayer events (`generate_lead`→`Lead`, `sign_up`→
   `CompleteRegistration`, `begin_checkout`→`InitiateCheckout`, `purchase`→`Purchase`) —
   no Meta auto-setup or automatic events. **Conversions API from our own server** (not
   GTM, not Stape/CAPI Gateway): `Lead` on `/api/leads`, `StartTrial` on onboarding
   complete, `Purchase` from the Stripe webhook with `event_id` = Checkout Session id.
   Capture `_fbp`/`_fbc`/`fbclid` at signup. Token in a Vercel env var only. Later:
   `Engaged` event, predicted LTV, value-based lookalikes. Guide:
   `docs/marketing/gtm-setup.md`.
   **Built (branch `claude/meta-tracking`):** `src/lib/meta/capi.ts` sends `Lead`
   (`/api/leads`, `/api/quiz/lead`), `StartTrial` (`completeFullOnboarding`, first time
   only) and `Purchase` (Stripe webhook, real `amount_total`). No-op until
   `META_PIXEL_ID` and `META_CAPI_ACCESS_TOKEN` are set in Vercel. GTM tags in progress;
   publish the container only after the branch is on `main`.
   **Status, December 26, 2026:** Meta is live. TikTok's server side is built the same way
   (`src/lib/tiktok/events-api.ts`; no-op until `TIKTOK_PIXEL_ID` and
   `TIKTOK_EVENTS_API_TOKEN` are set). Left: the GA4, Google Ads and TikTok tags in GTM.
2. **Before sending any traffic to the page: update the confirmation email.** The first
   version (`src/lib/email-campaigns/waitlist-confirmation.ts`) went live in December 2026
   as a placeholder the founder is fine with for now. Rewrite it once the brand voice is
   agreed. Still to build: the invitation email. The weekly email needs a postal address
   (`EMAIL_POSTAL_ADDRESS`, not a home address), and the contact sync is switched off.
3. **Make ads** — `/lp/form`, `/lp/modal`, `/lp/phone-first` are ready as destinations,
   once item 2 is done.
   Paid launches stay founder-gated.
4. **Privacy policy** — "Data Sharing" must name the AI processor (the FAQ says replies
   are read by AI) and reflect the email-first waitlist.
5. **Members set how often texts arrive (launch requirement).** The FAQ already promises
   "from a few a week up to one a day". Needed: a frequency choice in onboarding and
   settings, `daily-send` skipping off-days, and silence detection / the reconnect arc
   not counting an off-day as silence.

Open founder decisions: whether the waitlist ever asks for a phone again (and the
thank-you line "We'll text you when it's your turn"); the FAQ's price promise ("less than
a couple of fancy coffees", 10-day trial) must be rechecked once the price is set.
