# GTM Setup Guide — Paid Acquisition Tracking

How to configure the Google Tag Manager container so GA4, Google Ads, Meta
(Facebook/Instagram), and TikTok all track the Entiremind conversion funnel.

**The code side is already done.** The app loads GTM from the
`NEXT_PUBLIC_GTM_ID` env var and pushes typed dataLayer events at every
funnel step (see `src/lib/analytics.ts`). Everything in this guide happens in
the **GTM web UI** (tagmanager.google.com) — no deploys needed to add or
change pixels.

---

## 1. IDs you need (placeholders until you have real ones)

| What | Looks like | Where to get it | Where it goes |
|---|---|---|---|
| GTM container | `GTM-XXXXXXX` | tagmanager.google.com → create container (Web) | `NEXT_PUBLIC_GTM_ID` env var (code — the only ID in code) |
| GA4 Measurement ID | `G-XXXXXXXXXX` | analytics.google.com → Admin → Data Streams → Web | GTM: Google Tag |
| Google Ads Conversion ID | `AW-XXXXXXXXX` | ads.google.com → Goals → Conversions → new conversion action | GTM: conversion + remarketing tags |
| Google Ads conversion labels | one per conversion action | shown when you create each conversion action | GTM: each Ads conversion tag |
| Meta Pixel ID | `XXXXXXXXXXXXXXX` (15–16 digits) | business.facebook.com → Events Manager → Data Sources | GTM: Custom HTML tags **and** `META_PIXEL_ID` (Vercel, for the Conversions API) |
| Meta Conversions API token | long secret | Events Manager → dataset → Settings → Conversions API → Generate access token | `META_CAPI_ACCESS_TOKEN` (Vercel only — never in code or chat) |
| Meta test event code | `TEST12345` | Events Manager → Test Events → Server | `META_CAPI_TEST_EVENT_CODE` (Vercel **Preview** only) |
| TikTok Pixel ID | `XXXXXXXXXXXXXXXXXX` | TikTok Ads Manager → Tools → Events → Web | GTM: inside the base code **and** `TIKTOK_PIXEL_ID` (Vercel, for the Events API) |
| TikTok Events API token | long secret | the pixel → Settings → Events API → Generate access token | `TIKTOK_EVENTS_API_TOKEN` (Vercel only — never in code or chat) |
| TikTok test event code | `TEST12345` | the pixel → Test Events | `TIKTOK_EVENTS_TEST_CODE` (Vercel **Preview** only) |

### Env var setup

```bash
# .env.local
NEXT_PUBLIC_GTM_ID=GTM-XXXXXXX
```

Also set it in the Vercel dashboard (Project → Settings → Environment
Variables) for **Production and Preview**, then redeploy. When the var is
unset, GTM does not load at all — keep it unset locally unless you're testing
tags.

---

## 2. Events the site sends (already live in code)

| dataLayer event | Fires when | Parameters |
|---|---|---|
| `lead_form_open` | Landing CTA opens a waitlist pop-up (or, on the email-first "form" page, scrolls to an on-page form) | `cta_location` (nav / hero / benefits / intro / bottom_cta) |
| `lead_form_start` | Email-first pages only: first focus in the name + email form | `form_location` (the on-page spot, or the ask that opened the pop-up), `modal_version` (inline / email_modal) |
| `generate_lead` | Waitlist form submitted OK (then user lands on `/thank-you`; email-first signups land on `/thank-you?via=email`) | `lead_source` (`waitlist_modal` / `waitlist_inline` / `waitlist_email_modal`), `modal_version` (single / two_step / inline / email_modal), `form_location` (email-first only), `currency`, `value: 0` |
| `sign_up` | First visit to `/onboarding` after auth (once per session) | `method` |
| `onboarding_complete` | Onboarding finished, welcome SMS queued | — |
| `begin_checkout` | Upgrade clicked, redirecting to Stripe | `currency`, `value`, `items[]` |
| `purchase` | Back from Stripe with `?success=true` (deduped: fires once, URL param stripped) | `transaction_id`, `currency`, `value`, `items[]` |

Purchase values are the placeholder prices in `src/lib/analytics.ts`
(`PLAN_VALUES`) — **update those when pricing is final.**

---

## 3. GTM Variables to create

**Data Layer Variables** (Variables → New → Data Layer Variable), named
exactly after the key: `event_id`, `value`, `currency`, `transaction_id`,
`items`, `cta_location`, `form_location`, `lead_source`, `modal_version`,
`method`. Plus `item_id`, whose key is `items.0.item_id`.

**Constants** (Variables → New → Constant) so you paste each platform ID
once: `GA4 Measurement ID`, `Ads Conversion ID`, `Meta Pixel ID`. (TikTok's
base code already contains its pixel ID.)

---

## 4. Triggers to create

**Custom Event triggers** (Triggers → New → Custom Event), event name must
match exactly: `lead_form_open`, `generate_lead`, `sign_up`,
`onboarding_complete`, `begin_checkout`, `purchase`.

