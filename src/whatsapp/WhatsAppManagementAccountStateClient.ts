import { isJsonObject } from './Json.js';
import type { JsonValue } from './Json.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import {
  PHONE_NUMBER_STATE_FIELDS,
  mapHealthStatus,
  mapPhoneNumberState,
  mapSubscribedApps,
} from './WhatsAppManagementAccountState.js';
import { WhatsAppManagementBase } from './WhatsAppManagementBase.js';
import type {
  GetAppResult,
  GetHealthStatusParams,
  GetHealthStatusResult,
  GetPhoneNumberStateParams,
  ListSubscribedAppsParams,
  ListSubscribedAppsResult,
  PhoneNumberState,
  SubscribeAppParams,
  SubscribeAppResult,
} from './WhatsAppManagementTypes.js';
import { buildGraphUrl, isNonEmptyString } from './whatsAppUtils.js';

function requireNodeId(value: JsonValue | undefined, message: string): string {
  if (!isNonEmptyString(value)) throw new WhatsAppValidationError(message);
  return value;
}

/**
 * Account-level reads and webhook subscription of the WhatsApp Business Management API.
 */
export class WhatsAppManagementAccountStateClient extends WhatsAppManagementBase {

  /**
   * Subscribes the app to the WABA webhooks (`POST /<WABA_ID>/subscribed_apps`), optionally overriding the callback.
   *
   * @param params - WABA id and, optionally, the callback override with its verify token
   * @returns Whether Meta accepted the subscription
   * @throws {WhatsAppValidationError} When the WABA id is blank or only one of the override fields is given
   * @throws {WhatsAppApiError} When the Graph API answers with an error
   */
  async subscribeApp(params: SubscribeAppParams): Promise<SubscribeAppResult> {
    const wabaId = requireNodeId(params?.wabaId, 'WhatsApp WABA ID is required');
    const hasOverride = isNonEmptyString(params.overrideCallbackUri);
    const hasToken = isNonEmptyString(params.verifyToken);
    if (hasOverride !== hasToken) {
      throw new WhatsAppValidationError(
        'WhatsApp overrideCallbackUri and verifyToken must be provided together',
      );
    }

    const url = buildGraphUrl(this.baseUrl, this.apiVersion, `${wabaId}/subscribed_apps`);
    const body = await this.requestJson(url, {
      method: 'POST',
      body: hasOverride
        ? {
            override_callback_uri: params.overrideCallbackUri as string,
            verify_token: params.verifyToken as string,
          }
        : undefined,
    });

    return { success: isJsonObject(body) && body['success'] === true, raw: body };
  }

  /**
   * Lists the apps subscribed to the WABA (`GET /<WABA_ID>/subscribed_apps`).
   *
   * @param params - WABA id
   * @returns Subscribed apps with their callback override, when any
   * @throws {WhatsAppValidationError} When the WABA id is blank
   * @throws {WhatsAppApiError} When the Graph API answers with an error
   */
  async listSubscribedApps(
    params: ListSubscribedAppsParams,
  ): Promise<ListSubscribedAppsResult> {
    const wabaId = requireNodeId(params?.wabaId, 'WhatsApp WABA ID is required');
    const url = buildGraphUrl(this.baseUrl, this.apiVersion, `${wabaId}/subscribed_apps`);
    const body = await this.requestJson(url, { method: 'GET' });

    return { apps: mapSubscribedApps(body), raw: body };
  }

  /**
   * Reads `health_status` of a WABA, phone number or template, including each entity's blocking errors.
   *
   * @param params - Node id
   * @returns Overall and per-entity `can_send_message` with errors and suggested solutions
   * @throws {WhatsAppValidationError} When the node id is blank
   * @throws {WhatsAppApiError} When the Graph API answers with an error
   */
  async getHealthStatus(params: GetHealthStatusParams): Promise<GetHealthStatusResult> {
    const nodeId = requireNodeId(params?.nodeId, 'WhatsApp node ID is required');
    const url = buildGraphUrl(this.baseUrl, this.apiVersion, nodeId, {
      fields: 'health_status',
    });
    const body = await this.requestJson(url, { method: 'GET' });

    return { ...mapHealthStatus(body), raw: body };
  }

  /**
   * Reads quality rating, messaging limit tier, throughput and display name state of a phone number.
   *
   * @param params - Phone number id
   * @returns Phone number state (`verified_name`, `name_status`, quality, limit, throughput)
   * @throws {WhatsAppValidationError} When the phone number id is blank
   * @throws {WhatsAppApiError} When the Graph API answers with an error
   */
  async getPhoneNumberState(params: GetPhoneNumberStateParams): Promise<PhoneNumberState> {
    const phoneNumberId = requireNodeId(
      params?.phoneNumberId,
      'WhatsApp phone number ID is required',
    );
    const url = buildGraphUrl(this.baseUrl, this.apiVersion, phoneNumberId, {
      fields: PHONE_NUMBER_STATE_FIELDS.join(','),
    });
    const body = await this.requestJson(url, { method: 'GET' });

    return mapPhoneNumberState(body);
  }

  /**
   * Reads the Meta app that issued the access token (`GET /app`), for example to find the app id used by
   * resumable uploads. Needs no app id: Meta answers the app of the token.
   *
   * @returns App id and name, when Meta sends them
   * @throws {WhatsAppApiError} When the Graph API answers with an error
   * @example
   * ```typescript
   * const { id } = await client.getApp();
   * ```
   */
  async getApp(): Promise<GetAppResult> {
    const body = await this.requestJson(this.graphUrl('app'), { method: 'GET' });
    const record = isJsonObject(body) ? body : undefined;

    return {
      id: isNonEmptyString(record?.['id']) ? String(record?.['id']) : undefined,
      name: isNonEmptyString(record?.['name']) ? String(record?.['name']) : undefined,
      raw: body,
    };
  }
}
