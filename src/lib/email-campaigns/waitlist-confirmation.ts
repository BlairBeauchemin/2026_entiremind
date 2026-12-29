import { after } from "next/server";
import { siteConfig } from "@/config/site";
import { resendRequest } from "./providers/resend";

/**
 * The email a person gets right after joining the waitlist. Sent once, only
 * for an address that is new to the list. Plain text on purpose: it should
 * read like a note from a person.
 *
 * It only confirms the signup, so it carries no postal address. Anything
 * promotional added here would change that (see template.ts).
 */

export interface NewSignup {
  email: string;
  name?: string | null;
  /** Whether the form they used told them about the weekly note. */
  weeklyNote: boolean;
}

export const SUBJECT = "You’re on the Entiremind list";

/**
 * Anyone can type anyone's address and any "name" into the form, so only
 * something that looks like a first name is ever repeated in the email.
 */
export function greetingName(name?: string | null): string | null {
  const first = name?.trim().split(/\s+/)[0] ?? "";
  return /^[\p{L}\p{M}'’-]{1,30}$/u.test(first) ? first : null;
}

export function renderWaitlistConfirmation(
  signup: Pick<NewSignup, "name" | "weeklyNote">,
): string {
  const first = greetingName(signup.name);
  return [
    first ? `Hi ${first},` : "Hi,",
    "Thanks for joining the Entiremind waitlist. You’re in, and there’s nothing else you need to do.",
    signup.weeklyNote
      ? "I’ll email your invitation when access opens. You’ll also get a short weekly note from me once it starts, and you can unsubscribe from that anytime."
      : "I’ll email your invitation when access opens.",
    "Here’s something to think about in the meantime: what would you like to be true a year from now?",
    "Blair\nEntiremind",
    "P.S. If you didn’t sign up, or you’ve changed your mind, just reply and I’ll take you off the list.",
  ].join("\n\n");
}

/** Never throws: the signup is already saved. */
export async function sendWaitlistConfirmation(
  signup: NewSignup,
): Promise<void> {
  const from = process.env.RESEND_FROM;
  if (!process.env.RESEND_API_KEY || !from) return;
  try {
    await resendRequest("POST", "/emails", {
      from,
      to: [signup.email],
      reply_to: siteConfig.supportEmail,
      subject: SUBJECT,
      text: renderWaitlistConfirmation(signup),
    });
  } catch (err) {
    console.error("Waitlist confirmation email failed:", err);
  }
}

/** Send after the response, so the visitor never waits for it. */
export function queueWaitlistConfirmation(signup: NewSignup): void {
  try {
    after(() => sendWaitlistConfirmation(signup));
  } catch {
    void sendWaitlistConfirmation(signup);
  }
}