**History Change trigger** (built-in type), filtered to History Source matches
RegEx `^(pushState|popstate)$`: page views on soft navigations, for the **Meta**
base tag only. GA4 and TikTok count soft navigations by themselves.

**Optional — Page View trigger on `/thank-you`** (Page Path equals
`/thank-you`): a URL-based alternative for the lead conversion. ⚠️ Per
platform, use **either** the `generate_lead` event trigger **or** the
`/thank-you` page trigger — never both, or you'll double-count leads.
Recommended: event-based.

---

## 5. Tags per platform

### Google Analytics 4
1. **Google Tag** (tag type: Google Tag), Tag ID = `{{GA4 Measurement ID}}`.
   Trigger: **Initialization – All Pages** only. GA4's Enhanced Measurement
   ("Page changes based on browser history events", on by default) counts the
   soft navigations, so do **not** add the History Change trigger here: the two
   together double-count.
2. **GA4 – Funnel events** (tag type: Google Analytics: GA4 Event), one tag for
   all of them. Measurement ID = `{{GA4 Measurement ID}}`, Event Name =
   `{{Event}}` (built-in variable). Trigger `CE – GA4 funnel`: Custom Event,
   "Use regex matching" on:
   ```
   ^(lead_form_open|lead_form_start|generate_lead|sign_up|onboarding_complete|begin_checkout|purchase|quiz_start|quiz_partial_reveal|quiz_gate_submit|quiz_complete)$
   ```
   Event parameters, each mapped to the variable of the same name: `value`,
   `currency`, `transaction_id`, `items`, `lead_source`, `modal_version`,
   `form_location`, `cta_location`, `method`. (Leave "Send Ecommerce data" off:
   it reads an `ecommerce` object we don't push.)
3. In GA4 itself: in the web stream's Enhanced Measurement turn **Form
   interactions** off (it guesses at forms; `generate_lead` is the real one),
   and leave **user-provided data collection** off. After the first
   `generate_lead` arrives, mark it as a key event (`purchase` already is one).

### Google Ads
1. **Conversion Linker** tag, trigger: All Pages (stores the ad click id).
2. **Conversion tags** (Google Ads Conversion Tracking), Conversion ID =
   `{{Ads Conversion ID}}`, one per conversion action:

   | Conversion action | Category | Count | Trigger | Value | Transaction ID |
   |---|---|---|---|---|---|
   | Waitlist Lead | Submit lead form | One | `CE – generate_lead` | none | `{{event_id}}` |
   | Purchase | Purchase | Every | `CE – purchase` | `{{value}}`, `{{currency}}` | `{{transaction_id}}` |

   Create the actions with the **manual / Google Tag Manager** option, not from
   a URL or a page-load rule. Leave **enhanced conversions** off: it reads
   contact details off the page, and the privacy policy says Google gets
   website usage data only.
3. If GA4 is linked to Google Ads, don't also import GA4's `generate_lead` or
   `purchase` as primary conversions: each lead would count twice.
4. Later, for audiences: a **Remarketing** tag on All Pages.

### Meta (Facebook/Instagram) Pixel
Built by hand on our own events. **Skip** Meta's automatic setup, "Meta Ads
Data Advisor", the GTM partner integration and automatic events: they guess
at conversions and want access to the container.

GTM has no native Meta template, so use **Custom HTML** tags:
1. **Meta – Base + PageView**: Meta's standard snippet, with the init
   guarded so it runs once even though the tag fires again on soft
   navigations:
   ```html
   <script>
   !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
   n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
   n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
   t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
   document,'script','https://connect.facebook.net/en_US/fbevents.js');
   if (!window.__emFbqInit) { fbq('init', '{{Meta Pixel ID}}'); window.__emFbqInit = true; }
   fbq('track', 'PageView');
   </script>
   ```
   Triggers: All Pages + History Change. Tested on the live site (December 27,
   2026): each soft navigation sends exactly one PageView. Do **not** add
   `fbq.disablePushState = true`: in the same test it stopped soft-navigation
   PageViews altogether.
2. **Event tags** (each on its Custom Event trigger; no Tag Sequencing, which
   would fire the base tag again and add a PageView):
   - `generate_lead` → `fbq('track', 'Lead', {}, {eventID: '{{event_id}}'});`
   - `purchase` → `fbq('track', 'Purchase', {value: {{value}}, currency: '{{currency}}'}, {eventID: '{{transaction_id}}'});`
   - At launch, also: `sign_up` → `CompleteRegistration`, `begin_checkout`
     → `InitiateCheckout` with value and currency.

**Automatic Advanced Matching** stays **on** (founder's call, December 2026),
with Email and First and last name enabled (the privacy policy names both). Phone must
stay off: several forms have a phone field, and the privacy policy promises
phone numbers are never shared.

**Deduplication with the Conversions API.** The server reports the same
conversions from `src/lib/meta/capi.ts` (no-op until `META_PIXEL_ID` and
`META_CAPI_ACCESS_TOKEN` are set):

| Meta event | Server sends it from | Shared `event_id` |
|---|---|---|
| `Lead` | `/api/leads` and `/api/quiz/lead`, after the lead saves | a UUID the form makes (`newEventId()`) and sends both to the API and as `event_id` on `generate_lead` |
| `StartTrial` | `completeFullOnboarding`, first time only | `start_trial_{user id}` (server only — no browser tag) |
| `Purchase` | Stripe webhook `checkout.session.completed`, with Stripe's real `amount_total` and currency | the Checkout Session id: `success_url` carries `session_id`, and `PurchaseTracker` uses it as `transaction_id` |

The browser sends `_fbp` / `_fbc`, IP and user agent with each request; for
Purchase they ride on the Checkout Session's metadata to the webhook.
When the `_fbc` cookie is missing, the server builds it from the `fbclid` in the
page URL. Email addresses, names and our user id are SHA-256 hashed before they leave. **Phone numbers are never sent to Meta**: the privacy policy's SMS section (the Twilio A2P wording) promises no mobile information is shared for marketing.

### TikTok Pixel
**Custom HTML** tags, built by hand like Meta's. In TikTok Events Manager
choose the manual setup, not the GTM partner integration or the event builder.
Under the pixel's settings turn automatic events off. Turn **Automatic Advanced
Matching** on only if phone number can be left out; our server sends the hashed
email either way.

1. **TikTok – Base**: paste the base code exactly as Events Manager gives it
   (it already contains the pixel ID, `ttq.load` and `ttq.page()`), then add
   this below it, so the ad's click id survives until a later trial or purchase:
   ```html
   <script>
   (function () {
     var m = location.search.match(/[?&]ttclid=([^&]+)/);
     if (m) document.cookie = 'ttclid=' + m[1] + '; path=/; max-age=2592000; SameSite=Lax; Secure';
   })();
   </script>
   ```
   Trigger: **All Pages only**. TikTok's pixel reports soft navigations by
   itself, so the History Change trigger would double-count.
   Set it to fire **once per page**.
2. **Event tags** (no Tag Sequencing, as with Meta):
   - `CE – generate_lead` →
     `<script>ttq.track('Lead', {}, {event_id: '{{event_id}}'});</script>`
   - `CE – purchase` →
     `<script>ttq.track('Purchase', {content_type: 'product', contents: [{content_id: '{{item_id}}', quantity: 1}], value: {{value}}, currency: '{{currency}}'}, {event_id: '{{transaction_id}}'});</script>`
     (`item_id` is a Data Layer Variable for the key `items.0.item_id`)
   - At launch, also: `sign_up` → `CompleteRegistration`, `begin_checkout` →
     `InitiateCheckout`.

   `Lead` and `Purchase` are TikTok's current names for what used to be
   `SubmitForm` and `CompletePayment`. The browser and the server must use the
   same name, or TikTok can't deduplicate.

**Deduplication with the Events API.** `src/lib/tiktok/events-api.ts` sends
`Lead`, `StartTrial` and `Purchase` from the same places, with the same
`event_id`s, as the Meta table above (no-op until `TIKTOK_PIXEL_ID` and
`TIKTOK_EVENTS_API_TOKEN` are set). It adds the `_ttp` and `ttclid` cookies, IP
and user agent; for Purchase they ride on the Checkout Session's metadata.
Email and our user id are SHA-256 hashed; phone numbers are never sent.

---

## 6. Validation checklist

1. **GTM Preview** (Tag Assistant): connect to the site, then walk the
   funnel and confirm each event appears with its parameters and the right
   tags fire:
   - Load landing page → container + All Pages tags
   - Navigate between pages → History Change page_views
   - Open waitlist modal → `lead_form_open`
   - Submit waitlist → `generate_lead`, then `/thank-you` loads
   - Sign in and land on `/onboarding` → `sign_up`
   - Finish onboarding → `onboarding_complete`
   - Click Upgrade → `begin_checkout`
   - Return to `/dashboard/settings?success=true` → `purchase` fires
     **once**, the URL param disappears, and a refresh does **not** re-fire it
2. **GA4 DebugView** (Admin → DebugView) shows the mapped events live.
3. **Meta Pixel Helper** browser extension + Events Manager → Test Events.
4. **TikTok Pixel Helper** browser extension + Events Manager → Test Events:
   one `Pageview` per page, and a `Lead` from browser and server that dedupes.
5. Publish the GTM container (Submit → Publish) — Preview mode changes are
   not live until published.

---

## 7. Future work (deliberately not done yet)

- **Consent Mode v2 + cookie banner** — REQUIRED before running any EU/UK
  traffic. Currently GTM loads unconditionally (US-only traffic assumption).
- **Real plan prices** in `PLAN_VALUES` (`src/lib/analytics.ts`) — currently
  placeholder $29 / $199.
- ~~**True transaction ID**~~: done — `success_url` carries
  `session_id={CHECKOUT_SESSION_ID}` and `PurchaseTracker` uses it.
- ~~**Server-side events**~~: Meta Conversions API and TikTok Events API are
  both done (see their sections).
- **Server-side GTM** if volume ever justifies it.
