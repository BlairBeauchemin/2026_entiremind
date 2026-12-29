import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  renderWeeklyEditionHtml,
  renderWeeklyEditionPlainText,
} from "../template";
import { resendAdapter } from "./resend";

const ENV = { ...process.env };
const fetchMock = vi.fn();

const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });
const call = (i: number) => {
  const [url, init] = fetchMock.mock.calls[i];
  return {
    url,
    method: init.method,
    body: init.body ? JSON.parse(init.body) : undefined,
  };
};

beforeEach(() => {
  process.env = {
    ...ENV,
    RESEND_API_KEY: "re_test",
    RESEND_SEGMENT_ID: "seg",
    RESEND_WEEKLY_TOPIC_ID: "topic",
    RESEND_FROM: "Entiremind <hello@entiremind.com>",
  };
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  process.env = { ...ENV };
  vi.unstubAllGlobals();
});

describe("contact sync", () => {
  const lead = {
    email: "a+b@example.com",
    name: "Ana Maria",
    properties: { contact_type: "lead" },
  };

  it("stays off until it is switched on, even with a key", () => {
    expect(resendAdapter.canSyncContacts()).toBe(false);
    process.env.RESEND_CONTACT_SYNC = "on";
    expect(resendAdapter.canSyncContacts()).toBe(true);
  });

  it("creates a new contact in the segment", async () => {
    fetchMock
      .mockResolvedValueOnce(respond({ name: "not_found" }, 404))
      .mockResolvedValueOnce(respond({ id: "c1" }));
    const result = await resendAdapter.syncContacts([lead]);
    expect(result).toEqual({ synced: 1, failed: 0, errors: [] });
    expect(call(0).url).toBe(
      "https://api.resend.com/contacts/a%2Bb%40example.com",
    );
    expect(call(1)).toMatchObject({
      url: "https://api.resend.com/contacts",
      method: "POST",
      body: {
        email: "a+b@example.com",
        first_name: "Ana",
        properties: { contact_type: "lead" },
        segments: [{ id: "seg" }],
      },
    });
  });

  it("opts in to the weekly note only people whose form mentioned it", async () => {
    for (const weeklyNote of [true, false]) {
      fetchMock
        .mockResolvedValueOnce(respond({ name: "not_found" }, 404))
        .mockResolvedValueOnce(respond({ id: "c1" }));
      await resendAdapter.syncContacts([{ ...lead, weeklyNote }]);
    }
    expect(call(1).body.topics).toEqual([
      { id: "topic", subscription: "opt_in" },
    ]);
    expect(call(3).body).not.toHaveProperty("topics");
  });

  it("never touches an existing contact's subscription", async () => {
    fetchMock
      .mockResolvedValueOnce(respond({ id: "c1", unsubscribed: true }))
      .mockResolvedValueOnce(respond({ id: "c1" }));
    await resendAdapter.syncContacts([{ ...lead, weeklyNote: true }]);
    expect(call(1).method).toBe("PATCH");
    expect(call(1).body).not.toHaveProperty("topics");
    expect(call(1).body).not.toHaveProperty("unsubscribed");
  });

  it("does not create a contact when the lookup fails for another reason", async () => {
    fetchMock.mockResolvedValueOnce(respond({ name: "invalid" }, 401));
    const result = await resendAdapter.syncContacts([lead]);
    expect(result.failed).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("weekly draft", () => {
  const input = { name: "n", subject: "s", html: "<p>h</p>", plainText: "t" };

  it("creates a draft for people who opted in, and never sends it", async () => {
    fetchMock.mockResolvedValueOnce(respond({ id: "b1" }));
    expect(await resendAdapter.createDraftCampaign(input)).toEqual({
      success: true,
      campaignId: "b1",
    });
    expect(call(0).body).toMatchObject({
      segment_id: "seg",
      topic_id: "topic",
      send: false,
    });
  });

  it("refuses to draft without the opt-in topic", async () => {
    delete process.env.RESEND_WEEKLY_TOPIC_ID;
    expect(resendAdapter.canDraftCampaigns()).toBe(false);
    expect((await resendAdapter.createDraftCampaign(input)).success).toBe(
      false,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("carries an unsubscribe link and a postal address", () => {
    const content = {
      title: "T",
      intro: "I",
      quotes: [],
      reflection: "R",
      question: "Q",
    };
    for (const body of [
      renderWeeklyEditionHtml(content, "PO Box 1"),
      renderWeeklyEditionPlainText(content, "PO Box 1"),
    ]) {
      expect(body).toContain("{{{RESEND_UNSUBSCRIBE_URL}}}");
      expect(body).toContain("PO Box 1");
      expect(body).not.toMatch(/%[A-Z-]+%/);
    }
  });
});
