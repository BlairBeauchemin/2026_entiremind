import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  greetingName,
  renderWaitlistConfirmationHtml,
  renderWaitlistConfirmationText,
  sendWaitlistConfirmation,
} from "./waitlist-confirmation";

const ENV = { ...process.env };
const fetchMock = vi.fn();

beforeEach(() => {
  process.env = {
    ...ENV,
    RESEND_API_KEY: "re_test",
    RESEND_FROM: "Entiremind <hello@entiremind.com>",
  };
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  process.env = { ...ENV };
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("waitlist confirmation", () => {
  it("greets by first name, and only when it looks like one", () => {
    expect(greetingName("Ana María Ruiz")).toBe("Ana");
    expect(greetingName("O’Neil")).toBe("O’Neil");
    for (const bad of [
      "http://spam.example",
      "<b>x</b>",
      "$500",
      "a".repeat(31),
      "",
      null,
    ])
      expect(greetingName(bad)).toBeNull();
    expect(renderWaitlistConfirmationHtml("http://spam.example")).not.toContain(
      "spam",
    );
    expect(renderWaitlistConfirmationText(null)).toContain("Hi,");
  });

  it("sends one email to the person, with replies going to support", async () => {
    fetchMock.mockResolvedValue(new Response('{"id":"e1"}'));
    await sendWaitlistConfirmation({ email: "a@b.co", name: "Ana" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(init.body)).toMatchObject({
      to: ["a@b.co"],
      reply_to: "support@entiremind.com",
      from: "Entiremind <hello@entiremind.com>",
    });
  });

  it("does nothing until Resend is set up", async () => {
    delete process.env.RESEND_API_KEY;
    await sendWaitlistConfirmation({ email: "a@b.co" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never throws when Resend is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new Error("down"));
    await expect(
      sendWaitlistConfirmation({ email: "a@b.co" }),
    ).resolves.toBeUndefined();
  });
});
