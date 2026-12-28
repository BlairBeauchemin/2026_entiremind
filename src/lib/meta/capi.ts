import { createHash, randomUUID } from "node:crypto";
import { after } from "next/server";

/**
 * Meta Conversions API: server-side copies of the conversions the browser
 * Pixel (in GTM) also reports. Each event carries an event_id; when the
 * browser and the server send the same name + id, Meta counts it once.
 *
 * Never throws and never blocks the caller's work: with META_PIXEL_ID or
 * META_CAPI_ACCESS_TOKEN unset it does nothing, and a failed request is only
 * logged. Kept apart from META_ACCESS_TOKEN, which is the marketing engine's
 * token for publishing ads (src/lib/marketing/publishers).
 */

const DEFAULT_API_VERSION = "v21.0";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What the browser tells us about itself: Meta's cookies, IP, user agent. */
export interface MetaContext {
  fbp?: string;
  fbc?: string;
  ip?: string;
  userAgent?: string;
}

/**
 * Who the event is about. There is deliberately no phone field: the privacy
 * policy's SMS section (the wording approved for Twilio A2P 10DLC) promises
 * that no mobile information is shared with third parties for marketing, so
 * phone numbers never go to Meta, hashed or not.
 */
export interface MetaUser extends MetaContext {
  email?: string | null;
  /** The name they typed, if any; split and hashed before sending. */
  name?: string | null;
  /** Our own id for the person (users.id); hashed before sending. */
  externalId?: string | null;
}

export interface MetaEvent {
  eventName: "Lead" | "StartTrial" | "Purchase";
  eventId: string;
  eventSourceUrl?: string;
  user: MetaUser;
  customData?: Record<string, string | number>;
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Meta wants names lowercase with no punctuation: "Mary-Ann O'Neil" → maryann, oneil. */
function normalizeNames(name: string): { first?: string; last?: string } {
  const words = name
    .normalize("NFC")
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{M}\p{N}]/gu, ""))
    .filter(Boolean);
  return {
    first: words[0],
    last: words.length > 1 ? words[words.length - 1] : undefined,
  };
}

/** A client-supplied event id, if it is a UUID; otherwise a fresh one. */
export function eventIdOrNew(candidate: unknown): string {
  return typeof candidate === "string" && UUID.test(candidate)
    ? candidate
    : randomUUID();
}

type HeaderSource = { get(name: string): string | null };
type CookieSource = { get(name: string): { value: string } | undefined };

/**
 * The ad click id in Meta's `_fbc` format, built from the page's own URL. The
 * Pixel normally stores it in a cookie; this covers visitors whose browser
 * blocked the Pixel but who sign up on the page the ad opened.
 */
function clickIdFromUrl(url: string | null): string | undefined {
  if (!url) return undefined;
  try {
    const fbclid = new URL(url).searchParams.get("fbclid");
    return fbclid ? `fb.1.${Date.now()}.${fbclid}` : undefined;
  } catch {
    return undefined;
  }
}

/** Meta's browser cookies and the request's IP and user agent. */
export function metaContextFrom(
  headers: HeaderSource,
  cookies: CookieSource,
): MetaContext {
  const forwardedFor = headers.get("x-forwarded-for");
  const ip = forwardedFor
    ? forwardedFor.split(",")[0].trim()
    : (headers.get("x-real-ip") ?? undefined);
  return {
    fbp: cookies.get("_fbp")?.value || undefined,
    fbc: cookies.get("_fbc")?.value || clickIdFromUrl(headers.get("referer")),
    ip: ip || undefined,
    userAgent: headers.get("user-agent") || undefined,
  };
}

export function buildUserData(
  user: MetaUser,
): Record<string, string[] | string> {
  const data: Record<string, string[] | string> = {};
  if (user.email && user.email.trim())
    data.em = [sha256(normalizeEmail(user.email))];
  if (user.name) {
    const { first, last } = normalizeNames(user.name);
    if (first) data.fn = [sha256(first)];
    if (last) data.ln = [sha256(last)];
  }
  if (user.externalId) data.external_id = [sha256(user.externalId)];
  // These four go unhashed: Meta matches them as they are.
  if (user.fbp) data.fbp = user.fbp;
  if (user.fbc) data.fbc = user.fbc;
  if (user.ip) data.client_ip_address = user.ip;
  if (user.userAgent) data.client_user_agent = user.userAgent;
  return data;
}

export function buildPayload(event: MetaEvent, testEventCode?: string) {
  return {
    data: [
      {
        event_name: event.eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: event.eventId,
        action_source: "website",
        ...(event.eventSourceUrl
          ? { event_source_url: event.eventSourceUrl }
          : {}),
        user_data: buildUserData(event.user),
        ...(event.customData ? { custom_data: event.customData } : {}),
      },
    ],
    ...(testEventCode ? { test_event_code: testEventCode } : {}),
  };
}

export async function sendMetaEvent(event: MetaEvent): Promise<void> {
  const pixelId = process.env.META_PIXEL_ID;
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN;
  if (!pixelId || !accessToken) return;

  const version = process.env.META_API_VERSION || DEFAULT_API_VERSION;
  const url = `https://graph.facebook.com/${version}/${encodeURIComponent(
    pixelId,
  )}/events?access_token=${encodeURIComponent(accessToken)}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        buildPayload(event, process.env.META_CAPI_TEST_EVENT_CODE || undefined),
      ),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(
        `Meta CAPI ${event.eventName} failed (${response.status}):`,
        detail.slice(0, 500),
      );
    }
  } catch (error) {
    console.error(`Meta CAPI ${event.eventName} error:`, error);
  }
}

/**
 * Send after the response has gone out, so Meta never slows the visitor (or
 * Stripe) down. Scheduling itself can never fail the caller: outside a
 * request scope (tests, scripts) it just sends in the background.
 */
export function queueMetaEvent(event: MetaEvent): void {
  try {
    after(() => sendMetaEvent(event));
  } catch {
    void sendMetaEvent(event);
  }
}
