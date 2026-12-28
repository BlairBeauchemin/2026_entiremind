import { describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AD_SOURCE_COOKIE,
  adSourceFromCookies,
  adSourceFromUrl,
  rememberAdSource,
  saveAdSource,
} from "./ad-source";

const visit = (path: string, method = "GET") => {
  const response = NextResponse.next();
  rememberAdSource(
    new NextRequest(`https://www.entiremind.com${path}`, { method }),
    response,
  );
  return response.cookies;
};

describe("ad source", () => {
  it("survives the trip from ad click to signup", () => {
    const cookies = visit(
      "/lp/form?utm_source=meta&utm_medium=paid&utm_campaign=Launch%20%26%20Learn&utm_content=ad-7&fbclid=SECRET",
    );
    expect(adSourceFromCookies(cookies)).toMatchObject({
      utm_source: "meta",
      utm_medium: "paid",
      utm_campaign: "Launch & Learn",
      utm_content: "ad-7",
      platform: "meta",
      landing_page: "/lp/form",
    });
    expect(cookies.get(AD_SOURCE_COOKIE)?.value).not.toContain("SECRET");
  });

  it("names the platform when an ad has no UTM tags", () => {
    const url = new URL("https://www.entiremind.com/?ttclid=x");
    expect(adSourceFromUrl(url)?.platform).toBe("tiktok");
  });

  it("ignores untagged visits and API calls, so neither erases an ad", () => {
    expect(visit("/quiz?src=share-seeker").get(AD_SOURCE_COOKIE)).toBe(
      undefined,
    );
    expect(visit("/api/leads?utm_source=x").get(AD_SOURCE_COOKIE)).toBe(
      undefined,
    );
  });

  it("keeps only known, short text from a tampered cookie", () => {
    const read = (value: string) =>
      adSourceFromCookies({ get: () => ({ value }) });
    expect(read("not json")).toBeNull();
    expect(read("null")).toBeNull();
    expect(
      read(
        JSON.stringify({
          utm_source: "a".repeat(5000),
          role: "admin",
          utm_term: { x: 1 },
        }),
      ),
    ).toEqual({ utm_source: "a".repeat(200) });
  });
});

describe("saveAdSource", () => {
  const cookies = visit("/?utm_source=meta");

  it("only fills an empty value", async () => {
    const is = vi.fn().mockResolvedValue({ error: null });
    const eq = vi.fn(() => ({ is }));
    const update = vi.fn(() => ({ eq }));
    const db = { from: () => ({ update }) } as unknown as SupabaseClient;
    await saveAdSource(db, { table: "leads", email: "a@b.co" }, cookies);
    expect(update).toHaveBeenCalledWith({
      ad_source: expect.objectContaining({ utm_source: "meta" }),
    });
    expect(eq).toHaveBeenCalledWith("email", "a@b.co");
    expect(is).toHaveBeenCalledWith("ad_source", null);
  });

  it("never throws, so it can't lose a signup", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const db = {
      from: () => {
        throw new Error("down");
      },
    } as unknown as SupabaseClient;
    await expect(
      saveAdSource(db, { table: "users", id: "u1" }, cookies),
    ).resolves.toBeUndefined();
  });
});
