# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Entiremind is a **lightly magical, SMS-based manifestation system** that helps users align their thoughts, intentions, and actions to manifest their goals.

The competitive advantage is **learning velocity**, not features. The system operates as a real-time behavioral learning loop that improves through user interaction.

### Core Philosophy

**Action → Signal → Learning → Adjustment → Action**

- Messages ship quickly
- Replies and silence are signals
- Prompts evolve weekly
- Founder judgment compounds early — as *taste applied to outputs*, not as a queue in the
  request path. See the operating stance below.

### Operating stance: the system runs itself

**Default: no human in the loop.** The goal is automation and scalability. If a feature
requires the founder to approve each instance before it reaches a user, that is a bug in
the feature, not a safety measure. Review happens *after* the fact, against outcomes —
per-technique reply rate, per-mode reply rate, the drift log — and the lever is a config
knob, not an approval click.

Exactly four gates remain, and each one exists for a reason that is not preference:

| Gate | Why it stays | Enforced at |
|---|---|---|
| **Paid ad launches** | Unattended ad spend against a live budget | `src/lib/marketing/pipeline/publish.ts` — `reviewed_by` required for `target='ad'` |
| **Organic social publishing** | Brand voice going public, hard to unpublish | `brand_channels.publish_mode` (default `require_approval`) |
| **Weekly email editions** | CAN-SPAM / list-compliance exposure on bulk send | pushed to the provider as a **draft**; never auto-sent |
| **The user's intention** | It is the user's, not ours | see below |

#### Intentions are the user's

**The intention is written by the user and by nobody else** — not the model, not the
founder, not a cron. The system may notice that someone's attention has moved and *say so*;
it may steer the day's prompt toward what they're actually talking about; it never edits the
intention itself.

This is a product principle, not an implementation detail, and it is the rule most likely to
be broken by someone "finishing" a feature:

- `src/lib/ai/steer.ts` — an explicit "let's focus on X" sets a short-lived `active_steer`
  and nudges the user to change it in-app. It never rewrites.
- `src/lib/ai/memory.ts` `recordIntentionShift` — weekly drift detection logs and texts the
  user. It never rewrites. There is no approve action anywhere.
- `src/lib/intentions/authorship.test.ts` — guards the invariant at the source level across
  every file that touches the `intentions` table. If you are here because that test failed,
  the test is right.

### System Phases

1. **Phase 1 (Pretotype)**: Landing page, email/phone capture, no monetization
2. **Phase 2 (Evergreen MVP)**: Paid traffic, SMS-first experience, monetization as signal

## Architecture

### Primary Components

- **SMS Engine**: Twilio integration for two-way messaging
- **Web Dashboard**: Minimal profile, subscription status, pause/resume controls (not primary engagement surface)
- **Signal Storage**: Behavioral signals persisted per user, queryable by founder
- **Founder Review**: Inspect raw replies, tag patterns, guide system evolution

### Tech Stack

- **Frontend**: Next.js 16 with App Router, TypeScript, Tailwind CSS v4
- **Backend**: Supabase (Postgres, Auth, Edge Functions)
- **Hosting**: Vercel (auto-deploys from `main` branch)
- **Messaging**: SMS layer (`@/lib/sms`) built on Twilio
- **AI**: OpenAI API (prompt drafting, tone variation, summarization — not autonomous)
- **Components**: shadcn/ui with Radix UI primitives, Lucide icons
- **Animations**: Framer Motion
- **Payments**: Stripe subscriptions (payment as behavioral signal)

### Database Tables

- `users` - user profiles with phone, email, timezone
- `leads` - waitlist signups with name, email, phone
- `intentions` - user intention statements
- `messages` - outbound + inbound SMS
- `subscriptions` - payment state per user

## Development Commands

```bash
# Development
npm run dev              # Start dev server with Turbopack
npm run build            # Production build
npm run start            # Start production server

# Code Quality
npm run lint             # ESLint with auto-fix
npm run lint:check       # ESLint check only
npm run typecheck        # TypeScript type checking
npm run format           # Prettier formatting
npm run format:check     # Check formatting

# Add shadcn/ui components
npx shadcn@latest add [component]
```

## Import Aliases

```typescript
@/components  // src/components
@/lib         // src/lib
@/hooks       // src/hooks
```

## Design Guidelines

> **`DESIGN.md` at the repo root is the single visual authority.** Colours,
> typography, spacing, shapes and component values live there and nowhere else.
> Do not restate token values in this file — that duplication is exactly what caused
> the drift documented below.

- **Lightly magical aesthetic** — calm, inspiring, intuitive
- Simple layouts, soft spacing, calm typography, no visual noise
- Conversion-optimized landing page for email/phone capture
- Mobile-responsive layouts
- **The world is "Daylight"**: warm linen ground, near-black ink, a single saturated
  cobalt, gold as foil-style ornament only. It should read as *printed*, not
  rendered — physical journals and decks are a stated future direction, so no
  identity may depend on gradients, glow, or backlit colour. There is **no dark
  mode** and no theme toggle. The one exception is a *place*, not a mode: The Space
  (`/space`) is a night sky, with its own bounded token ramp that nothing else may
  use — see the "One night surface" rule in `DESIGN.md`.

**Palette drift — resolved August 2026.** This file previously declared teal
`#204147` primary, soft purple `#cbbbe3` secondary and warm yellow `#f9d97a` accent,
while `src/app/globals.css` had actually made navy `#2E2A58` primary and demoted teal
to body text. Both were wrong and both are retired, along with cream `#fdfbf7`.
The palette of record is now cobalt `#2A3A9C` on linen `#F2EFE9` — see `DESIGN.md`.

**The migration is done.** `globals.css` carries the DESIGN.md tokens (`cobalt`,
`cobalt-deep`, `cobalt-wash`, `linen`, `surface`, `ink`, `muted`, `leaf`, `rule`) plus
a named type ramp, and every component was moved off the retired names in one
big-bang pass — no aliases were left behind, so `text-navy` and friends now resolve to
nothing rather than to a silent fallback. Fonts are **Prata** (display) and **Karla**
(body/UI) via `next/font`. Radius is 2px; `rounded-full` is for badges and true
circles only. There are no drop shadows, glass panels, glow orbs or gradients.

### Persuasion & Behavioral Design

- **Required reading for any user-facing change**: `docs/design-philosophy.md`
- Six principles govern onboarding, SMS, dashboard, paywall, and landing decisions:
  **smart defaults, goal-gradient/progress, reciprocity, IKEA/endowment, loss-aversion,
  and anchoring/contrast**
- **Guardrail**: every lever passes the "trusted-friend test" — warm and honest, never a
  growth hack. No fake urgency, no shame-based loss framing, no dark patterns, no
  productivity theater
- Run the design-review checklist in `docs/design-philosophy.md` on every PR that touches
  a user-facing surface
- The prioritized application backlog lives at
  `docs/plans/2026-07-08-psychology-principles-backlog.md`

### Dashboard Principles

- Supports trust, reflection, and control
- NOT the primary engagement surface (SMS is)
- No leaderboards, streaks, or productivity theater — nothing that induces guilt or a
  "don't break the chain" reflex
- A **single, calm reflection cue** is allowed (e.g. "You've reflected 12 times") when it
  supports reflection rather than performance — gentle, non-gamified, never a streak
- Minimal and calm

## Key Patterns

- **App Shell**: Wrap pages in global layout component with sticky nav and footer
- **Client Components**: Use `'use client'` only when state/interactivity required
- **shadcn/ui**: Use "new-york" style, customize via Tailwind tokens
- **CSS Variables**: Define in globals.css, integrate with Tailwind
- **Silence as Signal**: Store non-response as explicit behavioral state

## Core User Flows

### Flow A: Pretotype Signup

1. User lands on landing page
2. Sees manifestation-first positioning
3. Submits name, email, and phone via waitlist modal
4. Stored as lead in `leads` table
5. Optional waitlist confirmation SMS

### Flow B: Onboarding & Intention

1. Welcome SMS
2. Prompt to state what they want to manifest
3. User replies in free text
4. System mirrors intent back
5. Emotional buy-in moment

### Flow C: Reflection Loop

1. Prompt sent
2. User replies or stays silent
3. Signal logged (including silence)
4. Next message adapts
5. Loop repeats

## MVP Priorities

1. Landing page with email/phone capture ✅
2. SMS engine (Twilio integration, two-way messaging) ✅
3. Signal storage and founder review interface ✅
4. User dashboard (profile, subscription, pause/resume) ✅
5. Production deployment (Vercel + entiremind.com) ✅
6. Stripe subscription integration ✅

## Success Metrics

### North Star

**Unprompted user replies to SMS**

### Supporting Signals

- Reply rate by prompt type
- Time-to-reply
- Message length
- Silence after prompts
- Engagement change after payment

### Explicit Non-Goals (v0)

- Heavy dashboards
- Productivity theater
- Fully autonomous AI
- Large content libraries

---

## Implementation Progress

### Completed (as of May 2026)

#### Authentication System

