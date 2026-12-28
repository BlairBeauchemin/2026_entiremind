import { after } from "next/server";
import { siteConfig } from "@/config/site";
import { resendRequest } from "./providers/resend";
import {
  COBALT,
  INK,
  LINEN,
  MUTED,
  RULE,
  SURFACE,
  escapeHtml,
} from "./template";

/**
 * The email a person gets right after joining the waitlist. Sent once, only
 * for an address that is new to the list.
 */

export interface NewSignup {
  email: string;
  name?: string | null;
}

export const SUBJECT = "You’re on the Entiremind list";
const PREHEADER = "We’ll email your invitation when access opens.";
const PARAGRAPHS = [
  "Thank you for joining the waitlist. Your place is saved, and there’s nothing else you need to do.",
  "We’ll email your invitation when access opens. From then on, we text you a question about something you want. You answer in your own words, and the next text builds on what you said.",
];
const QUESTION = "What would you like to be true a year from now?";
const FOOTER = `You’re receiving this because this address joined the waitlist at entiremind.com. If that wasn’t you, or you’ve changed your mind, reply to this email and we’ll take you off the list.`;

/**
 * Anyone can type anyone's address and any "name" into the form, so only
 * something that looks like a first name is ever repeated in the email.
 */
export function greetingName(name?: string | null): string | null {
  const first = name?.trim().split(/\s+/)[0] ?? "";
  return /^[\p{L}\p{M}'’-]{1,30}$/u.test(first) ? first : null;
}

function greeting(name?: string | null): string {
  const first = greetingName(name);
  return first ? `Hi ${first},` : "Hi,";
}

export function renderWaitlistConfirmationHtml(name?: string | null): string {
  const sans = "font-family: Helvetica, Arial, sans-serif;";
  const serif = "font-family: Georgia, 'Times New Roman', serif;";
  const body = [greeting(name), ...PARAGRAPHS]
    .map(
      (p) =>
        `<p style="margin: 0 0 18px 0; ${sans} font-size: 17px; line-height: 1.6; color: ${INK};">${escapeHtml(p)}</p>`,
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(SUBJECT)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${LINEN};">
  <div style="display: none; max-height: 0; overflow: hidden;">${escapeHtml(PREHEADER)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${LINEN}" style="background-color: ${LINEN};">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 560px;">
          <tr>
            <td style="padding: 0 0 36px 0;">
              <p style="margin: 0; ${serif} font-size: 22px; line-height: 1.2; color: ${COBALT};">Entiremind</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 0 24px 0;">
              <h1 style="margin: 0; ${serif} font-size: 34px; line-height: 1.18; font-weight: 400; color: ${INK};">You&rsquo;re on the list</h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 0 18px 0;">
${body}
            </td>
          </tr>
          <tr>
            <td bgcolor="${SURFACE}" style="background-color: ${SURFACE}; border: 1px solid ${RULE}; border-radius: 2px; padding: 28px 24px;">
              <p style="margin: 0 0 10px 0; ${sans} font-size: 15px; line-height: 1.5; color: ${MUTED};">Something to think about until then:</p>
              <p style="margin: 0; ${serif} font-size: 22px; line-height: 1.4; color: ${INK};">${escapeHtml(QUESTION)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 36px 0 0 0;">
              <p style="margin: 0 0 8px 0; ${sans} font-size: 13px; line-height: 1.6; color: ${MUTED};">${escapeHtml(FOOTER)}</p>
              <p style="margin: 0; ${sans} font-size: 13px; line-height: 1.6; color: ${MUTED};">${escapeHtml(siteConfig.postalAddress)}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderWaitlistConfirmationText(name?: string | null): string {
  return [
    "You’re on the list",
    greeting(name),
    ...PARAGRAPHS,
    `Something to think about until then:\n${QUESTION}`,
    `---\n${FOOTER}`,
    siteConfig.postalAddress,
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
      html: renderWaitlistConfirmationHtml(signup.name),
      text: renderWaitlistConfirmationText(signup.name),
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
