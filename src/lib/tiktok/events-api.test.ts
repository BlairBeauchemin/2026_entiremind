import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256 } from "@/lib/meta/capi";
import {
  buildPayload,
  buildUser,
  sendTikTokEvent,
  tiktokContextFrom,
  type TikTokEvent,
} from "./events-api";

const ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ENV };
  vi.restoreAllMocks();
});

const LEAD: TikTokEvent = {
  eventName: "Lead",
  eventId: "e1",
  pageUrl: "https://www.entiremind.com/",
  user: { email: "a@b.co" },
};

describe("buildUser", () => {
  it("hashes email and external id, and sends the rest as they are", () => {
    expect(
      buildUser({
        email: "  Someone@Example.COM ",
        externalId: "user-1",
        ttp: "ttp1",
        ttclid: "click1",
        ip: "203.0.113.9",
        userAgent: "UA",
      }),
    ).toEqual({
      email: sha256("someone@example.com"),
      external_id: sha256("user-1"),
      ttp: "ttp1",
      ttclid: "click1",
      ip: "203.0.113.9",
      user_agent: "UA",
    });
  });

  it("leaves out what it was not given", () => {
    expect(buildUser({ email: "", externalId: null })).toEqual({});
  });
});

describe("buildPayload", () => {
  it("shapes one web event, with the test code when set", () => {
    const payload = buildPayload(LEAD, "PIXEL", "TEST123");
    expect(payload).toMatchObject({
      event_source: "web",
      event_source_id: "PIXEL",
      test_event_code: "TEST123",
      data: [
        {
          event: "Lead",
          event_id: "e1",
          page: { url: "https://www.entiremind.com/" },
        },
      ],
    });
    expect(typeof payload.data[0].event_time).toBe("number");
    expect("test_event_code" in buildPayload(LEAD, "PIXEL")).toBe(false);
  });
});

describe("tiktokContextFrom", () => {
  const headers = new Headers({
    "x-forwarded-for": "198.51.100.1, 10.0.0.1",
    "user-agent": "UA",
    referer: "https://www.entiremind.com/lp/form?ttclid=from-url",
  });

  it("prefers the click id cookie", () => {
    const cookies = new Map([
      ["_ttp", { value: "ttp1" }],
      ["ttclid", { value: "from-cookie" }],
    ]);
    expect(tiktokContextFrom(headers, cookies)).toEqual({
      ttp: "ttp1",
      ttclid: "from-cookie",
      ip: "198.51.100.1",
      userAgent: "UA",
    });
  });

  it("falls back to the click id in the page's URL", () => {
    expect(tiktokContextFrom(headers, new Map()).ttclid).toBe("from-url");
    expect(
      tiktokContextFrom(new Headers({ referer: "nonsense" }), new Map()).ttclid,
    ).toBeUndefined();
  });
});

describe("sendTikTokEvent", () => {
  it("does nothing without a pixel id and token", async () => {
    delete process.env.TIKTOK_PIXEL_ID;
    delete process.env.TIKTOK_EVENTS_API_TOKEN;
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await sendTikTokEvent(LEAD);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends the token in a header, and logs a rejection sent with a 200", async () => {
    process.env.TIKTOK_PIXEL_ID = "PIXEL";
    process.env.TIKTOK_EVENTS_API_TOKEN = "secret-1";
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response('{"code":0,"message":"OK"}'))
      .mockResolvedValueOnce(new Response('{"code":40002,"message":"bad"}'))
      .mockRejectedValueOnce(new Error("down"));

    await sendTikTokEvent(LEAD);
    expect(errorSpy).not.toHaveBeenCalled();
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).not.toContain("secret-1");
    expect(new Headers(init?.headers).get("Access-Token")).toBe("secret-1");

    await sendTikTokEvent(LEAD);
    expect(errorSpy).toHaveBeenCalledTimes(1);

    await expect(sendTikTokEvent(LEAD)).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalledTimes(2);
  });
});
