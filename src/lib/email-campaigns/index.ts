import type {
  EmailCampaignProvider,
  EmailCampaignProviderAdapter,
} from "./types";
import { resendAdapter } from "./providers/resend";

// Re-export types
export type {
  EmailCampaignProvider,
  EmailCampaignProviderAdapter,
  CampaignContact,
  DraftCampaignInput,
  SyncContactsResult,
  CreateDraftCampaignResult,
} from "./types";

/**
 * Get the current email campaign provider from environment
 */
export function getEmailCampaignProvider(): EmailCampaignProvider {
  // Only Resend today; the adapter interface keeps a future switch to a
  // single new provider file.
  return "resend";
}

/**
 * Get the adapter for the current email campaign provider
 */
export function getEmailCampaignAdapter(): EmailCampaignProviderAdapter {
  switch (getEmailCampaignProvider()) {
    case "resend":
    default:
      return resendAdapter;
  }
}
