# CLAUDE.md

Entiremind is a lightly magical, SMS-based manifestation companion: one prompt a day by
text, it reads the reply, remembers it, and adapts the next one. North Star: **unprompted
user replies**. Who it's for and why: `PRODUCT.md`. Visual system: `DESIGN.md`.

This file holds only what the code can't tell you. Feature-by-feature detail of what is
built lives in **`docs/system-reference.md`** — read the relevant section before working
in an area (content engine, billing, marketing engine, quiz, The Space, simulator…).

## Operating stance: the system runs itself

No human in the loop by default. A feature that needs the founder to approve each
instance before it reaches a user is a bug in the feature. Review happens *after* the
fact, against outcomes (reply rate per technique / mode, the drift log); the lever is a
config knob in `content_selection_config` or `marketing_engine_config`, not an approval click.

Exactly four gates remain:

| Gate | Why | Enforced at |
|---|---|---|
| Paid ad launches | Unattended spend | `src/lib/marketing/pipeline/publish.ts` — `reviewed_by` required for `target='ad'` |
| Organic social publishing | Brand voice, hard to unpublish | `brand_channels.publish_mode` (default `require_approval`) |
| Weekly email editions | CAN-SPAM exposure | pushed to ActiveCampaign as a **draft**; never auto-sent |
| The user's intention | It's theirs | below |

Also a consent gate, not a throughput gate: testimonials are published only after the
user explicitly confirms.

### Intentions are the user's

The intention is written by the user and nobody else — not the model, not the founder,
not a cron. The system may notice drift and *say so* (`recordIntentionShift` in
`src/lib/ai/memory.ts` texts the user once), and may steer the day's prompt
(`src/lib/ai/steer.ts`), but never edits the intention. There is deliberately no
"approve" action anywhere. Autonomous intention updates are a decision, not a gap.

`src/lib/intentions/authorship.test.ts` enforces this across every source file, with an
allow-list of the only writers. If it failed, the test is right. Adding to the allow-list
is a product decision, not a test fix.

## Product rules

- Every user-facing change: read `docs/design-philosophy.md` and pass the
  "trusted-friend test" — no fake urgency, shame framing, dark patterns or productivity
  theater. No streaks or leaderboards; one calm reflection cue ("You've reflected 12
  times") is allowed.
- Design: `DESIGN.md` is the only visual authority — don't restate token values
  elsewhere. "Daylight" world (cobalt on linen, printed not rendered): no dark mode, no
  gradients/glow/shadows/glass, radius 2px. The one exception is a place, The Space
  (`/space`), with its own night token ramp nothing else may use. Retired palette names
  (`text-navy`, teal, purple, cream) resolve to nothing on purpose — don't re-add aliases.
- SMS is the primary surface; the dashboard is minimal and calm.
- Recovery, billing and trial-end SMS are template-based on purpose, not AI-generated.

## Working conventions

- `main` auto-deploys to production (Vercel → www.entiremind.com) and real people get
  texts from it. Landing-page work happens on its own branch; it goes to `main` only when
  the founder says "push".
- Checks: `npm run typecheck`, `npm run lint:check`, `npm run test:run`. CI runs all
  three on every PR; a Stop hook runs typecheck + tests before a session ends when code
  changed.
- Use `siteConfig` / `absoluteUrl()` from `src/config/site.ts` in new code, not
  hardcoded "Entiremind" strings.

## Gotchas the code won't show you

**Production state differs from the code defaults**
- A `system_prompts` row, "Craft pass v1 (feeling-seen)", was **activated in production
  on 2026-07-25** and drives every daily prompt. The `SYSTEM_PROMPT` constant in
  `prompts.ts` is only the fallback — check `system_prompts` before assuming what shipped.
- `feeling_seen_enabled` was false until migration 029 switched it on; before that every
  send was `question` mode.
- The Twilio A2P 10DLC registration was approved for the SMS-consent pop-up
  (`waitlist-modal-single.tsx`; full page preserved on branch
  `claude/landing-sms-consent-flow`). The live waitlist is email-only. **Changing the
  SMS consent flow may need Twilio re-approval.**

**Migrations**: five branches once claimed "018" and were renumbered 018–024 at merge;
several files still carry a stale number in their header comment. **The filename is the
truth.**

**Models**: enrichment has its own model (`ANTHROPIC_ENRICH_MODEL`, default Haiku) and
must never inherit `ANTHROPIC_MODEL` (the daily-generation model, Sonnet). Sharing the
var once silently broke enrichment (thinking-on + timeout → null insights).

**Webhooks**: external webhooks (Stripe etc.) must use `www.entiremind.com` — the bare
domain 307-redirects and the webhook fails. Twilio is configured at
`https://entiremind.com/api/sms/webhook/twilio`.

**Routing**: a gated route like `/space` must be listed in **both** `resolveRouteRedirect`
(`src/lib/supabase/redirect-rules.ts`) and `isRouteWithRules`
(`src/lib/supabase/proxy.ts`) — missing the second bounces onboarded users to `/onboarding`.

**Upgrade links** (`/u/[token]`): a token only opens a payment flow for its user. It is
never a login — `/u/*` must never set a session.

**Server actions**: a `"use server"` file may only export async functions; put constants
and pure helpers in a sibling file (see `src/lib/affirmations/`).

**Built but not live**
- `/api/cron/reconcile-enrichment` exists but isn't scheduled (Vercel cron-slot limit);
  it can be run by hand with `CRON_SECRET`.
- `users.preferred_send_hour` is stored, but every send still goes out at 7:45 AM Pacific
  (hourly crons need Vercel Pro).
- Meta / TikTok / YouTube publishers and Veo video are stubs until platform approval;
  Meta ads are created `PAUSED` while `ads_launch_paused` is true.
- Historical `messages.provider = 'telnyx'` rows exist; Twilio is the only provider now.

**Attribution**: imported quotes from ZenQuotes require "Quotes via ZenQuotes.io" on any
surface that displays them (check `quotes.source`).

## Roadmap (founder, November 2026) — in order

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
2. **Wire up email** — email-only leads (`leads.phone IS NULL`) are promised "We'll email
   your invitation"; decide what a new signup receives (ActiveCampaign sync exists).
3. **Make ads** — `/lp/form`, `/lp/modal`, `/lp/phone-first` are ready as destinations.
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
