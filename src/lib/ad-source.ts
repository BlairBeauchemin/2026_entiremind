import type { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Which ad or tagged link brought someone here.
 *
 * The middleware keeps the visit's UTM tags in our own cookie; signing up and
 * starting a trial copy it to `leads.ad_source` and `users.ad_source`, so cost
 * per customer and lifetime value can be worked out per ad. The latest tagged
 * visit wins; untagged visits never erase it.
 *
 * Stored: UTM tags, the platform a click id came from (never the id itself),
 * the first path and the time. Clicks from ordinary posts carry click ids too,
 * so a platform alone does not mean a paid ad: `utm_medium` says that.
 */

export const AD_SOURCE_COOKIE = "em_ad_source";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 90;
const MAX_VALUE_LENGTH = 200;

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;
const FIELDS = [...UTM_KEYS, "platform", "landing_page", "at"] as const;

const CLICK_ID_PLATFORMS: Record<string, string> = {
  fbclid: "meta",
  gclid: "google",
  gbraid: "google",
  wbraid: "google",
  ttclid: "tiktok",
};

export type AdSource = Partial<Record<(typeof FIELDS)[number], string>>;

/** The ad source in a page URL, or null when the visit isn't tagged. */
export function adSourceFromUrl(url: URL, now = new Date()): AdSource | null {
  const source: AdSource = {};
  for (const key of UTM_KEYS) {
    const value = url.searchParams.get(key)?.trim();
    if (value) source[key] = value.slice(0, MAX_VALUE_LENGTH);
  }
  const clickId = Object.keys(CLICK_ID_PLATFORMS).find((key) =>
    url.searchParams.get(key),
  );
  if (clickId) source.platform = CLICK_ID_PLATFORMS[clickId];
  if (Object.keys(source).length === 0) return null;

  source.landing_page = url.pathname.slice(0, MAX_VALUE_LENGTH);
  source.at = now.toISOString();
  return source;
}

/** Remember a tagged page visit. Call with the response being returned. */
export function rememberAdSource(request: NextRequest, response: NextResponse) {
  if (request.method !== "GET" || request.nextUrl.pathname.startsWith("/api/"))
    return;
  const source = adSourceFromUrl(request.nextUrl);
  if (!source) return;
  response.cookies.set(AD_SOURCE_COOKIE, JSON.stringify(source), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

type CookieSource = { get(name: string): { value: string } | undefined };

/** Read the cookie back. A browser can send anything, so keep known fields only. */
export function adSourceFromCookies(cookies: CookieSource): AdSource | null {
  const raw = cookies.get(AD_SOURCE_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const source: AdSource = {};
    for (const key of FIELDS) {
      const value = (parsed as Record<string, unknown>)[key];
      if (typeof value === "string" && value)
        source[key] = value.slice(0, MAX_VALUE_LENGTH);
    }
    return Object.keys(source).length > 0 ? source : null;
  } catch {
    return null;
  }
}

/**
 * Record the ad source on a lead or user that has none yet. Separate from the
 * signup's own write and never throws: losing it must not lose the signup.
 */
export async function saveAdSource(
  supabase: SupabaseClient,
  row: { table: "leads"; email: string } | { table: "users"; id: string },
  cookies: CookieSource,
): Promise<void> {
  const adSource = adSourceFromCookies(cookies);
  if (!adSource) return;
  try {
    const update = supabase.from(row.table).update({ ad_source: adSource });
    const { error } = await (
      row.table === "leads"
        ? update.eq("email", row.email)
        : update.eq("id", row.id)
    ).is("ad_source", null);
    if (error) console.error("Failed to save ad source:", error.message);
  } catch (err) {
    console.error("Failed to save ad source:", err);
  }
}
