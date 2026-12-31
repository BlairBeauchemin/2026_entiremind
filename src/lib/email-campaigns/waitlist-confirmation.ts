import { after } from "next/server";
import { absoluteUrl, siteConfig } from "@/config/site";
import { quizPath } from "@/lib/quiz-link";
import { resendRequest } from "./providers/resend";

/**
 * The email a person gets right after joining the waitlist. Sent once, only
 * for an address that is new to the list. Unstyled on purpose: it should read
 * like a note from a person. The HTML version exists only for real bullets and
 * a short quiz link.
 *
 * It only confirms the signup, so it carries no postal address. Anything
 * promotional added here would change that (see template.ts).
 */

export interface NewSignup {
  email: string;
  name?: string | null;
  /** Whether the form they used told them about the weekly note. */
  weeklyNote: boolean;
  /** Set when they haven't taken the quiz: links it to their signup. */
  quizLeadId?: string;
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
  signup: Pick<NewSignup, "name" | "weeklyNote" | "quizLeadId">,
): { text: string; html: string } {
  const first = greetingName(signup.name);
  const moveIt =
    "If this email landed in Promotions or spam, please move it to your primary inbox so you don’t miss your invitation.";
  const quizLabel = "Take the two-minute quiz";
  const quizWhy =
    "to discover your manifestation archetype and the inner-critic pattern that may be getting in your way. You’ll see your full reading right away.";
  const quizUrl = signup.quizLeadId
    ? absoluteUrl(quizPath(signup.quizLeadId))
    : null;

  const opening = [
    first ? `Hi ${first},` : "Hi,",
    "Thanks for joining the Entiremind waitlist. You’re in.",
  ];
  const closing = [
    signup.weeklyNote
      ? "I’ll email your invitation when access opens. You’ll also get a short weekly note from me once it starts, and you can unsubscribe from that anytime."
      : "I’ll email your invitation when access opens.",
    "Blair\nEntiremind",
    "P.S. If you didn’t sign up, or you’ve changed your mind, just reply and I’ll take you off the list.",
  ];
  // One thing to do reads better as a sentence than as a list of one.
  const steps = "Two quick steps to get started:";
  const p = (text: string) => `<p>${text.replace("\n", "<br>")}</p>`;

  return {
    text: [
      ...opening,
      ...(quizUrl
        ? [steps, `• ${moveIt}\n\n• ${quizLabel} ${quizWhy}\n  ${quizUrl}`]
        : [moveIt]),
      ...closing,
    ].join("\n\n"),
    // Safe unescaped: the name is letters only, and the rest is ours.
    html: [
      ...opening.map(p),
      ...(quizUrl
        ? [
            p(steps),
            `<ul><li style="margin-bottom:10px">${moveIt}</li><li><a href="${quizUrl}">${quizLabel}</a> ${quizWhy}</li></ul>`,
          ]
        : [p(moveIt)]),
      ...closing.map(p),
    ].join("\n"),
  };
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
      ...renderWaitlistConfirmation(signup),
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
