# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary:** roughly women 28–45 engaged in self-development — the audience already
reading, journaling, and using manifestation/astrology/mindfulness tools. This is the
market we design for, not a limit on who can join.

Their situation: they have a goal or a life change they genuinely want, and they have
already tried the app-shaped solutions (Headspace, Calm, journaling apps, habit
trackers) and let them lapse. The job is not "learn a technique" — it is *stay in
contact with what I said I wanted* on ordinary days, without another app to maintain
and without being made to feel behind.

The category is crowded and visually clichéd (Co-Star, The Pattern, Insight Timer,
Roxie). Design *against* that, rather than re-aiming the product.

## Product Purpose

Entiremind is an SMS-based manifestation companion. It texts a person a prompt, reads
whatever they text back, remembers it, and adapts the next prompt.

**Current stage: validating demand.** The product is pre-launch. The first goal is a
finished landing page and waitlist, to see whether people actually sign up. Only after
demand is shown does an MVP open to a first group of customers, to see how they react.
Work that serves the landing page and waitlist comes first.

Once people are using it, the signal that matters most is whether they text back.

## Positioning

The core idea a neighbouring product can't truthfully copy: **the product lives in the
text thread.** A reply is the whole interaction; silence is stored as a meaningful state
rather than a gap. The web dashboard exists for trust, reflection and control, not
engagement. The one deliberate exception is The Space (`/space`), a quiet place to sit
with your own affirmations — somewhere you choose to go, never something you're pulled
back to.

The house stance, from `docs/methodology.md`:

> **Thoughts are material, not master.** You don't obey your thoughts and you don't
> fight them — you choose which ones to feed, and you act to gather evidence for the
> life you're building.

This lets thought-skepticism and manifestation coexist, and rules out both
hustle-culture framing and uncritical woo.

## Operating Context

- The product is read **in the phone's native messages app**, between texts from real
  people: a message must survive a lock screen, one-handed, mid-morning.
- Today everyone gets one prompt a day at 7:45 AM Pacific. Before launch, members will
  choose their pace (from a few a week up to one a day — the FAQ already promises this).
- Silence is a first-class state: one gentle check-in that offers PAUSE, then a
  farewell and an automatic pause — never without warning, never nagging.

## Capabilities and Constraints

What is built: see `docs/system-reference.md`.

**Hard constraints:**

- **SMS is plain text, no emojis.** Aim for 160 characters; some message styles may
  run to 300. The brand must survive with no typography, colour or layout.
- **Pricing isn't public yet.** A 10-day free trial is built; the FAQ promises a price
  below "a couple of fancy coffees" a month. Recheck that copy when the price is set.
- Phone numbers are unique per account (needed for SMS routing).

**Starting SMS-only, not set in stone.** SMS is how we launch and what the positioning
rests on, but the surface may change based on how users react.

**Future direction (not scheduled):** physical journals and card decks once a user base
exists. Binding today: **the visual system must survive being printed** — no identity
that depends on gradients, glow or backlit colour.

## Brand Commitments

- **Name:** "Entiremind" is fixed. Its typographic treatment is open.
- **Voice:** calm, warm, lightly magical. Never hustle-culture, clinical, preachy, or
  productivity-flavoured. A companion, not a coach — it doesn't explain, teach or
  diagnose.
- **Enact, don't teach.** A technique is a way of *asking*, never a lesson. The user
  never sees a method named; they get one question that quietly does the work. If a
  line reads as advice, it's wrong.
- **The trusted-friend test** (`docs/design-philosophy.md`) governs every user-facing
  decision. Excluded outright: manufactured urgency or scarcity, shame or guilt as a
  lever, streaks, leaderboards, productivity theater, hidden costs, obscured
  pause/cancel, and dark patterns of any kind.
- **The four archetypes are permanent product structure:** The Visionary ("You see it
  before it exists"), The Alchemist ("You turn intention into motion"), The Seeker
  ("You know exactly what you're done with"), The Phoenix ("You rebuild through
  action"), with their named inner critics. Any visual system must give them a home.
- **Give before asking.** The public quiz (`/quiz`) delivers a partial reading before
  asking for an email. The homepage waitlist asks only for a first name and email.
- **IP hygiene:** techniques are informed by books, never copied. Sources stay internal.
- **Reference brand: Intelligent Change** (intelligentchange.com) for tone, copy and
  visual style — same audience, same "clarity, belief, consistent action" stance. Their
  commerce tactics (mystery-discount popups, struck-through prices, volume urgency) are
  *not* adopted.

## Evidence on Hand

**Pre-launch. There is no customer proof, and none may be invented.**

- No paying subscribers and no users — the founder is the only person receiving texts.
- No testimonials, follower counts, review stars or avatar rows until real ones exist.
  The empty slot in `src/components/landing-v2/sacred-hero.tsx` is deliberate.
- `/v2` (renders `landing-v2/*`) is a live but unlinked alternate landing page; `/`
  renders `landing/*`. A claim removed from one is not removed from the other.

**Real assets:** the archetype and inner-critic writing in `src/lib/persona/content.ts`,
the technique library, the curated quote library, and the methodology and
design-philosophy documents.

## Product Principles

1. **The reply is the product.** Once live, every decision is judged by whether it makes
   a real person more likely to text back — not opens, not sessions.
2. **Silence is information, never failure.** Non-response is answered gently, never
   punished or met with escalating pressure.
3. **Give before asking.** Real value lands before any request for contact details or
   payment.
4. **It must work as plain text.** Anything that only works with typography and colour
   is decoration on top of the product.
5. **Warmth is a constraint, not a tone.** The trusted-friend test can veto something
   that would convert better.
6. **The user authors their intention.** The system may notice drift and say so — once,
   gently. It never edits the intention, and neither does the founder.
7. **The system runs itself.** Nothing that reaches a user waits on a human to approve
   it; judgment is applied to outcomes and expressed as config. Four gates survive:
   paid ad launches, organic social publishing, weekly email sends, and testimonial
   publishing (the user's consent).

## Accessibility & Inclusion

- Dashboard type 18px+, WCAG AA contrast, semantic HTML, ARIA labels and visible focus
  states are the floor, not the ceiling.
- Motion respects `prefers-reduced-motion`.
- Mobile-first is a product fact: the audience is reached on a phone, in a messages app.
