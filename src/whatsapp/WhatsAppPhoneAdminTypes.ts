import type { JsonValue } from './Json.js';

/** Coexistence data sync: contacts (`smb_app_state_sync`) or message history (`history`). */
export type WhatsAppAppDataSyncType = 'smb_app_state_sync' | 'history';

export type SyncAppDataResult = {
  /** Id of the sync request, echoed in the sync webhooks. */
  requestId?: string;
  raw: JsonValue | undefined;
};
