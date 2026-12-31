import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  greetingName,
  renderWaitlistConfirmation,
  sendWaitlistConfirmation,
} from "./waitlist-confirmation";

const ENV = { ...process.env };
const fetchMock = vi.fn();

beforeEach(() => {
  process.env = {
    ...ENV,
    RESEND_API_KEY: "re_test",
    RESEND_FROM: "Blair from Entiremind <hello@entiremind.com>",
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
    expect(
      renderWaitlistConfirmation({
        name: "http://spam.example",
        weeklyNote: true,
      }).text,
    ).toMatch(/^Hi,\n/);
  });

  it("mentions the weekly note only to people whose form did", () => {
    expect(renderWaitlistConfirmation({ weeklyNote: true }).text).toContain(
      "weekly",
    );
    expect(
      renderWaitlistConfirmation({ weeklyNote: false }).text,
    ).not.toContain("weekly");
  });

  it("invites people to the quiz with their own link, unless they took it", () => {
    const id = "3f0c9d3e-6a55-4b0e-9a55-0f6f3f2d9b11";
    const invited = renderWaitlistConfirmation({
      weeklyNote: true,
      quizLeadId: id,
    });
    const link = `https://www.entiremind.com/quiz?lead=${id}`;
    expect(invited.text).toContain(link);
    expect(invited.html).toContain(`<a href="${link}">`);
    const took = renderWaitlistConfirmation({ weeklyNote: true });
    expect(took.text + took.html).not.toContain("quiz");
    expect(took.text).toContain("Promotions");
  });

  it("sends one email to the person, with replies going to support", async () => {
    fetchMock.mockResolvedValue(new Response('{"id":"e1"}'));
    await sendWaitlistConfirmation({
      email: "a@b.co",
      name: "Ana",
      weeklyNote: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(init.body)).toMatchObject({
      to: ["a@b.co"],
      reply_to: "support@entiremind.com",
      from: "Blair from Entiremind <hello@entiremind.com>",
    });
  });

  it("does nothing until Resend is set up", async () => {
    delete process.env.RESEND_API_KEY;
    await sendWaitlistConfirmation({ email: "a@b.co", weeklyNote: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never throws when Resend is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new Error("down"));
    await expect(
      sendWaitlistConfirmation({ email: "a@b.co", weeklyNote: true }),
    ).resolves.toBeUndefined();
  });
});
