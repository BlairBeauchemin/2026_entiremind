import type {
  CampaignContact,
  CreateDraftCampaignResult,
  DraftCampaignInput,
  EmailCampaignProviderAdapter,
  SyncContactsResult,
} from "../types";

/**
 * Resend adapter (plain fetch, no SDK).
 *
 * - Contacts go into one segment. Resend has no tags, so the labels are
 *   contact properties, which must exist in Resend before they are used.
 * - The weekly edition is a draft broadcast (`send: false`), scoped to a topic
 *   that is off by default: only people who opted in to it can receive it.
 *   A missing topic is an error here, because a broadcast without one goes to
 *   the whole segment.
 *
 * Env: RESEND_API_KEY (full access), RESEND_SEGMENT_ID, RESEND_WEEKLY_TOPIC_ID,
 *      RESEND_FROM (e.g. "Entiremind <hello@entiremind.com>"),
 *      RESEND_CONTACT_SYNC ("on" to let the daily cron copy contacts over)
 */

const API_URL = "https://api.resend.com";
const REQUEST_DELAY_MS = 100; // account limit: 10 requests/second
const REQUEST_TIMEOUT_MS = 10_000;

class ResendError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** One call to the Resend API. Throws on any failure. */
export async function resendRequest<T>(
  method: "GET" | "POST" | "PATCH",
  path: string,
  body?: unknown,
): Promise<T> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY not set");

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  // Every call counts toward the rate limit, so pace here, not per contact.
  await new Promise((r) => setTimeout(r, REQUEST_DELAY_MS));
  if (!res.ok) {
    const text = await res.text();
    throw new ResendError(
      res.status,
      `Resend ${method} returned ${res.status}: ${text.slice(0, 300)}`,
    );
  }
  return (await res.json()) as T;
}

async function contactExists(email: string): Promise<boolean> {
  try {
    await resendRequest("GET", `/contacts/${encodeURIComponent(email)}`);
    return true;
  } catch (err) {
    if (err instanceof ResendError && err.status === 404) return false;
    throw err;
  }
}

async function upsertContact(contact: CampaignContact, segmentId: string) {
  const topicId = process.env.RESEND_WEEKLY_TOPIC_ID;
  const firstName = contact.name?.trim().split(/\s+/)[0];
  // Never includes `unsubscribed`: someone who opted out stays opted out.
  const fields = {
    ...(firstName ? { first_name: firstName } : {}),
    properties: contact.properties,
  };

  if (await contactExists(contact.email)) {
    await resendRequest(
      "PATCH",
      `/contacts/${encodeURIComponent(contact.email)}`,
      fields,
    );
  } else {
    await resendRequest("POST", "/contacts", {
      email: contact.email,
      ...fields,
      segments: [{ id: segmentId }],
      // Only when the contact is created, so a later opt-out always stands.
      ...(contact.weeklyNote && topicId
        ? { topics: [{ id: topicId, subscription: "opt_in" }] }
        : {}),
    });
  }
}

export const resendAdapter: EmailCampaignProviderAdapter = {
  provider: "resend",

  canSyncContacts(): boolean {
    return Boolean(
      process.env.RESEND_API_KEY &&
      process.env.RESEND_SEGMENT_ID &&
      process.env.RESEND_CONTACT_SYNC === "on",
    );
  },

  canDraftCampaigns(): boolean {
    return Boolean(
      process.env.RESEND_API_KEY &&
      process.env.RESEND_SEGMENT_ID &&
      process.env.RESEND_WEEKLY_TOPIC_ID &&
      process.env.RESEND_FROM,
    );
  },

  async syncContacts(contacts: CampaignContact[]): Promise<SyncContactsResult> {
    const segmentId = process.env.RESEND_SEGMENT_ID;
    if (!segmentId) throw new Error("RESEND_SEGMENT_ID not set");

    let synced = 0;
    const errors: string[] = [];
    for (const contact of contacts) {
      try {
        await upsertContact(contact, segmentId);
        synced++;
      } catch (err) {
        errors.push(
          `${contact.email}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
    return { synced, failed: errors.length, errors };
  },

  async createDraftCampaign(
    input: DraftCampaignInput,
  ): Promise<CreateDraftCampaignResult> {
    const segmentId = process.env.RESEND_SEGMENT_ID;
    const topicId = process.env.RESEND_WEEKLY_TOPIC_ID;
    const from = process.env.RESEND_FROM;
    if (!segmentId || !topicId || !from) {
      return {
        success: false,
        error:
          "Resend not configured: set RESEND_SEGMENT_ID, RESEND_WEEKLY_TOPIC_ID, RESEND_FROM",
      };
    }

    try {
      const broadcast = await resendRequest<{ id: string }>(
        "POST",
        "/broadcasts",
        {
          name: input.name,
          segment_id: segmentId,
          topic_id: topicId,
          from,
          subject: input.subject,
          html: input.html,
          text: input.plainText,
          send: false, // draft: the founder reviews and sends it
        },
      );
      return { success: true, campaignId: broadcast.id };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  },
};
