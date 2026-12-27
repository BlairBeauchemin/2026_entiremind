import { after } from "next/server";
import { normalizeEmail, sha256 } from "@/lib/meta/capi";

/**
 * TikTok Events API (2.0): server-side copies of the conversions the browser
 * pixel (in GTM) also reports. When both send the same event name + event_id,
 * TikTok counts it once. The sibling of src/lib/meta/capi.ts, same rules.
 *
 * Never throws and never blocks the caller's work: with TIKTOK_PIXEL_ID or
 * TIKTOK_EVENTS_API_TOKEN unset it does nothing, and a failed request is only
 * logged. Kept apart from TIKTOK_ACCESS_TOKEN, which is the marketing
 * engine's token for publishing (src/lib/marketing/publishers).
 */

const ENDPOINT = "https://business-api.tiktok.com/open_api/v1.3/event/track/";

/** What the browser tells us about itself: TikTok's ids, IP, user agent. */
export interface TikTokContext {
  /** TikTok's browser cookie, `_ttp`. */
  ttp?: string;
  /** The ad click id. The GTM base tag keeps it in a `ttclid` cookie. */
  ttclid?: string;
  ip?: string;
  userAgent?: string;
}

/**
 * Who the event is about. As with Meta (see MetaUser), there is deliberately
 * no phone field: phone numbers never go to ad platforms, hashed or not.
 */
export interface TikTokUser extends TikTokContext {
  email?: string | null;
  /** Our own id for the person (users.id); hashed before sending. */
  externalId?: string | null;
}

export interface TikTokEvent {
  eventName: "Lead" | "StartTrial" | "Purchase";
  eventId: string;
  pageUrl: string;
  user: TikTokUser;
  properties?: Record<string, unknown>;
}

type HeaderSource = { get(name: string): string | null };
type CookieSource = { get(name: string): { value: string } | undefined };

function clickIdFromUrl(url: string | null): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).searchParams.get("ttclid") || undefined;
  } catch {
    return undefined;
  }
}

/** TikTok's browser ids and the request's IP and user agent. */
export function tiktokContextFrom(
  headers: HeaderSource,
  cookies: CookieSource,
): TikTokContext {
  const forwardedFor = headers.get("x-forwarded-for");
  const ip = forwardedFor
    ? forwardedFor.split(",")[0].trim()
    : (headers.get("x-real-ip") ?? undefined);
  return {
    ttp: cookies.get("_ttp")?.value || undefined,
    // The page's own URL still carries the click id when the visitor signs up
    // on the page the ad opened, even if the cookie was blocked.
    ttclid:
      cookies.get("ttclid")?.value || clickIdFromUrl(headers.get("referer")),
    ip: ip || undefined,
    userAgent: headers.get("user-agent") || undefined,
  };
}

export function buildUser(user: TikTokUser): Record<string, string> {
  const data: Record<string, string> = {};
  if (user.email && user.email.trim())
    data.email = sha256(normalizeEmail(user.email));
  if (user.externalId) data.external_id = sha256(user.externalId);
  // These four go unhashed: TikTok matches them as they are.
  if (user.ttp) data.ttp = user.ttp;
  if (user.ttclid) data.ttclid = user.ttclid;
  if (user.ip) data.ip = user.ip;
  if (user.userAgent) data.user_agent = user.userAgent;
  return data;
}

export function buildPayload(
  event: TikTokEvent,
  pixelId: string,
  testEventCode?: string,
) {
  return {
    event_source: "web",
    event_source_id: pixelId,
    ...(testEventCode ? { test_event_code: testEventCode } : {}),
    data: [
      {
        event: event.eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: event.eventId,
        user: buildUser(event.user),
        page: { url: event.pageUrl },
        ...(event.properties ? { properties: event.properties } : {}),
      },
    ],
  };
}

export async function sendTikTokEvent(event: TikTokEvent): Promise<void> {
  const pixelId = process.env.TIKTOK_PIXEL_ID;
  const accessToken = process.env.TIKTOK_EVENTS_API_TOKEN;
  if (!pixelId || !accessToken) return;

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Access-Token": accessToken,
      },
      body: JSON.stringify(
        buildPayload(
          event,
          pixelId,
          process.env.TIKTOK_EVENTS_TEST_CODE || undefined,
        ),
      ),
      signal: AbortSignal.timeout(8000),
    });
    // TikTok answers 200 even when it rejects an event; `code` 0 is success.
    const detail = await response.text().catch(() => "");
    let code: unknown;
    try {
      code = JSON.parse(detail).code;
    } catch {
      code = undefined;
    }
    if (!response.ok || code !== 0) {
      console.error(
        `TikTok Events API ${event.eventName} failed (${response.status}):`,
        detail.slice(0, 500),
      );
    }
  } catch (error) {
    console.error(`TikTok Events API ${event.eventName} error:`, error);
  }
}

/** Send after the response has gone out (see queueMetaEvent). */
export function queueTikTokEvent(event: TikTokEvent): void {
  try {
    after(() => sendTikTokEvent(event));
  } catch {
    void sendTikTokEvent(event);
  }
}
