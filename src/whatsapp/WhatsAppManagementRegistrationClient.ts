import { isJsonObject } from './Json.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import { WhatsAppManagementAnalyticsClient } from './WhatsAppManagementAnalyticsClient.js';
import type { SyncAppDataResult, WhatsAppAppDataSyncType } from './WhatsAppPhoneAdminTypes.js';
import { isNonEmptyString } from './whatsAppUtils.js';

const SYNC_TYPES: readonly WhatsAppAppDataSyncType[] = ['smb_app_state_sync', 'history'];

/**
 * Phone number lifecycle on the WABA side: coexistence data sync (and, further down the chain, registration).
 */
export class WhatsAppManagementRegistrationClient extends WhatsAppManagementAnalyticsClient {
  /**
   * Asks Meta to sync data from the WhatsApp Business app of a number onboarded with coexistence. Each type
   * can be requested once, within 24 hours of the onboarding.
   *
   * @param phoneNumberId - Phone number id
   * @param syncType - `smb_app_state_sync` (contacts) or `history` (messages)
   * @returns The request id echoed in the sync webhooks
   * @throws {WhatsAppValidationError} When the id or the sync type is invalid
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async syncAppData(phoneNumberId: string, syncType: WhatsAppAppDataSyncType): Promise<SyncAppDataResult> {
    if (!isNonEmptyString(phoneNumberId)) throw new WhatsAppValidationError('WhatsApp phoneNumberId is required');
    if (!SYNC_TYPES.includes(syncType)) throw new WhatsAppValidationError('WhatsApp sync type is invalid');

    const raw = await this.requestJson(this.graphUrl(`${phoneNumberId}/smb_app_data`), {
      method: 'POST',
      body: { messaging_product: 'whatsapp', sync_type: syncType },
    });
    return { requestId: isJsonObject(raw) && isNonEmptyString(raw['request_id']) ? raw['request_id'] : undefined, raw };
  }
}
