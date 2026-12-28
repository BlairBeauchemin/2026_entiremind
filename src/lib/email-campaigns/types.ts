/**
 * Email campaign provider abstraction (mirrors the SMS provider layer).
 * The app drafts campaigns and syncs contacts; approval, sending, and
 * unsubscribes all live in the provider.
 */

export type EmailCampaignProvider = "resend";

export interface CampaignContact {
  email: string;
  name?: string;
  /** Labels to segment on, e.g. contact_type: "user" | "lead" */
  properties: Record<string, string>;
  /** Joined through a form that told them about the weekly note */
  weeklyNote?: boolean;
}

export interface DraftCampaignInput {
  /** Internal campaign name shown in the provider UI */
  name: string;
  subject: string;
  html: string;
  plainText: string;
}

export interface SyncContactsResult {
  synced: number;
  failed: number;
  errors: string[];
}

export interface CreateDraftCampaignResult {
  success: boolean;
  campaignId?: string;
  error?: string;
}

export interface EmailCampaignProviderAdapter {
  provider: EmailCampaignProvider;

  /** Whether copying contacts over is set up and switched on (callers no-op when not) */
  canSyncContacts(): boolean;

  /** Whether drafting campaigns is set up (callers no-op when not) */
  canDraftCampaigns(): boolean;

  /** Upsert contacts into the provider's list with their labels */
  syncContacts(contacts: CampaignContact[]): Promise<SyncContactsResult>;

  /** Create a draft campaign the founder reviews and sends in the provider UI */
  createDraftCampaign(
    input: DraftCampaignInput,
  ): Promise<CreateDraftCampaignResult>;
}
