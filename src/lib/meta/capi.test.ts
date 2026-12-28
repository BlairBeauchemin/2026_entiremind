import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildPayload,
  buildUserData,
  eventIdOrNew,
  metaContextFrom,
  sendMetaEvent,
  sha256,
} from "./capi";

const ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ENV };
  vi.restoreAllMocks();
});

describe("buildUserData", () => {
  it("normalizes then hashes email and external id", () => {
    const data = buildUserData({
      email: "  Someone@Example.COM ",
      externalId: "user-1",
    });
    expect(data.em).toEqual([sha256("someone@example.com")]);
    expect(data.external_id).toEqual([sha256("user-1")]);
    // Known SHA-256, so the hash is the real thing and not a pass-through.
    expect(sha256("someone@example.com")).toBe(
      "72497f475e4f76d0b28f57c73a084ece576d170874eba3ee2609d9afe4b71aab",
    );
  });

  it("sends Meta's cookies, IP and user agent unhashed", () => {
    expect(
      buildUserData({
        fbp: "fb.1.1.2",
        fbc: "fb.1.1.abc",
        ip: "203.0.113.9",
        userAgent: "UA",
      }),
    ).toEqual({
      fbp: "fb.1.1.2",
      fbc: "fb.1.1.abc",
      client_ip_address: "203.0.113.9",
      client_user_agent: "UA",
    });
  });

  it("splits, normalizes and hashes the name", () => {
    const data = buildUserData({ name: " Mary-Ann  Lee O'Neil " });
    expect(data).toEqual({ fn: [sha256("maryann")], ln: [sha256("oneil")] });
    expect(buildUserData({ name: "Zoë" })).toEqual({ fn: [sha256("zoë")] });
    expect(buildUserData({ name: " - " })).toEqual({});
  });

  it("leaves out what it was not given", () => {
    expect(buildUserData({ email: "", externalId: null })).toEqual({});
  });
});

describe("buildPayload", () => {
  it("shapes one website event, with the test code when set", () => {
    const payload = buildPayload(
      {
        eventName: "Lead",
        eventId: "e1",
        eventSourceUrl: "https://www.entiremind.com/",
        user: { email: "a@b.co" },
        customData: { currency: "USD", value: 0 },
      },
      "TEST123",
    );
    expect(payload.test_event_code).toBe("TEST123");
    expect(payload.data[0]).toMatchObject({
      event_name: "Lead",
      event_id: "e1",
      action_source: "website",
      event_source_url: "https://www.entiremind.com/",
      custom_data: { currency: "USD", value: 0 },
    });
    expect(typeof payload.data[0].event_time).toBe("number");
  });

  it("has no test code when none is set", () => {
    const payload = buildPayload({ eventName: "Lead", eventId: "e", user: {} });
    expect("test_event_code" in payload).toBe(false);
  });
});

describe("eventIdOrNew", () => {
  it("keeps a UUID from the browser and replaces anything else", () => {
    const id = "123e4567-e89b-42d3-a456-426614174000";
    expect(eventIdOrNew(id)).toBe(id);
    expect(eventIdOrNew("not-an-id")).not.toBe("not-an-id");
    expect(eventIdOrNew(undefined)).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("metaContextFrom", () => {
  it("reads the cookies and the first forwarded IP", () => {
    const headers = new Headers({
      "x-forwarded-for": "198.51.100.1, 10.0.0.1",
      "user-agent": "UA",
    });
    const cookies = new Map([["_fbp", { value: "fb.1.x" }]]);
    expect(metaContextFrom(headers, cookies)).toEqual({
      fbp: "fb.1.x",
      fbc: undefined,
      ip: "198.51.100.1",
      userAgent: "UA",
    });
  });
});

describe("metaContextFrom click id", () => {
  const headers = new Headers({
    referer: "https://www.entiremind.com/?utm_source=fb&fbclid=AbC_123",
  });

  it("prefers the Pixel's cookie", () => {
    const cookies = new Map([["_fbc", { value: "fb.1.5.cookie" }]]);
    expect(metaContextFrom(headers, cookies).fbc).toBe("fb.1.5.cookie");
  });

  it("falls back to the page URL, keeping the id's case", () => {
    expect(metaContextFrom(headers, new Map()).fbc).toMatch(
      /^fb\.1\.\d{13}\.AbC_123$/,
    );
    expect(
      metaContextFrom(new Headers({ referer: "nonsense" }), new Map()).fbc,
    ).toBeUndefined();
  });
});

describe("sendMetaEvent", () => {
  it("does nothing without a pixel id and token", async () => {
    delete process.env.META_PIXEL_ID;
    delete process.env.META_CAPI_ACCESS_TOKEN;
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await sendMetaEvent({ eventName: "Lead", eventId: "e", user: {} });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("posts to the pixel's events endpoint and never throws", async () => {
    process.env.META_PIXEL_ID = "123";
    process.env.META_CAPI_ACCESS_TOKEN = "tok";
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 500 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      sendMetaEvent({ eventName: "Lead", eventId: "e", user: {} }),
    ).resolves.toBeUndefined();
    expect(String(fetchSpy.mock.calls[0][0])).toMatch(
      /^https:\/\/graph\.facebook\.com\/v\d+\.\d+\/123\/events\?access_token=tok$/,
    );

    fetchSpy.mockRejectedValue(new Error("down"));
    await expect(
      sendMetaEvent({ eventName: "Lead", eventId: "e", user: {} }),
    ).resolves.toBeUndefined();
  });
});
