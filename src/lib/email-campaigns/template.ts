/**
 * Weekly edition email template. Plain HTML string builder — email clients
 * want table layouts and inline styles, and a single template doesn't
 * justify a rendering dependency.
 *
 * Resend swaps {{{RESEND_UNSUBSCRIBE_URL}}} for each person's own link at send
 * time. It does not add a postal address, which US law requires in marketing
 * email, so the footer carries EMAIL_POSTAL_ADDRESS. Never the founder's home
 * address: nothing is drafted until another one is set.
 */

const UNSUBSCRIBE_URL = "{{{RESEND_UNSUBSCRIBE_URL}}}";

export interface WeeklyEditionContent {
  title: string;
  intro: string;
  quotes: Array<{ text: string; author: string }>;
  reflection: string;
  question: string;
}

// Brand tokens, mirrored from DESIGN.md. Email clients need literal hex in
// inline styles, so these cannot read the CSS custom properties — keep them in
// sync by hand when the palette moves.
const INK = "#14120F";
const MUTED = "#5B5346";
const LINEN = "#F2EFE9";
const COBALT = "#2A3A9C";
const RULE = "#D8CFBE";
const SURFACE = "#F8F5EE";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderWeeklyEditionHtml(
  content: WeeklyEditionContent,
  postalAddress: string,
): string {
  const quotesHtml = content.quotes
    .map(
      (q) => `
        <tr>
          <td style="padding: 0 0 24px 0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-left: 1px solid ${RULE};">
              <tr>
                <td style="padding: 4px 0 4px 20px;">
                  <p style="margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 19px; line-height: 1.6; color: ${INK};">&ldquo;${escapeHtml(q.text)}&rdquo;</p>
                  <p style="margin: 8px 0 0 0; font-family: Helvetica, Arial, sans-serif; font-size: 14px; color: ${MUTED};">&mdash; ${escapeHtml(q.author)}</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(content.title)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${LINEN};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: ${LINEN};">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px;">

          <!-- Header -->
          <tr>
            <td align="center" style="padding: 0 0 32px 0;">
              <p style="margin: 0; font-family: Helvetica, Arial, sans-serif; font-size: 13px; letter-spacing: 3px; text-transform: uppercase; color: ${COBALT};">Entiremind</p>
              <div style="width: 40px; height: 1px; background-color: ${COBALT}; margin: 16px auto 0 auto;"></div>
            </td>
          </tr>

          <!-- Title + intro -->
          <tr>
            <td style="padding: 0 0 12px 0;">
              <h1 style="margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 28px; line-height: 1.3; font-weight: 500; color: ${INK}; text-align: center;">${escapeHtml(content.title)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 0 36px 0;">
              <p style="margin: 0; font-family: Helvetica, Arial, sans-serif; font-size: 16px; line-height: 1.7; color: ${MUTED}; text-align: center;">${escapeHtml(content.intro)}</p>
            </td>
          </tr>

          <!-- 3 quotes -->
          ${quotesHtml}

          <!-- Reflection -->
          <tr>
            <td style="padding: 12px 0 0 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: ${SURFACE}; border-radius: 2px;">
                <tr>
                  <td style="padding: 28px;">
                    <p style="margin: 0 0 12px 0; font-family: Helvetica, Arial, sans-serif; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: ${MUTED};">A reflection</p>
                    <p style="margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 17px; line-height: 1.7; color: ${INK};">${escapeHtml(content.reflection)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Question -->
          <tr>
            <td align="center" style="padding: 36px 24px 44px 24px;">
              <p style="margin: 0 0 12px 0; font-family: Helvetica, Arial, sans-serif; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: ${MUTED};">To sit with this week</p>
              <p style="margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 20px; line-height: 1.6; font-style: italic; color: ${INK};">${escapeHtml(content.question)}</p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 24px 0 0 0; border-top: 1px solid ${RULE};">
              <p style="margin: 16px 0 0 0; font-family: Helvetica, Arial, sans-serif; font-size: 12px; line-height: 1.6; color: ${MUTED};">You're receiving this because you asked for our weekly email.</p>
              <p style="margin: 8px 0 0 0; font-family: Helvetica, Arial, sans-serif; font-size: 12px; color: ${MUTED};">${escapeHtml(postalAddress)}</p>
              <p style="margin: 8px 0 0 0; font-family: Helvetica, Arial, sans-serif; font-size: 12px;"><a href="${UNSUBSCRIBE_URL}" style="color: ${COBALT};">Unsubscribe</a></p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderWeeklyEditionPlainText(
  content: WeeklyEditionContent,
  postalAddress: string,
): string {
  const quotes = content.quotes
    .map((q) => `"${q.text}"\n— ${q.author}`)
    .join("\n\n");

  return [
    "ENTIREMIND",
    "",
    content.title,
    "",
    content.intro,
    "",
    quotes,
    "",
    "A REFLECTION",
    content.reflection,
    "",
    "TO SIT WITH THIS WEEK",
    content.question,
    "",
    "---",
    "You're receiving this because you asked for our weekly email.",
    postalAddress,
    `Unsubscribe: ${UNSUBSCRIBE_URL}`,
  ].join("\n");
}
