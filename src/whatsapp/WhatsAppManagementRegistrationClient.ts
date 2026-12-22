import { isJsonObject, type JsonValue } from './Json.js';
import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors.js';
import { WhatsAppManagementAnalyticsClient } from './WhatsAppManagementAnalyticsClient.js';
import type {
  AddPhoneNumberParams,
  AddPhoneNumberResult,
  RequestVerificationCodeParams,
  SyncAppDataResult,
  WhatsAppAppDataSyncType,
  WhatsAppSuccessResult,
} from './WhatsAppPhoneAdminTypes.js';
import { isNonEmptyString } from './whatsAppUtils.js';

const PIN_PATTERN = /^\d{6}$/;
const COUNTRY_CODE_PATTERN = /^\d{1,4}$/;
const LOCAL_NUMBER_PATTERN = /^\d{6,15}$/;
const SYNC_TYPES: readonly WhatsAppAppDataSyncType[] = ['smb_app_state_sync', 'history'];

function requirePhoneId(phoneNumberId: string): void {
  if (!isNonEmptyString(phoneNumberId)) throw new WhatsAppValidationError('WhatsApp phoneNumberId is required');
}

/** The PIN is a credential: it is never part of an error message. */
function requirePin(pin: string): void {
  if (typeof pin !== 'string' || !PIN_PATTERN.test(pin)) {
    throw new WhatsAppValidationError('WhatsApp pin must have exactly 6 digits');
  }
}

/**
 * Phone number lifecycle on the WABA side: verification, registration, two-step PIN, display name and
 * coexistence data sync.
 */
export class WhatsAppManagementRegistrationClient extends WhatsAppManagementAnalyticsClient {
  /**
   * Adds a number to a WABA (`POST /<WABA_ID>/phone_numbers`); the number then needs a verification code
   * (`requestVerificationCode`, `verifyCode`) and registration (`registerPhoneNumber`).
   *
   * @param wabaId - WhatsApp Business Account id
   * @param params - Country code and national number (digits only) and the verified name
   * @returns The id Meta gave the number
   * @throws {WhatsAppValidationError} When an argument is blank or malformed
   * @throws {WhatsAppApiError} When the Graph API refuses, or answers without the id
   * @example
   * ```typescript
   * const { phoneNumberId } = await client.addPhoneNumber('WABA', { countryCode: '55', phoneNumber: '11999990000', verifiedName: 'JCM' });
   * ```
   */
  async addPhoneNumber(wabaId: string, params: AddPhoneNumberParams): Promise<AddPhoneNumberResult> {
    if (!isNonEmptyString(wabaId)) throw new WhatsAppValidationError('WhatsApp WABA ID is required');
    if (!COUNTRY_CODE_PATTERN.test(params?.countryCode ?? '')) {
      throw new WhatsAppValidationError('WhatsApp countryCode must have 1 to 4 digits');
    }
    if (!LOCAL_NUMBER_PATTERN.test(params.phoneNumber ?? '')) {
      throw new WhatsAppValidationError('WhatsApp phoneNumber must have 6 to 15 digits');
    }
    if (!isNonEmptyString(params.verifiedName)) throw new WhatsAppValidationError('WhatsApp verifiedName is required');

    const raw = await this.requestJson(this.graphUrl(`${wabaId}/phone_numbers`), {
      method: 'POST',
      body: { cc: params.countryCode, phone_number: params.phoneNumber, verified_name: params.verifiedName },
    });
    const id = isJsonObject(raw) ? raw['id'] : undefined;
    if (!isNonEmptyString(id)) {
      throw new WhatsAppApiError('WhatsApp Graph API did not return the phone number id', { raw });
    }
    return { phoneNumberId: id, raw };
  }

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
    requirePhoneId(phoneNumberId);
    if (!SYNC_TYPES.includes(syncType)) throw new WhatsAppValidationError('WhatsApp sync type is invalid');

