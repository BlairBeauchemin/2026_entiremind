# CLAUDE.md

Entiremind is an SMS-based manifestation companion: one prompt a day by text; it reads
the reply, remembers it, and adapts the next one. Product context: `PRODUCT.md`. Visual
system: `DESIGN.md`. How each feature is built: `docs/system-reference.md` (read the
relevant section before working in an area). Planning: `docs/roadmap.md`.

This file holds only rules and facts the code can't show.

## Non-negotiables

**Intentions are written by the user and nobody else** — not the model, not the founder,
not a cron. The system may notice drift and tell the user, or steer the day's prompt,
but never edits the intention, and there is no "approve" action.
`src/lib/intentions/authorship.test.ts` enforces this with an allow-list of the only
writers; if it fails, the test is right.

**The system runs itself.** A feature that needs the founder to approve each instance
before it reaches a user is a bug. Tuning happens through config tables
(`content_selection_config`, `marketing_engine_config`), not approval queues. Only these
stay gated:

- paid ad launches (`reviewed_by` required in `src/lib/marketing/pipeline/publish.ts`)
- organic social posts (`brand_channels.publish_mode`, default `require_approval`)
- weekly email editions (pushed to ActiveCampaign as drafts, never auto-sent)
- testimonials (published only after the user explicitly consents)

**User-facing changes** pass the "trusted-friend test" in `docs/design-philosophy.md`:
no fake urgency, shame, dark patterns, streaks or leaderboards. `DESIGN.md` is the only
visual authority — don't restate its values elsewhere.

## How we work

- `main` deploys straight to production (www.entiremind.com) and real people get texts
  from it. All changes reach `main` through a pull request the founder merges.
- CI runs `typecheck`, `lint:check` and `test:run` on every PR; a Stop hook runs
  typecheck + tests before a session ends when code changed.

## Gotchas

- **Live prompt ≠ code default.** A `system_prompts` row ("Craft pass v1") has been
  active in production since 2026-07-25 and drives every daily prompt; the
  `SYSTEM_PROMPT` constant in `prompts.ts` is only the fallback.
- **SMS consent is tied to the Twilio approval.** The approved flow is the pop-up in
  `waitlist-modal-single.tsx` (full page on branch `claude/landing-sms-consent-flow`);
  the live waitlist is email-only. Changing the consent flow may need Twilio re-approval.
- **Migration numbers:** several files carry a stale number in their header comment.
  The filename is the truth.
- **Enrichment has its own model** (`ANTHROPIC_ENRICH_MODEL`, default Haiku) and must
  never inherit `ANTHROPIC_MODEL`; sharing it once silently broke enrichment.
- **Webhooks use `www.entiremind.com`** — the bare domain 307-redirects and they fail.
- **Gated routes** (like `/space`) must be listed in both `resolveRouteRedirect`
  (`src/lib/supabase/redirect-rules.ts`) and `isRouteWithRules`
  (`src/lib/supabase/proxy.ts`), or onboarded users get bounced to `/onboarding`.
- **Upgrade links** (`/u/[token]`) only open a payment flow; they must never log anyone in.
- **`"use server"` files** may only export async functions.
- **Built but not live:** `/api/cron/reconcile-enrichment` (unscheduled), the
  `preferred_send_hour` setting (all sends go at 7:45 AM Pacific), and the
  Meta/TikTok/YouTube/Veo adapters (stubs).