- **Email magic link auth** via Supabase Auth (no SMS provider needed for MVP)
- **Google OAuth** via Supabase Auth (requires Google Cloud Console credentials configured in Supabase dashboard)
- Auth flow: `/auth` page → email input → magic link sent → callback verifies → redirect to dashboard
- Proxy-based route protection for `/dashboard/*` (Next.js 16+ convention)
- Auto-redirect: unauthenticated users → `/auth`, authenticated users on `/auth` → `/dashboard`
- Sign out functionality in dashboard sidebar

#### Database Constraints

- `users.phone` has unique constraint - each phone number can only be used by one account (required for SMS routing)

#### Supabase SSR Clients

- `src/lib/supabase/server.ts` - Server Component client with cookie handling
- `src/lib/supabase/client.ts` - Browser client for Client Components
- `src/lib/supabase/proxy.ts` - Session refresh helper

#### Database

- `users` table with RLS policies (users can only view/edit their own profile)
- Auto-create user profile on auth signup via database trigger
- Schema: id, email (required), phone (optional), name, timezone, status, onboarding_completed

#### Dashboard

- Server Component layout fetches real user data
- User context provider for client components
- Settings page with editable profile form (name, email, timezone)
- Messaging controls with pause/resume toggle (persists to database)
- Sidebar shows real user info + sign out button

**Messages UI (Card-Based Journal Layout):**

- `src/components/dashboard/message-card.tsx` - Card component for paired prompt + reply
- `src/components/dashboard/message-feed.tsx` - Feed that pairs outbound prompts with inbound replies
- **Layout**: Surface cards with a hairline `rule` border. The prompt is set in the serif and the reply in the sans — a difference in kind, not in weight. (The old 4px left purple accent is gone: retired colour, and a thick one-sided border is a refused pattern.)
- **Typography**: 18px+ fonts for mobile readability, WCAG AA accessible
- **Pairing Logic**: Each outbound prompt is matched with its following inbound reply
- **Unprompted Messages**: Standalone inbound messages shown with "You reached out:" header
- **Accessibility**: Semantic HTML (`<article>`, `<time>`, `<section>`), ARIA labels, focus states

#### Environment

- Supabase project configured: `cprzebhlwfibajrrtuqp.supabase.co`
- `.env.local` contains Supabase credentials

#### Production Deployment

- **Domain**: https://www.entiremind.com (canonical; entiremind.com redirects to www)
- **Hosting**: Vercel (`blairs-projects-7e709a29/2026-entiremind`)
- **Note**: External webhooks (Stripe, etc.) must use `www.entiremind.com` to avoid 307 redirects
- **Vercel Dashboard**: https://vercel.com/blairs-projects-7e709a29/2026-entiremind
- **Deploy**: Push to `main` branch or run `vercel --prod`

**Configured Services:**

- Twilio webhook: `https://entiremind.com/api/sms/webhook/twilio`
- Supabase Auth redirect URLs: `https://entiremind.com/**`, `https://www.entiremind.com/**`
- Supabase Site URL: `https://entiremind.com`

#### SMS Engine (Twilio)

- **Provider layer**: `src/lib/sms/` - Twilio adapter behind a thin abstraction
- **Send SMS**: `src/lib/sms/index.ts` - wrapper functions
- **Send endpoint**: `src/app/api/sms/send/route.ts` - founder/admin-only SMS sending
- **Webhook endpoint**: `src/app/api/sms/webhook/twilio/route.ts` (signature-validated)
- **Welcome SMS**: Automatically sent after user completes onboarding
- **Database**: `messages` table stores all SMS with `provider` and `external_message_id` columns. Historical rows may have `provider = 'telnyx'` from the removed Telnyx integration; the DB CHECK constraint still allows that value for old rows.

**Current Status:**

- Twilio integration complete and configured in `.env.local`
- Database migration `007_sms_provider_abstraction.sql` has been run
- **A2P 10DLC approved and working** ✅
- Telnyx support was fully removed (July 2026) — Twilio is the only provider

**Required env vars (Twilio):**

```
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

#### Waitlist & Lead Capture

- **Live since November 2026: email-first.** The home page (`src/app/page.tsx`) renders
  `LandingPage` with the phone-first hero and the "form" signup variant: first name + email
  forms on the page (`EmailWaitlistForm`, hero `#join` + the blue final section), no phone,
  no SMS consent. Details and the other variants (`/lp/form`, `/lp/modal`,
  `/lp/phone-first`, `/lp/compare`) are under to-do item 3 below.
- **SMS-consent pop-up (not live)**: `src/components/landing/waitlist-modal.tsx` switcher →
  `waitlist-modal-single.tsx` (name, email, phone required, optional SMS consent + terms), the
  version approved by Twilio for A2P 10DLC. Kept unused in the codebase and, as the full live
  page it belonged to, on branch `claude/landing-sms-consent-flow`.
