import { describe, expect, it } from "vitest";
import { isValidEmail } from "./email-address";

describe("isValidEmail", () => {
  it.each([
    "ana@gmail.com",
    " ana@gmail.com ",
    "ana+list2@gmail.com",
    "Ana.O'Neil@mail.example.co.uk",
    "ana@my-site.studio",
    "a@x.io",
  ])("accepts %s", (email) => expect(isValidEmail(email)).toBe(true));

  it.each([
    "",
    "ana",
    "ana@gmail",
    "ana@gmail,.com",
    "ana@gmail,com",
    "ana@gmail..com",
    "ana@gmail.com.",
    "ana@gmail.com,",
    "ana.@gmail.com",
    "ana@@gmail.com",
    "ana b@gmail.com",
    "ana@-gmail.com",
  ])("rejects %s", (email) => expect(isValidEmail(email)).toBe(false));
});
