import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase";
import { requireCronAuth } from "@/lib/cron-auth";
import {
  getEmailCampaignAdapter,
  type CampaignContact,
} from "@/lib/email-campaigns";

export const maxDuration = 300;

/**
 * Email Contact Sync Cron: upsert active users and waitlist leads into the
 * email campaign provider's list (labelled 'user' / 'lead') so the weekly
 * edition audience stays current. Unsubscribes are handled entirely by the
 * provider — contacts who opted out there stay opted out; re-syncing an
 * existing contact does not resubscribe them.
 *
 * Runs daily via Vercel Cron.
 * Security: Protected by CRON_SECRET header (Vercel adds this automatically)
 */
export async function GET(request: Request) {
  const startTime = Date.now();

  const authError = requireCronAuth(request);
  if (authError) return authError;

  // Not set up or not switched on: clean no-op rather than a daily 500.
  const adapter = getEmailCampaignAdapter();
  if (!adapter.canSyncContacts()) {
    console.log(
      `Contact sync skipped: ${adapter.provider} not configured or switched off`,
    );
    return NextResponse.json({
      success: true,
      synced: 0,
      failed: 0,
      skipped: "unconfigured",
    });
  }

  const supabase = createServiceRoleClient();

  const [
    { data: users, error: usersError },
    { data: leads, error: leadsError },
  ] = await Promise.all([
    supabase
      .from("users")
      .select("email, name")
      .eq("status", "active")
      // Founder-simulator personas are not people.
      .eq("is_test", false)
      .not("email", "is", null),
    supabase
      .from("leads")
      .select("email, name, source, archetype, weekly_email_consent_at"),
  ]);

  if (usersError || leadsError) {
    console.error("Failed to fetch recipients:", usersError ?? leadsError);
    return NextResponse.json(
      { error: "Failed to fetch recipients" },
      { status: 500 },
    );
  }

  // Dedupe by lowercased email; a lead who became a user is labelled
  // 'user' and keeps where they signed up and their quiz archetype, so
  // automations in the provider can segment without any code here.
  const contacts = new Map<string, CampaignContact>();
  for (const lead of leads ?? []) {
    if (!lead.email) continue;
    const email = lead.email.toLowerCase().trim();
    contacts.set(email, {
      email,
      // The quiz stores this placeholder when no name was given.
      name: lead.name === "Quiz taker" ? undefined : (lead.name ?? undefined),
      properties: {
        contact_type: "lead",
        ...(lead.source ? { signup_source: lead.source } : {}),
        ...(lead.archetype ? { archetype: lead.archetype } : {}),
      },
      weeklyNote: Boolean(lead.weekly_email_consent_at),
    });
  }
  for (const user of users ?? []) {
    if (!user.email) continue;
    const email = user.email.toLowerCase().trim();
    contacts.set(email, {
      email,
      name: user.name ?? undefined,
      weeklyNote: contacts.get(email)?.weeklyNote,
      properties: {
        ...contacts.get(email)?.properties,
        contact_type: "user",
      },
    });
  }

  if (contacts.size === 0) {
    return NextResponse.json({ success: true, synced: 0, failed: 0 });
  }

  const result = await adapter.syncContacts([...contacts.values()]);

  const duration = Date.now() - startTime;
  console.log(
    `Contact sync (${adapter.provider}): ${result.synced} synced, ${result.failed} failed in ${duration}ms`,
  );
  if (result.errors.length > 0) {
    console.error("Contact sync errors:", result.errors.slice(0, 10));
  }

  return NextResponse.json({
    success: result.failed === 0,
    provider: adapter.provider,
    total: contacts.size,
    synced: result.synced,
    failed: result.failed,
    duration_ms: duration,
    errors: result.errors.length > 0 ? result.errors.slice(0, 10) : undefined,
  });
}