- **Leads API**: `src/app/api/leads/route.ts` - POST endpoint to save leads (first name and phone optional,
  validated when sent; honeypot `website`). The blue final section ("Your next chapter
  starts with a text") has the same first name + email form as the hero, stacked,
  on a linen panel with the cobalt button
- **Storage**: `leads` table with source tracking (`landing_page`); email-only leads have
  `phone IS NULL`
- **Integration points**: hero, after the benefits, after the signup steps, the final
  blue section, and the navigation "Join waitlist" button (analytics `cta_location`:
  `hero` / `benefits` / `intro` / `bottom_cta` / `nav`)

**OPEN FOLLOW-UP — revisit the waitlist form once the landing page layout and copy are final.**
The form (phone required + SMS consent checkbox) is the version approved by Twilio for A2P
10DLC, so it was deliberately left untouched during the October 2026 landing rewrite. The page
copy was written around it instead: the steps say "Share your name, email, and phone", and the
FAQ promises launch updates without naming a channel. Still to decide with the founder: whether
to make phone optional (form + API validation), reword the modal ("Be the first to experience
Entiremind via SMS", "Reserve My Spot"), and fix the thank-you page line "We'll text you when
it's your turn." Any change to the consent flow may need Twilio re-approval.

**Landing page to-do list (founder, November 2026)** — work happens on
`claude/landing-waitlist-v2`; main only when the founder says "push".

0. ~~**Move the FAQ to the bottom of the page**~~ — done, then (November 2026) moved up one:
   the order is now signup steps → FAQ → blue final ask (the signup form) → footer.
1. ~~**Update the FAQ**~~ — done (November 2026): now five questions in
   `src/components/landing/faq.tsx`, waitlist logistics first (join + access date, cost),
   then the texts (how many, no reply or stopping, who reads).
   The cost answer promises a price below "a couple of fancy coffees" a month and a free
   trial (the 10-day trial in `src/lib/billing/`): recheck that copy whenever the price is set.
   Open notes for the founder: the privacy policy's "Data Sharing" list doesn't yet name an
   AI processor although the FAQ says replies are read by AI. The no-reply answer ("we'll
   check in gently and ease off, so texts never pile up") is deliberately vague about the
   arc in `src/lib/reconnect.ts` (one check-in, then a farewell and an automatic pause).
2. ~~**Spacing review**~~ — done and live (November 2026): reading text at 1.625 line height,
   8px title→description, 32px between bullets/steps, 28px phone headings, and the section
   gap token `--spacing-flow` in `src/app/globals.css` at 64px on phones / 96px wide (was 144px).
3. ~~**Inline name + email form**~~ — **live on main (November 2026)** with the phone-first
   hero on `/`. Built on branches `claude/landing-email-first` and `claude/landing-phone-first`. First name + email forms in the hero (`#join`) and the blue final
   section (`EmailWaitlistForm`); the header and mid-page buttons scroll to the next form
   (`waitlist-scroll.ts`; other pages link to `/#join`). No phone, no SMS consent; success
   goes to `/thank-you?via=email`. `/api/leads` now accepts a missing phone (still validates
   one that is sent) and has a honeypot (`website`). Email-only leads are the rows with
   `phone IS NULL`. **The Twilio-approved pop-up flow is preserved on branch
   `claude/landing-sms-consent-flow`** (an exact copy of main at c5b7570) for later tweaks;
   its components are also still in the codebase, unused on the email-first branch.
   **Two email-only variants to test** (`signup-variant.tsx`): "form" (the above) and
   "modal" (every ask opens `WaitlistModalEmail`, the same name + email form in a pop-up).
   `/lp/form` and `/lp/modal` pin one each (noindex, canonical `/`); `/` follows
   `NEXT_PUBLIC_SIGNUP_VARIANT` (default `form`). Analytics `modal_version` is `inline` or
   `email_modal`. **Third variant, branch `claude/landing-phone-first`:** `/lp/phone-first`
   is the form variant with `Hero layout="phone-first"` (below lg: headline, scene, subhead,
   form; desktop unchanged). A sticky bottom CTA bar was tried and removed at the founder's
   call (not needed). `/lp/compare`
   stacks the three heroes (A form, B pop-up, C phone-first) for review.
4. **Ad tracking setup (next big project)** — GTM is already live (`GTM-WBJQRSNT`, from
   `siteConfig.gtmId`, overridable with `NEXT_PUBLIC_GTM_ID`), and the site already pushes
   typed dataLayer events (`src/lib/analytics.ts`). What remains is inside the GTM UI: GA4,
   Google Ads, Meta and TikTok tags. Step-by-step guide: `docs/marketing/gtm-setup.md`.

**Founder's high-level roadmap (November 2026), in order — after the current design tweaks:**

1. **Ad tracking** — the GTM tags above (GA4, Google Ads, Meta, TikTok). Decided with the
   founder (November 2026), Meta first:
   - **Browser Pixel through GTM, built by hand** (Custom HTML tags mapped to our own
     dataLayer events: `generate_lead` → `Lead`, later `sign_up` → `CompleteRegistration`,
     `begin_checkout` → `InitiateCheckout`, `purchase` → `Purchase`). Meta's auto setup /
     Ads Data Advisor / GTM partner integration and automatic events are deliberately skipped.
   - **Conversions API from our own server**, not GTM and not a hosted server-side GTM
     (Stape, CAPI Gateway): `Lead` when `/api/leads` saves, `StartTrial` when onboarding
     completes, `Purchase` from the Stripe webhook with the real amount (`event_id` = the
     Checkout Session id, dedup with the browser Pixel). Capture `_fbp` / `_fbc` / `fbclid`
     at signup for match quality. Access token lives in a Vercel env var only.
   - **Built (branch `claude/meta-tracking`):** `src/lib/meta/capi.ts` sends `Lead`
     (`/api/leads`, `/api/quiz/lead`), `StartTrial` (`completeFullOnboarding`, first time
     only) and `Purchase` (Stripe webhook, real `amount_total`); dedup ids and the GTM tag
     recipe are in `docs/marketing/gtm-setup.md`. No-op until `META_PIXEL_ID` and
     `META_CAPI_ACCESS_TOKEN` are set in Vercel.
   - **Later, retention signals:** an early `Engaged` event (e.g. N replies in the trial's
     first week, threshold from real retention data) inside Meta's attribution window;
     predicted LTV on `Purchase`; value-based lookalikes from paying customers' real spend;
     exclude current members. A Lead value only once trial→paid rates are known.
2. **Wiring up email** — the waitlist is now email-only (`leads.phone IS NULL` for email
   signups) and `/thank-you?via=email` promises "We'll email your invitation". Connect leads to
   the email provider (ActiveCampaign sync exists: `/api/cron/sync-email-contacts`,
   `src/lib/email-campaigns/`) and decide what a new signup receives.
3. **Making some ads** — creative for the paid launch; `/lp/form`, `/lp/modal` and
   `/lp/phone-first` are ready as ad destinations. Paid launches stay founder-gated.
4. **Privacy policy** — `src/app/privacy/page.tsx` "Data Sharing" must name the AI processor
   (the FAQ says replies are read by AI), and should reflect the email-first waitlist.
5. **Let members set how often texts arrive (launch requirement)** — the FAQ now promises
   "from a few a week up to one a day. It's your pace, not ours." Today every active user
   gets one prompt every morning and the only control is PAUSE. Needed before launch: a
   frequency choice in onboarding and `/dashboard/settings`, `daily-send` skipping off-days
   for people on fewer than daily, and silence detection / the reconnect arc not counting an
   off-day as a silence.

**Now (before the roadmap):** more design tweaks to the landing page, on branch
`claude/landing-design-tweaks`.

**Hero phone, live November 2026 ("option A"):** the home page passes `mobileScene="a"`
to `LandingPage`. On phones the hero shows `HeroSceneMobile` (`hero-scene-mobile.tsx`): a
larger phone with the desktop scene's photo layout on a portrait canvas. Phone and desktop
both use the **bare** phone (`SmsPhone bare` / `HeroScene bare`: no composer, bigger bubbles),
and the hero form is `stacked` (fields above each other, full-width button, as wide as the
subhead). The hand-drawn star doodle is gone from the spill scene; the headline has no
period. **To revert to the original phone**, drop `mobileScene` in `src/app/page.tsx` —
the original composer phone, side-by-side form and desktop crop are still the defaults.
Review pages: `/lp/hero-phones` (live-before, A, B stacked), `/lp/hero-options`,
`/lp/hero-a` (all noindex).

#### Founder Review Interface

- **Founder page**: `src/app/dashboard/founder/page.tsx` - admin-only message viewer and scheduling UI
- **Message table**: `src/components/dashboard/founder-message-table.tsx` - displays all user messages
- **Scheduling UI**: Schedule, view, send immediately, and cancel SMS messages
  - `src/components/dashboard/schedule-message-form.tsx` - form to schedule new messages with:
    - Searchable user dropdown (search by name, email, or phone)
    - Auto-populate phone number when user selected
    - AI message generation button (sparkle icon)
  - `src/components/dashboard/scheduled-messages-table.tsx` - table with status badges and actions
  - `src/components/dashboard/scheduling-section.tsx` - client wrapper with refresh logic
- **Users API**: `src/app/api/users/route.ts` - GET endpoint returning all users with phone numbers (founder-only)
- **AI Generate API**: `src/app/api/ai/generate/route.ts` - POST endpoint to generate AI message for a phone number (founder-only)
- Access restricted to users with `admin` or `founder` role in database
- Shows: direction (in/out), user name, phone, message text, status, timestamp

#### Database Tables Implemented

- `users` - user profiles with phone, email, timezone, onboarding status
- `leads` - waitlist signups with name, email, phone, source, created_at
- `intentions` - user intention statements (active/completed/archived)
- `messages` - outbound + inbound SMS with `external_message_id`, `provider`, `content_type`, `ai_generated`, `reply_to_message_id` columns
- `subscriptions` - Stripe subscription state per user (plan, status, period end, Stripe IDs)
- `scheduled_messages` - scheduled SMS messages (pending/sent/failed/cancelled)
- `signal_events` - individual behavioral events (reply, silence, unprompted, quick_reply, long_reply, stop_request)
- `user_signals` - computed engagement aggregates per user (reply rate, engagement score, consecutive silences, etc.)

**Full table inventory (35 tables, migrations 001–029).** The list above is the original core;
the rest arrive with their feature sections below. Tables not covered elsewhere in this file:

- `audit_logs` (006), `user_profiles` / `user_profile_history` / `onboarding_step_events` (015),
  `testimonials` (018), `system_prompts` / `sim_runs` / `sim_days` (021)

**Migration numbering is a known trap.** Five branches independently claimed "018" in July 2026
and were renumbered 018–024 at merge; several migration files still carry a stale "018" header
comment describing what is now a different number. **The filename is the truth**, not the
comment inside it. Current mapping: 018 testimonials · 019 weekly recap + silence recovery ·
020 value ladder + dunning · 021 messaging simulator · 022 quotes + weekly editions ·
023 techniques · 024 marketing engine · 025 public quiz leads · 026 message modes ·
027 reply steer · 028 affirmations · 029 autonomous operation.

#### Stripe Subscriptions

- **Stripe client**: `src/lib/stripe.ts` - Stripe SDK singleton with API version 2026-01-28.clover
- **Checkout route**: `src/app/api/checkout/route.ts` - Creates Stripe Checkout session for upgrades
- **Webhook handler**: `src/app/api/webhooks/stripe/route.ts` - Handles checkout.session.completed, customer.subscription.updated/deleted, invoice.payment_failed
- **Billing portal**: `src/app/api/billing-portal/route.ts` - Creates Customer Portal session for subscription management
- **Settings UI**: `src/components/dashboard/settings-subscription.tsx` - Upgrade buttons, manage subscription button, status display
- **Sidebar**: Shows actual plan badge from subscription context
- **Flow**: User clicks Upgrade → redirected to Stripe Checkout → webhook updates DB → user redirected back

**Webhook URL (configure in Stripe Dashboard):**

- Production: `https://www.entiremind.com/api/webhooks/stripe` (must use `www` - non-www redirects cause 307 errors)
- Events to enable: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`

**Required env vars (Stripe):**

```
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_xxx
STRIPE_SECRET_KEY=sk_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
STRIPE_MONTHLY_PRICE_ID=price_xxx
STRIPE_YEARLY_PRICE_ID=price_xxx
```

#### SMS Scheduling

- **Scheduled messages table**: `scheduled_messages` - stores pending/sent/failed/cancelled scheduled messages
- **Schedule API**: `src/app/api/schedule/route.ts` - founder-only POST/GET/PATCH for scheduling and cancelling messages
- **Send Now API**: `src/app/api/schedule/send/route.ts` - founder-only POST to immediately send a scheduled message
- **Cron handler**: `src/app/api/cron/send-scheduled/route.ts` - daily cron to process pending messages
- **Vercel cron**: Configured in `vercel.json` (scheduled sends at 7:40 AM Pacific, AI daily send at 7:45 AM)

**Scheduling Features:**

- Schedule messages with phone number, date/time, and message text
- View all scheduled messages with status badges (pending/sent/failed/cancelled)
- Send immediately via "Send Now" button (bypasses cron schedule)
- Cancel pending messages

**Required env vars (Cron):**

```
CRON_SECRET=your_cron_secret
```

#### Content Engine (Phase 1)

AI-powered autonomous messaging system with behavioral signal tracking.

**Signal Tracking:**

- `src/lib/signals/` - Signal tracking library
  - `index.ts` - Main exports: `trackReply()`, `trackSilence()`, `trackUnprompted()`, `trackStopRequest()`, `getUserSignals()`
  - `compute.ts` - Engagement score computation and signal aggregation
  - `types.ts` - TypeScript types for signals
- **Signal Events**: reply, silence, unprompted, quick_reply, long_reply, stop_request
- **User Signals**: Computed aggregates including reply_rate, engagement_score (0-100), consecutive_silences
- **Automatic tracking**: Twilio webhook automatically tracks signals on inbound messages

**AI Message Generation:**

- `src/lib/ai/` - AI content generation library (multi-provider)
  - `index.ts` - Main exports: `generateMessageForUser()`, `buildUserContext()`, `getAiProvider()`
  - `prompts.ts` - System prompts and content type selection
  - `types.ts` - TypeScript types for AI context and provider interface
  - `providers/openai.ts` - OpenAI adapter (gpt-4o-mini default)
  - `providers/anthropic.ts` - Anthropic/Claude adapter (claude-haiku-4-5-20251001 default)
- **Provider selection**: Controlled by `AI_PROVIDER` env var (`anthropic` default, or `openai`)
- **Content Types**: reflection, quote, check-in, action, gratitude, welcome, manual
- **Personalization**: Uses user name, intention, and engagement signals
- **Fallback**: Pre-written messages if AI call fails

**Cron Jobs:**

- **Scheduled Send**: `src/app/api/cron/send-scheduled/route.ts` - Processes pending scheduled messages at 7:40 AM Pacific
- **Daily Send**: `src/app/api/cron/daily-send/route.ts` - Sends AI-generated messages to all active users at 7:45 AM Pacific (runs after scheduled send to avoid duplicates)
- **Silence Detection**: `src/app/api/cron/detect-silence/route.ts` - Detects unreplied messages and tracks silence signals at 5:00 AM Pacific

**Founder Dashboard:**

- `src/components/dashboard/user-signals-table.tsx` - Engagement signals table with scores and metrics
- Founder page now shows user engagement signals alongside messages

**Required env vars (AI - choose one provider):**

```
# Provider selection (default: anthropic)
AI_PROVIDER=anthropic

# Anthropic (Claude) - default
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-5             # daily prompt generation (prod uses claude-sonnet-5)
ANTHROPIC_MEMORY_MODEL=claude-sonnet-5     # optional, weekly compaction (defaults to claude-sonnet-5)
ANTHROPIC_ENRICH_MODEL=claude-haiku-4-5-20251001  # optional; enrichment's OWN model, NEVER inherits ANTHROPIC_MODEL (defaults to Haiku)
ENRICH_TIMEOUT_MS=10000                     # optional, per-attempt enrichment timeout

# OR OpenAI
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini  # optional, defaults to gpt-4o-mini
```

**Database Migration:**

- `supabase/migrations/012_content_engine.sql` - Creates signal_events, user_signals tables, adds tracking columns to messages

#### Content Engine v2 (Trusted Guide)

Evolves the content engine from a daily message generator into a system that listens, remembers, and adapts.

- **PRD**: `docs/prds/2026-05-12-content-engine-v2.md`
- **Implementation plan**: `docs/plans/2026-05-12-content-engine-v2.md`
- **Database migration**: `supabase/migrations/013_content_engine_v2.sql`

**Reply enrichment + acknowledgement (every inbound gets feedback):**

- `src/lib/ai/enrich.ts` - Haiku-powered enrichment, returns sentiment, emotional_state, themes, category, modality, mentions, open_thread, substantive flag, `directive`, `enriched` flag, and (when substantive) an AI mirror line
- **Enrichment has its OWN model** via `resolveEnrichModel()` (`ANTHROPIC_ENRICH_MODEL`, default Haiku) — it must never inherit `ANTHROPIC_MODEL` (that's the daily-gen model, now Sonnet). Regression fixed July 2026: sharing the var silently broke enrichment when daily gen moved to Sonnet (thinking-on + 3s race → null insights). Enrich now: pins Haiku, disables thinking for non-Haiku, 10s timeout (`ENRICH_TIMEOUT_MS`), one retry, and `console.error`s on final failure.
- `src/lib/ai/prompts/enrich.ts` - System prompt for the enrichment + mirror call
- `src/lib/acks/` - Soft-ack library reader, picks from `soft_acks` table, excludes the user's last 5 ack texts to avoid repetition
- Twilio webhook uses `next/server` `after()` to enrich + ack in the background — Twilio gets its TwiML response immediately (`maxDuration=30` gives the retry headroom)
- Substantive replies (≥30 chars or strong emotional/thematic signal) get an AI-generated mirror; short replies get a soft ack from the curated library
- **Never silently lost**: when the model call fails, `buildFallbackEnrichment()` persists minimal insights (`enriched:false`, `substantive` from length) so `insights` is never null; the reconcile cron re-enriches those rows later
- STOP/HELP keywords bypass acks entirely

**Enrichment reliability + explicit topic steers (migration 027, July 2026):**

- **Reconcile cron** `src/app/api/cron/reconcile-enrichment/route.ts` - re-enriches recent inbound with `insights IS NULL` or `insights->>'enriched'='false'`. CRON_SECRET-guarded. **Built but NOT scheduled** (Vercel cron-slot limit) — add `{ "path": "/api/cron/reconcile-enrichment", "schedule": "0 8 * * *" }` to `vercel.json` when a slot frees. Manually runnable to backfill: `curl -H "Authorization: Bearer $CRON_SECRET" https://www.entiremind.com/api/cron/reconcile-enrichment`
- **Explicit "focus on X"**: enrichment sets `insights.directive` when a reply explicitly asks to change focus. `src/lib/ai/steer.ts` persists it as `user_memory.active_steer` (+ `steer_set_at`, `steer_nudged`); `buildUserPrompt` injects it at TOP priority (decays after `STEER_TTL_DAYS`=10). The intention is NEVER auto-rewritten — the first directive per window sends an ack nudging the user to set it in-app (`/dashboard/settings`). Weekly compaction folds the steer into themes then clears it. Reconcile backfill does NOT set steers or send SMS (insights-only).
- **`loadRecentSubstantiveReply`** (`src/lib/ai/index.ts`) uses `deriveSubstantive()` — falls back to a length heuristic when `insights` is null, so a long reply surfaces next-day even if enrichment hasn't run.
- **Memory rebalance**: `MEMORY_SYSTEM_PROMPT` weights current intention + recent replies over stale recurring topics and drops stale open threads; `buildUserPrompt` demotes the memory block to "background, not the agenda."

**User memory + weekly compaction:**

- `src/lib/ai/memory.ts` - `compactUserMemory()`, `loadUserMemory()`, `renderMemoryForPrompt()`, `buildSeedMemoryFromOnboarding()`
- `src/lib/ai/prompts/memory.ts` - Sonnet system prompt for compaction + intention shift detection
- `src/app/api/cron/weekly-memory/route.ts` - Monday morning cron (12:00 UTC ≈ 4-5 AM Pacific)
- Compacts last 7 days of replies + insights into structured JSONB memory blob: `themes`, `vision`, `obstacles`, `recent_emotional_state`, `open_threads`, `last_breakthrough`, `tone_notes`
- New users seed memory from onboarding answers; existing users have memory refreshed weekly
- Memory injected into every daily prompt with "do not quote back" guidance
- Previous memory versions archived to `user_memory_history`
- Same Sonnet call also detects intention shifts (see below)

**Smarter content selection (`src/lib/ai/prompts.ts`):**

- `selectContentType()` is now async and rules-based:
  - No same content type two days in a row (configurable via `no_repeat_days`)
  - Gentle types only (check-in, gratitude) when user is silent (≥3 silences) or last sentiment was struggling
  - `quote` capped at 1 per 7 days per user
  - 60% probability: weight by per-type reply rate (types with ≥5 sends in last 30 days qualify)
  - Otherwise: uniform pick from eligible set
- `quote` is now selectable (was hardcoded out of rotation in v1)
- All thresholds live in `content_selection_config` table — founder can tune from Supabase dashboard without deploy

**Next-day reply reference:**

- `buildUserContext()` loads the most recent substantive reply within 48 hours
- When present, the daily prompt builder injects the reply's text, themes, emotional state, and sentiment with guidance: "subtly reference if it fits naturally, do not force a callback"
- Substantive flag set by the enrichment call — short replies are not surfaced

**Extended web onboarding (`src/app/onboarding/page.tsx`):**

- **15 steps total** (`src/components/onboarding/onboarding-flow.tsx`): welcome → name → phone → category → intention → vision → orientation → style → past_pattern → first_doubt → inner_voice → values → tone → aligned → reveal
- Eight of those are the shared archetype tap screens (`category, orientation, style, past_pattern, first_doubt, inner_voice, values, tone`, configured in `src/lib/persona/questions.ts`); three are free text (`intention`, `vision`, `aligned`)
- Step components in `src/components/onboarding/steps/`: `vision-step.tsx`, `aligned-state-step.tsx`, `tap-question-step.tsx`, `values-step.tsx`, `reveal-step.tsx` (there is **no** `obstacles-step.tsx` — obstacles are no longer a discrete step; the field survives on `onboarding_responses` and in seed memory)
- Related counts, which are easy to conflate: the public quiz (`/quiz`) is **11** steps (8 taps + partial reveal + gate + full reveal); the authed archetype retake (`archetype-flow.tsx`) is **9** (8 taps + reveal)
- `createInitialIntention` server action now only saves the intention (no longer completes onboarding)
- `completeFullOnboarding` action (called from the final step) writes `onboarding_responses`, seeds `user_memory` from the four answers, marks `onboarding_completed`, and fires welcome SMS
- Vision, obstacles, aligned-state accumulate in client state and persist together at the end

**Intention shift detection:**

- Same weekly Sonnet pass that compacts memory also assesses whether the user's stated intention has drifted
- **Nothing applies the shift.** The intention is written by the user and by nobody else — not the model, not the founder. Detection observes and tells the user; that is the whole feature. See "Intentions are the user's" below.
- Confidence gate lives on `content_selection_config.intention_shift_min_confidence` (default 0.60, migration 029). It was hardcoded until crossing it started texting a real person.
- Detection writes `intention_shift_suggestions` with `status='notified'`, then sends the **user** a one-time SMS (`content_type='intention_nudge'`, copy in `src/lib/intentions/shift-nudge.ts`) pointing them at `/dashboard/intentions` to change it themselves — or not.
- **Nudge once, never nag**: a second detection of the same proposed text sends nothing (`recordIntentionShift` in `src/lib/ai/memory.ts`). Paused users and users without a phone get the log row but no text.
- `intention_nudge` is excluded from silence detection and never suppresses the next morning's prompt — same treatment as `billing`.
- API: `POST /api/founder/intention-shifts` with `{ id, action: 'dismiss' }`. There is deliberately **no** approve action.

**Founder review surfaces (`/dashboard/founder`):**

- `IntentionShiftReview` - read-only intention drift log (what was noticed, and whether the user was nudged). Not a queue; nothing here needs review.
- `FounderUserInsights` - per-user expandable cards showing memory blob, recent theme cloud (last 30 days), sentiment trend bar (last 14 days), and reply-rate-by-content-type table

**Weekly recap SMS ("here's what we've noticed"):**

- The Monday memory-compaction Sonnet pass also writes an optional `recap_message` — a ≤300-char SMS reflecting 1–2 concrete specifics from the user's week back to them (null when the week has nothing real to recap; never invented)
- Staged on `user_memory.pending_recap` / `recap_generated_at` (migration 019); a compaction with no recap clears any stale one
- Daily-send delivers a fresh (<48h) staged recap **in place of** that morning's regular prompt, `content_type = 'recap'`; `takePendingRecap()` (in `src/lib/ai/memory.ts`) claims-then-clears so a recap can never double-send
- Cost: $0 extra — piggybacks on the existing weekly Sonnet call

**Silence recovery arc (`src/lib/reconnect.ts`):**

- Daily-send checks `user_signals.consecutive_silences` before prompting:
  - At `reconnect_after_silences` (default 5): sends a reconnect message (`content_type = 'reconnect'`) instead of the prompt — names the quiet, offers PAUSE. Sent once per silent stretch (tracked via reconnect outbound newer than `last_reply_at`)
  - At `pause_after_silences` (default 9), only after an unanswered reconnect: sends a farewell and sets `users.status = 'paused'` — never pauses without warning
- Thresholds founder-tunable in `content_selection_config` (migration 019)
- SMS keywords in the Twilio webhook: PAUSE → status paused + confirmation; RESUME/UNPAUSE → status active + confirmation + synthetic reply signal so the silence streak resets (otherwise the arc would immediately re-pause them)
- Replies to recap/reconnect messages link as replies (reset the streak) and count in reply-rate denominators
- Recovery messages are deliberately template-based, not AI-generated
- Pure decision logic (`decideSilenceRecovery`) unit-tested in `src/lib/reconnect.test.ts`

**Timezone + preferred send hour (Phase 1 of Phase 2 UI; cron honoring deferred):**

- `users.preferred_send_hour` (0–23, default 7) added to settings UI
- Daily-send still goes out at 7:45 AM Pacific globally — preference is stored but not yet honored
- UI copy: "We'll send around your preferred hour soon. For now all messages go out at 7:45 AM Pacific."
- Will activate when Vercel Pro upgrade enables hourly crons

**Daily-send bug fix:**

- The "already sent today" check now excludes `content_type = 'ack'` so a user who replied to a prompt still receives the next day's morning message

**Cron Jobs (updated):**

- **Scheduled Send**: `40 14 * * *` (7:40 AM Pacific) - processes pending scheduled messages
- **Daily Send**: `45 14 * * *` (7:45 AM Pacific) - AI-generated daily prompts
- **Silence Detection**: `0 12 * * *` (4-5 AM Pacific) - flags unreplied messages
- **Weekly Memory**: `0 12 * * 1` (Monday 4-5 AM Pacific) - compacts user replies + detects intention shifts

**Database Tables Added (migration 013):**

- `message_themes` - one row per (message_id, theme) pair with required category
- `user_memory` - current memory blob per user (JSONB), version, token_count
- `user_memory_history` - archived previous memory versions
- `onboarding_responses` - intention, vision, obstacles, aligned_state per user
- `intention_shift_suggestions` - log of detected intention drift and whether the user was nudged (never applied)
- `content_selection_config` - singleton table for runtime-tunable selection rules
- `soft_acks` - rotating library of acknowledgement phrases (15 seeded)
- `messages.insights` JSONB column added (enrichment payload)
- `messages.ack_sent` BOOLEAN column added
- `messages.content_type` CHECK extended to include `'ack'`
- `users.preferred_send_hour` INTEGER added

**Database changes (migration 019):**

- `user_memory.pending_recap` TEXT + `recap_generated_at` TIMESTAMPTZ (staged weekly recap)
- `messages.content_type` CHECK extended with `'recap'` and `'reconnect'`
- `content_selection_config.reconnect_after_silences` (default 5) + `pause_after_silences` (default 9)

**Cost notes:**

- Enrichment + ack: Haiku, ~$0.0002 per inbound
- Daily prompt: Haiku, ~$0.0002 per send
- Weekly memory: Sonnet, ~$0.005 per active user per week
- Soft acks: $0 (database lookup, no LLM call)
- Prompt caching deliberately not enabled (system prompt is well under Haiku's 2048-token cache minimum at current scale)

#### Monetization & Growth (July 2026)

Plan: `docs/prds/../plans/2026-07-04-monetization-growth.md`. Migration: `020_value_ladder_dunning.sql`.

**Free-trial value ladder (`src/lib/billing/`):**

- `computeEntitlement()` (entitlement.ts) — single source of plan logic: `paid` (monthly/yearly with active/trialing/past_due), `trial` (inside 10-day window, or missing data — fails toward generosity), `expired`. Founder/admin always `paid`.
- Trial starts at onboarding completion: `completeFullOnboarding` sets `subscriptions.trial_ends_at = now() + 10 days` (write-once). Existing users grandfathered with 14 days at migration time.
- `daily-send` gates on entitlement first: `expired` users exit the daily loop into the upgrade path — trial-end SMS personalized from their memory theme (template-based, deliberately no LLM), one follow-up 7 days later, then quiet. Inbound enrichment + acks continue for everyone.
- `weekly-memory` skips expired users (no Sonnet spend on gated accounts).
- Dashboard: "Trial — N days left" / "Trial ended" chips in settings; non-dismissible `TrialEndedBanner` on `/dashboard` when expired.

**Failed-payment dunning (`src/lib/billing/dunning.ts`):**

- `invoice.payment_failed` → SMS notice (content_type `billing`), throttled to one per 5 days via `subscriptions.dunning_notified_at` (Stripe fires the event on every Smart Retry). Enable Smart Retries in the Stripe dashboard.
- `customer.subscription.deleted` → farewell SMS with the way back; recovery to `active` clears the throttle.
- `billing` messages never suppress the daily prompt and never count toward silence; `upgrade` messages excluded from silence detection, replies to them reply-linked (hot lead).

**One-tap SMS upgrade links (`src/lib/billing/token.ts`):**

- Plan: `docs/plans/2026-07-04-sms-upgrade-link.md`. HMAC-signed, purpose-bound tokens (`intent: upgrade|billing`) embedded as `https://www.entiremind.com/u/{token}` in trial-end, follow-up, dunning, and subscription-ended SMS. **Never a login** — a token only authorizes opening a payment flow for its user; `/u/*` routes must never set a session.
- `GET /u/[token]` (public): upgrade intent → plan-choice interstitial (`UpgradePlanPicker` → `POST /api/upgrade-checkout` → Stripe Checkout); billing intent (past_due only) → 302 straight into the Stripe billing portal. Invalid/expired/errors degrade to `/auth?next=/dashboard/settings`.
- Checkout session creation shared between `/api/checkout` (authenticated) and `/api/upgrade-checkout` (tokenized) via `src/lib/billing/checkout.ts`; SMS-driven sessions carry `metadata.source = 'sms-upgrade-link'`.
- Success lands on `/welcome-back` (public; fulfillment is webhook-driven, no browser session needed).
- Expiry: 60 days (upgrade), 14 days (billing). `/u/*` gets `Cache-Control: no-store` + `X-Robots-Tag: noindex` via next.config.
- **Requires env var `UPGRADE_LINK_SECRET`** (32+ random bytes, e.g. `openssl rand -base64 32`). If unset, messages fall back to the settings URL — sends never fail.

**Shareable archetype pages (`src/app/archetype/[slug]/`):**

- Public, statically generated pages for the four archetypes — generic copy only (`ARCHETYPE_PUBLIC` in `src/lib/persona/content.ts`), zero user data. Invalid slugs 404 (`dynamicParams = false`).
- `opengraph-image.tsx` renders the share card per archetype via `next/og` (params is a Promise in Next 16 — must be awaited).
- `ShareArchetypeButton` (native share sheet + clipboard fallback) on the onboarding reveal step and the dashboard persona card.
- Attribution: CTA links `/?src=share-{slug}`; waitlist modals pass `source` through; leads API validates against `^share-(visionary|alchemist|seeker|phoenix)$` and defaults to `landing_page` otherwise. Query share-driven signups via `leads.source LIKE 'share-%'`.

#### Curated Quote Library + Weekly Email Editions

Curated, themed quote library feeding the `quote` SMS content type and a dashboard card, plus an AI-drafted weekly email pushed to ActiveCampaign as a draft campaign.

- **Database migration**: `supabase/migrations/022_quotes_and_weekly_editions.sql`

**Quote library (`quotes` table + `src/lib/quotes/`):**

- 8 themes aligned with manifestation topics: abundance, confidence, trusting-the-process, gratitude, resilience, love, purpose, presence
- Migration seeds a ~12-quote public-domain fallback; the real library is built by `scripts/import-quotes.ts` (`npx tsx scripts/import-quotes.ts [--source zenquotes|quotable] [--target 200]`) — fetches from ZenQuotes (Quotable dataset fallback), filters to ≤120 chars, categorizes via tag map + Haiku batch pass (rejects off-brand quotes), inserts with `source`/`source_tags`
- ZenQuotes attribution: free tier requires "Quotes via ZenQuotes.io" on surfaces displaying imported quotes (check `quotes.source`)
- When `selectContentType` picks `quote`, `generateMessageForUser` pulls from the library (matched to persona `intention_category` via `mapCategoryToQuoteThemes`), formatted `"text" — Author`; excludes the user's last 20 sent quotes via `messages.quote_id`; falls back to the LLM path if the library is empty
- Dashboard: `QuoteOfTheDay` card on `/dashboard` — deterministic per user per day (`pickDeterministicQuote`). It reads as distinct from the message cards through the serif setting, not a different accent colour.
- Founder curates by flipping `quotes.active` in Supabase

**Weekly email editions (`weekly_editions` table + `src/lib/editions/`):**

- Monday cron `/api/cron/weekly-edition-draft` (16:00 UTC): rotates to the least-recently-used theme, picks 3 library quotes (excluding the last 8 editions' quotes), drafts title/intro/reflection/question via direct Anthropic call (`ANTHROPIC_EDITION_MODEL`, default `claude-sonnet-4-6`), renders branded HTML (`src/lib/email-campaigns/template.ts`), and pushes it into the email provider as a **draft campaign**
- **Nothing is ever auto-sent** — the founder reviews, tweaks, and sends from the provider's UI; the provider owns list management, unsubscribe compliance, and delivery
- Daily cron `/api/cron/sync-email-contacts` (13:00 UTC): upserts active users + waitlist leads into the provider list (tagged `user`/`lead`, deduped by email, user wins)
- Provider abstraction `src/lib/email-campaigns/` mirrors the SMS layer; ActiveCampaign is the only adapter (contact sync via v3 API; draft campaign creation via legacy v1 `message_add` + `campaign_create` because v3 cannot link a message to a campaign)

**Required env vars (ActiveCampaign):**

```
ACTIVECAMPAIGN_API_URL=https://youraccount.api-us1.com
ACTIVECAMPAIGN_API_KEY=your_api_key
ACTIVECAMPAIGN_LIST_ID=1
ACTIVECAMPAIGN_FROM_EMAIL=hello@entiremind.com
ACTIVECAMPAIGN_FROM_NAME=Entiremind   # optional, defaults to Entiremind
```

**Manual setup:** create the AC list, verify the sending domain (DKIM) in AC, set env vars in Vercel. Run migration 022 + the import script before the first Monday draft.

#### Marketing Content & Ads Engine (multi-brand)

AI content engine for paid ads (Meta-first) and organic social (Instagram, TikTok, YouTube). Multi-brand by design: every table is keyed by `brands` — Entiremind is seeded as the first brand; future projects are new rows, not code.

**Agentic loop:** trend research → campaign plan → copy/script → image (Gemini "Nano Banana", real) / video (Veo, stub) → founder review → publish/launch (platform adapters, placeholder credentials) → metrics → next week's plan.

**Approval model (enforced in code, not just config):**

- Paid ads ALWAYS require founder review — `terminalStatusFor()` in `src/lib/marketing/pipeline/generate.ts` plus a hard guard in `pipeline/publish.ts` (`reviewed_by` required for `target='ad'`)
- Organic channels have per-channel `publish_mode`: `require_approval` (default) or `auto_publish`; the channels API rejects `auto_publish` for `meta_ads`
- Meta ads are additionally created with `status: "PAUSED"` while `marketing_engine_config.ads_launch_paused` is true

**Dual production path (`content_pieces.production_mode`):**

- `ai_generated`: AI writes copy + generates the image; piece goes to review (or auto-schedule for organic auto_publish channels)
- `founder_filmed`: AI writes a talking-head script → status `awaiting_footage` → founder films and uploads (direct-to-storage via signed upload URL — videos exceed Vercel's ~4.5 MB body limit) → `pending_review`

**Manual control:** every creative field (headline, copy, caption, script, hashtags, image_prompt, CTA, budget, schedule) is founder-editable at any pre-publish status via `PATCH /api/founder/marketing/content/[id]`; images can be regenerated from an edited prompt; pieces can be created fully by hand (`POST /api/founder/marketing/content` with `mode: "manual"`).

**Library (`src/lib/marketing/`):**

- `ai.ts` - `generateStrictJson()` (zod-validated JSON from the existing AI provider adapter; adapters now accept `maxTokens`)
- `prompts/` - campaign-plan, ad-copy, organic-post, video-script, trend-research, image-prompt (brand voice/visual guardrails injected everywhere)
- `media/` - `MediaGeneratorAdapter`; `providers/gemini.ts` (real, `GEMINI_API_KEY`, model `gemini-2.5-flash-image`), `providers/veo.ts` (stub); `storage.ts` uploads to the public `marketing-media` bucket (public so Meta/IG can fetch creative URLs)
- `publishers/` - `PublisherAdapter` registry keyed by platform; `providers/meta.ts` builds the real Marketing API chain (campaign → adset → adimage → adcreative → ad) and IG organic publish, logging placeholder requests + returning `stub_meta_*` ids until `META_*` env vars are set; TikTok/YouTube stubs
- `trends/` - AI trend research (real) + google-trends/tiktok-trends stub sources → `trend_snapshots`
- `pipeline/` - `plan.ts`, `generate.ts`, `regenerate.ts`, `publish.ts`, `metrics.ts`

**Founder UI:** `/dashboard/founder/marketing` (linked from the founder page) — brand selector, review queue (approve/reject/edit + regenerate image), "Awaiting your footage" filming queue with script + upload, campaign list with "Plan content now" / "Run trend research", schedule & published table with "Publish now", per-campaign performance, trend panel, channel settings. Components in `src/components/dashboard/marketing/`.

**API routes (founder-only, `src/app/api/founder/marketing/`):** brands (GET/POST, PATCH [id]), channels PATCH, campaigns (GET/POST, PATCH [id]), content (GET/POST, PATCH [id]), content/[id]/review, /upload (signed-URL two-step), /regenerate, /publish, and generate (modes: research | plan | generate). Shared guard: `requireFounder()` in `src/lib/auth/founder.ts`.

**Crons (all in vercel.json):**

- Marketing Planning: `0 11 * * 1` (weekly Monday) - trend research + plan per active brand
- Marketing Generate: `0 13 * * *` - drain draft pieces (batch cap `max_generations_per_run`, stale-claim reaper)
- Marketing Publish: `30 13 * * *` - publish scheduled pieces due now
- Marketing Metrics: `0 14 * * *` - pull daily metrics into `content_metrics`

**Config:** `marketing_engine_config` singleton (enabled, weekly_pieces_per_brand, batch caps, default budget, ads_launch_paused, video_enabled, image/video provider) — founder-tunable from Supabase without deploy.

**Database (migration 024):** `brands`, `brand_channels`, `trend_snapshots`, `marketing_campaigns`, `content_pieces` (status lifecycle: draft → generating → [awaiting_footage →] pending_review → approved/rejected → scheduled → publishing → published|launched|failed), `media_assets`, `content_metrics`, `marketing_engine_config`, plus the public `marketing-media` storage bucket.

**Required env vars (marketing engine):**

```
GEMINI_API_KEY=...            # real — Nano Banana image generation
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image  # optional

# Placeholders until platform apps are approved (adapters stub until set):
META_ACCESS_TOKEN=
META_AD_ACCOUNT_ID=
META_PAGE_ID=
META_IG_BUSINESS_ID=
META_API_VERSION=v21.0        # optional
TIKTOK_ACCESS_TOKEN=
TIKTOK_ADVERTISER_ID=
YOUTUBE_CLIENT_ID=
YOUTUBE_CLIENT_SECRET=
YOUTUBE_REFRESH_TOKEN=
```

**Not yet wired (placeholders in place):** Veo video generation, live Meta/TikTok/YouTube API calls (Meta needs app review + Business verification: `ads_management`, `pages_manage_ads`, `instagram_content_publish`), live trend sources, real metrics pulls.

#### Public Archetype Quiz + SEO Plumbing + Site Config (July 2026)

Migration: `025_public_quiz_leads.sql`.

**Public quiz (`/quiz`, no auth):**

- Same eight tap screens as the authed `ArchetypeFlow` — identical step components, `questions.ts` config, and pure `scoreProfile()`; only the ending differs, built on the design-philosophy "partial value before contact capture" principle: taps → **partial reveal** (archetype name + hook line — the feel-seen moment) → **email gate** (name/phone/SMS-consent optional, honeypot field) → **full reveal** (same `buildRevealContent()` reading onboarding users get) + share
- Components in `src/components/quiz/`; sessionStorage persistence so refresh keeps progress; quiz share copy in `src/lib/persona/share.ts` (archetype-level only — inner-critic content never appears in public copy; unit-tested)
- API `POST /api/quiz/lead` — zod-validated, server re-runs `scoreProfile()` (client results never trusted), **upserts on `leads.email`**: retakes refresh quiz fields but never clobber original `source`, revoke prior `sms_consent`, or overwrite a stored phone. New leads get `source='quiz'` (or validated `share-{slug}`)
- Share attribution loop: `/archetype/[slug]` CTAs now link `/quiz?src=share-{slug}`; the gate forwards `source`; funnel queries see `landing_page` / `quiz` / `share-*`
- Analytics: `quiz_start`, `quiz_step`, `quiz_partial_reveal`, `quiz_gate_submit` (also fires GA4 `generate_lead` with `lead_source: quiz`), `quiz_complete`, `quiz_share_click` in `src/lib/analytics.ts`
- ActiveCampaign contact sync tags quiz leads `quiz-lead` + `archetype-{slug}` — nurture automations segment in AC, no code
- `leads` columns added (migration 025): `archetype`, `quiz_answers`, `quiz_version`, `quiz_completed_at`

**SEO plumbing:**

- `src/app/sitemap.ts` (public pages + quiz + 4 archetype pages), `src/app/robots.ts` (disallow /dashboard, /onboarding, /auth, /api, /u), `src/app/opengraph-image.tsx` (site-default OG card), full `metadataBase`/OpenGraph/Twitter defaults in `layout.tsx`

**Site config (`src/config/site.ts`):**

- `siteConfig` (name, tagline, description, url, supportEmail, keywords, gtmId) + `absoluteUrl()` — the templating seed for future business ideas. New code imports it; existing hardcoded "Entiremind" strings migrate opportunistically when files are touched.

### Not Yet Implemented

- Hourly send cadence honoring `preferred_send_hour` (waiting on Vercel Pro)
- True timezone-aware delivery (Phase 2)
- Embedding-based reply retrieval for richer prompts (Phase 3)
- Bandit-style content selection replacing rules (Phase 3)
- User-facing insights surface ("here's what we've noticed") (Phase 3)
- Live Meta/TikTok/YouTube publishing (adapters stub until platform app approval)
- Veo video generation (stub)
- `/api/cron/reconcile-enrichment` is built but unscheduled (Vercel cron-slot limit)

**Not a gap — a decision:** autonomous intention updates are *not* on this list and never
will be. See "Intentions are the user's" above.

#### Technique Playbook

A curated, founder-editable library of distilled thinking-tools (from books like _Designing Your Life_, _Don't Believe Everything You Think_, _The Mountain Is You_, neuroscience-of-manifestation) stored as **prompt recipes** the daily-SMS engine injects, matched to a user's cognitive-distortion profile + current state. Internal-only — never shown to users.

- **Database migration**: `supabase/migrations/023_techniques.sql`
- **House stance**: `docs/methodology.md` — "thoughts are material, not master"; enact-don't-teach; IP hygiene (own names, no branded exercises, `source_*` internal-only); `gentle` safety flag.

**Selection (`src/lib/techniques/`):**

- `pickTechniqueForUser(context, contentType)` in `generateMessageForUser` after content-type selection (past the quote fast-path); returns `null` (probability roll, empty library, or no eligible match) → generic prompt path runs unchanged (zero regression)
- Rolls `technique_apply_probability` (default 0.50; 0 disables); hard filters (content type · `gentle` when struggling/silent · tone compat · exclude last `technique_no_repeat_count`); scores `+3` distortion overlap, `+2` sentiment fit, `+1` category, `+priority`, `+jitter`
- When a technique is picked, `buildUserPrompt(context, contentType, technique)` replaces the generic content-type instruction with a recipe frame ("turn into ONE question that enacts the approach — never name or explain it"); all persona/memory/reply blocks still stack
- Every send tagged `messages.technique_id` (via `SendSmsOptions.techniqueId` / `GeneratedMessage.techniqueId`) → per-technique reply rate for free
- Config knobs on `content_selection_config`: `technique_apply_probability`, `technique_no_repeat_count`

**Curation:**

- `scripts/digest-techniques.ts <notes.md>` — paste book takeaways (+ `Source: Title — Author`), Sonnet drafts technique rows in house voice with IP rules, inserts as **`status='active'`** — running the script IS the decision to use them; there is no second approval step
- Founder dashboard "Technique Playbook" section (`/dashboard/founder`): list + per-technique sends/reply-rate, edit-in-place, retire/create. Review happens **after** the fact — retire what doesn't land. API `src/app/api/founder/techniques/route.ts` (create/update/activate/retire, founder-gated)
- Rails that still hold regardless: `gentle` filtering governs what reaches struggling/silent users, and `technique_apply_probability = 0` disables the system instantly
- 10 seed techniques ship active in migration 023, one per distortion family

**Deferred to v2:** signal-weighted (bandit) selection, reply-rate-by-distortion cross-tabs, A/B recipe variants.

#### Message modes — the "feeling seen" axis (migration 026)

A rhetorical-stance axis for daily prompts, **orthogonal to `content_type`**. `content_type`
picks the topic; `message_mode` picks how the message stands:

| Mode | What it does |
|---|---|
| `question` | ends with a question — the historical default |
| `mirror` | declaratively reflects a specific thing they said, or a pattern |
| `callback` | references something from weeks ago and contrasts it with now |
| `attunement` | one grounded statement that lands, with no question at all |

- Selection: `selectMessageMode` / `decideMessageMode` in `src/lib/ai/prompts.ts`; every send
  is tagged `messages.message_mode` (NULL for acks, recaps, reconnects and other non-prompts),
  so reply-rate-by-mode accrues for free
- **Techniques and modes are mutually exclusive per message** — when a technique is active,
  mode selection returns `question` so the message isn't transformed twice
  (`prompts.ts` `decideMessageMode`, `techniqueActive` branch)
- Config knobs on `content_selection_config`: `feeling_seen_enabled`, `mirror_target_per_week`
  (default 2), `callback_target_per_week` (default 1), `mode_char_ceiling` (default 300 — modes
  are allowed to run past the 160-char SMS norm)
- Optional own model via `ANTHROPIC_FEELING_SEEN_MODEL`; unset falls back to the adapter default
- **Shipped dark and later switched on.** `feeling_seen_enabled` defaulted to `false` from
  migration 026 (July) until migration **029** flipped it, so every send in between was
  `question`. If prompts suddenly read differently, this is why.
- Migration 026 seeded a `system_prompts` row, *"Craft pass v1 (feeling-seen)"* — it adds
  concrete exemplars and bans flat template shapes (e.g. "Good morning, Alex. What's one
  thing you'd like to notice today?"). The migration inserts it **inactive**, but in *this*
  production database it was **activated on 2026-07-25** and has driven every daily prompt
  since. `loadActiveSystemPrompt()` (`src/lib/ai/system-prompt.ts`) falls back to the
  built-in `SYSTEM_PROMPT` constant only when no row is active — which is no longer the case
  here. Check `system_prompts` before assuming the constant in `prompts.ts` is what shipped.
- Note the interaction: the craft pass deliberately drops the unconditional "end with a
  question" mandate, because stance is carried per `message_mode`. That was inert while
  `feeling_seen_enabled` was false (every send was `question`, and `getModeInstruction`
  supplies the question instruction itself). Migration 029 is what makes it matter.
- Pure decision logic unit-tested in `src/lib/ai/mode.test.ts`

#### Founder messaging simulator (migration 021)

Test the whole pipeline against fake people without sending a single SMS.

- **`/dashboard/founder/simulator`**; engine in `src/lib/simulator/` (`engine.ts`, `persona.ts`,
  `personas.ts`, `guard.ts`)
- Test personas are **real rows in the real tables**, flagged `users.is_test`, so the simulator
  exercises the actual production path — context building, content selection, mode selection,
  enrichment, signals, memory compaction — and never calls the SMS provider
- `is_test` is service-role-only (migration 017 restricted the user-writable column list), and
  the `detect-silence` and `weekly-memory` crons both exclude test personas so they don't
  double-track simulated activity
- Ledger: `sim_runs` + `sim_days` with per-day debug payloads — the "why" drawer showing which
  content type, mode and technique were chosen and what drove each choice
- **`system_prompts`** — versioned generation prompts, one active row. **Production generation
  is byte-identical to the built-in default until a version is explicitly activated**, which is
  what makes the simulator safe to A/B in.

#### Testimonial capture (migration 018)

- Founder asks a high-engagement user for a one-line testimonial by SMS
  (`content_type = 'testimonial_request'`); the user's next reply is captured in `testimonials`
- `src/components/dashboard/testimonial-review.tsx` on `/dashboard/founder`; API
  `src/app/api/founder/testimonials/route.ts`
- **Publishing requires the user's explicit consent confirmation.** This is a consent gate, not
  a throughput gate — it stays. We do not publish a person's words because a model classified
  them as positive.

#### Founder funnels

- `founder-conversion-funnel.tsx` — acquisition: leads → signups → onboarded → paid, overall and
  per source (`landing_page` / `quiz` / `share-{archetype}`). Computed server-side in
  `src/lib/founder/conversion-funnel.ts`
- `founder-onboarding-funnel.tsx` — drop-off across the 15 onboarding screens in order, with the
  distinct-user count reaching each step and its share of starts, from `onboarding_step_events`

#### The Space (`/space`) — affirmations under a night sky

A full-bleed, mobile-first place users go _deliberately_ to sit with their own affirmations
under a drifting, twinkling starfield. The one surface in the product with no timer, no
session count, and no completion state — you arrive, you breathe, you leave, and nothing
tracks whether you came back.

**The sky accumulates, and that is the point.** A sparse ambient starfield seeded from the
user's id, plus **one bright warm star per affirmation**, each placed by its own id hash.
Saving an affirmation ignites its star; it then stays in the same spot on every future
visit. (An interactive breathing mandala shipped first and was replaced — the sky reads
better and carries the endowment idea more literally.)

- **Database migration**: `supabase/migrations/028_affirmations.sql` (`affirmations` table; RLS
  `auth.uid() = user_id`). Deliberately **no** sessions/visits table — nothing that could grow
  into a streak. `affirmations.source` (`user` | `ai_draft`) is a founder-side learning signal
  only, never shown to the user.

**Route + access:**

- `/space` is a _sibling_ of `/dashboard`, not a child, so it escapes the dashboard shell
  (sidebar, cream ground, max-width column) and runs `100dvh` full-bleed with safe-area insets
- Gated identically to `/dashboard`: `/space` is named in **both** `resolveRouteRedirect`
  (`src/lib/supabase/redirect-rules.ts`) and `isRouteWithRules` (`src/lib/supabase/proxy.ts`) —
  omitting the second means `isOnboarded` is always false and onboarded users get bounced to
  `/onboarding`. Also `disallow`ed in `src/app/robots.ts`
- Entry points: sidebar nav item ("The Space") + `SpaceEntryCard` on `/dashboard` (a static
  inline-SVG star preview with a `.star-twinkle` CSS keyframe — no canvas on the dashboard)

**The sky (`src/components/space/starfield-sky.tsx` + `src/lib/space/`):**

- One canvas, one rAF loop, **zero React state written per frame**. The breath is published to
  CSS as a `--breath` custom property on the surface element; the affirmation's opacity is a
  plain `calc()` off it. React hears from the loop once per completed breath (`onCycle`) and on tap
- `breath.ts` — 4s inhale / 2s hold / 6s exhale / 1s rest (13s cycle). The eased 0→1→0 amplitude
  lifts the brightness of the whole field together, so the sky inhales as one organism rather
  than as a few hundred independently-blinking points
- `starfield.ts` — `buildAmbientSky()` (220 stars, depth cubed so most are faint) and
  `starForAffirmation(id)`. `AFFIRMATION_ALPHA_FLOOR` (0.95) sits above the ambient ceiling
  **by construction**, so a backdrop star can never outshine one of the user's own — unit-tested
  across seeds rather than left to luck. Every `Star` carries a stable `id`
- `render.ts` — the pure drawing pass, split out so it can be exercised against a mock 2D
  context (`render.test.ts`). A canvas that draws nothing looks identical to one that works,
  so draw calls, coordinate finiteness and the per-frame `DRAW_BUDGET` (400 ops) are asserted
  directly
- **Parallax + wrapping**: `wrapUnit()` wraps every drawn position into 0..1, so panning is
  endless and a drag can never run off the edge into empty black. Depth scales how far each
  star moves, which is the entire illusion of depth
- **Glows are pre-rendered sprites**, not arcs. A flat-alpha disc leaves a hard edge that reads
  as a grey ring around the star; a real gradient per star would mean hundreds of
  CanvasGradient allocations per frame. Two 64px sprites (white + warm) are built once by the
  component and blitted scaled
- **Touch/drag**: Pointer Events only, `touch-action: none` (a vertical drag pans the sky
  instead of scrolling the page). Drag pans with a short damped coast; a held finger flares
  nearby stars via a squared-Lorentzian falloff — the plain form has a long tail that lifts the
  whole sky whenever you touch anywhere, which reads as a global brightness bug
- Tap (<260ms, <12px travel) advances the affirmation; drags never do
- **Ignition** (`IGNITE_MS` 2200): an `Ignition` references its star by **`starId`, never by
  object reference**. `starForAffirmation` returns a fresh object each call, so identity
  matching fails silently — the flare simply never draws, with nothing to debug. This bit once;
  `render.test.ts` has a regression guard that builds the ignition from the id alone
- Perf: DPR capped at 2, rAF paused on `visibilitychange` (clock rolled forward on return so the
  breath resumes mid-stride), glows only on the brightest ~30 stars
- `prefers-reduced-motion: reduce` → no twinkle, no drift, no pan, no flare, no glow sprites;
  ignition becomes a fade-in and the breath survives as brightness only

**Affirmations:**

- Server actions in `src/lib/affirmations/actions.ts` (RLS-scoped `createClient`, never service-role).
  Pure helpers + `MAX_ACTIVE_AFFIRMATIONS` (30) live in `src/lib/affirmations/index.ts` — a
  `"use server"` file may only export async functions
- `draftAffirmations()` builds context via `buildUserContext()` and returns 3–5 suggestions
  **unsaved**; the user keeps what lands and discards the rest. Prompt in
  `src/lib/ai/prompts/affirmations.ts` (present tense, first person, no "I will", no hustle, no
  outcome promises)
- Drawer (`affirmation-drawer.tsx`) lives _inside_ `/space` as a sheet — leaving the surface to
  edit would break what the surface is for. Reorder is up/down chevrons, not drag-and-drop.
  Its `onCreated` callback is what fires the ignition, and its overlay is deliberately light
  (the sheet stays open on save, so an opaque scrim would play the payoff to nobody)
- **Never empty**: with no affirmations the space falls back to the user's active intention as the
  focus line, so day one is never a blank stage

**Shared refactor:** `generateStrictJson` / `StrictJsonError` moved from `src/lib/marketing/ai.ts`
to `src/lib/ai/json.ts` (they were never marketing-specific); the old path re-exports.

---

## Deployment

### Vercel Configuration

**Project**: `blairs-projects-7e709a29/2026-entiremind`

**Required Environment Variables (set in Vercel Dashboard):**

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY

# SMS (Twilio)
TWILIO_ACCOUNT_SID
TWILIO_AUTH_TOKEN
TWILIO_PHONE_NUMBER

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_MONTHLY_PRICE_ID
STRIPE_YEARLY_PRICE_ID

# Cron
CRON_SECRET

# SMS upgrade links (openssl rand -base64 32)
UPGRADE_LINK_SECRET

# AI (choose one provider)
AI_PROVIDER=anthropic  # or 'openai'
ANTHROPIC_API_KEY      # if using anthropic (default)
ANTHROPIC_MODEL=claude-sonnet-5           # daily prompt generation
ANTHROPIC_ENRICH_MODEL                    # optional; enrichment's own model (defaults Haiku, never inherits ANTHROPIC_MODEL)
OPENAI_API_KEY         # if using openai

# Admin
ADMIN_EMAIL

# Meta Conversions API (src/lib/meta/capi.ts; no-op until both are set)
META_PIXEL_ID
META_CAPI_ACCESS_TOKEN
META_CAPI_TEST_EVENT_CODE   # Preview only: routes events to Events Manager → Test Events
```

**Deploy Commands:**

```bash
vercel --prod          # Deploy to production
vercel                 # Deploy preview
vercel logs            # View deployment logs
```

### External Service Configuration

**Twilio Console** (Phone Numbers → Messaging):

- Webhook URL: `https://entiremind.com/api/sms/webhook/twilio`
- Method: POST

**Supabase Dashboard** (Authentication → URL Configuration):

- Site URL: `https://entiremind.com`
- Redirect URLs: `https://entiremind.com/**`, `https://www.entiremind.com/**`