    const raw = await this.requestJson(this.graphUrl(`${phoneNumberId}/smb_app_data`), {
      method: 'POST',
      body: { messaging_product: 'whatsapp', sync_type: syncType },
    });
    return { requestId: isJsonObject(raw) && isNonEmptyString(raw['request_id']) ? raw['request_id'] : undefined, raw };
  }

  /**
   * Requests a verification code by SMS or voice call for a number added to the WABA.
   *
   * @param phoneNumberId - Phone number id
   * @param params - Delivery method and message locale
   * @returns Whether Meta accepted the request
   * @throws {WhatsAppValidationError} When the id, the method or the language is invalid
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async requestVerificationCode(
    phoneNumberId: string,
    params: RequestVerificationCodeParams,
  ): Promise<WhatsAppSuccessResult> {
    requirePhoneId(phoneNumberId);
    if (params?.codeMethod !== 'SMS' && params?.codeMethod !== 'VOICE') {
      throw new WhatsAppValidationError('WhatsApp codeMethod must be SMS or VOICE');
    }
    if (!isNonEmptyString(params.language)) throw new WhatsAppValidationError('WhatsApp language is required');

    return this.postSuccess(`${phoneNumberId}/request_code`, {
      code_method: params.codeMethod,
      language: params.language,
    });
  }

  /**
   * Confirms the verification code received by SMS or voice. (Body `{ code }` is an assumption: the docs
   * read for this client cover `request_code` but not `verify_code`.)
   *
   * @param phoneNumberId - Phone number id
   * @param code - Verification code
   * @returns Whether Meta accepted the code
   * @throws {WhatsAppValidationError} When the id or the code is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async verifyCode(phoneNumberId: string, code: string): Promise<WhatsAppSuccessResult> {
    requirePhoneId(phoneNumberId);
    if (!isNonEmptyString(code)) throw new WhatsAppValidationError('WhatsApp verification code is required');
    return this.postSuccess(`${phoneNumberId}/verify_code`, { code });
  }

  /**
   * Registers a verified number on the Cloud API (limited to 10 requests per 72 hours).
   *
   * @param phoneNumberId - Phone number id
   * @param pin - 6-digit two-step PIN (the existing one, or a new one for a number without it)
   * @returns Whether Meta accepted the registration
   * @throws {WhatsAppValidationError} When the id is blank or the PIN is not 6 digits (the PIN is not echoed)
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async registerPhoneNumber(phoneNumberId: string, pin: string): Promise<WhatsAppSuccessResult> {
    requirePhoneId(phoneNumberId);
    requirePin(pin);
    return this.postSuccess(`${phoneNumberId}/register`, { messaging_product: 'whatsapp', pin });
  }

  /**
   * Deregisters a number from the Cloud API.
   *
   * @param phoneNumberId - Phone number id
   * @returns Whether Meta accepted the request
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async deregisterPhoneNumber(phoneNumberId: string): Promise<WhatsAppSuccessResult> {
    requirePhoneId(phoneNumberId);
    return this.postSuccess(`${phoneNumberId}/deregister`);
  }

  /**
   * Sets the two-step verification PIN (`POST /<PHONE_ID> { pin }`). There is no endpoint to disable it, and
   * Meta is phasing the PIN out for eligible numbers.
   *
   * @param phoneNumberId - Phone number id
   * @param pin - New 6-digit PIN
   * @returns Whether Meta accepted the PIN
   * @throws {WhatsAppValidationError} When the id is blank or the PIN is not 6 digits (the PIN is not echoed)
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async setTwoStepPin(phoneNumberId: string, pin: string): Promise<WhatsAppSuccessResult> {
    requirePhoneId(phoneNumberId);
    requirePin(pin);
    return this.postSuccess(phoneNumberId, { pin });
  }

  /**
   * Requests a display name change (`POST /<PHONE_ID>?new_display_name=`). Follow the result through
   * `getPhoneNumberState` (`nameStatus`) and the approval webhook; after approval the number must be registered again.
   *
   * @param phoneNumberId - Phone number id
   * @param newDisplayName - New display name
   * @returns Whether Meta accepted the request
   * @throws {WhatsAppValidationError} When the id or the name is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async requestDisplayNameChange(phoneNumberId: string, newDisplayName: string): Promise<WhatsAppSuccessResult> {
    requirePhoneId(phoneNumberId);
    if (!isNonEmptyString(newDisplayName)) throw new WhatsAppValidationError('WhatsApp display name is required');

    const raw = await this.requestJson(this.graphUrl(phoneNumberId, { new_display_name: newDisplayName }), {
      method: 'POST',
    });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }

  protected async postSuccess(path: string, body?: JsonValue): Promise<WhatsAppSuccessResult> {
    const raw = await this.requestJson(this.graphUrl(path), { method: 'POST', body });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }
}
