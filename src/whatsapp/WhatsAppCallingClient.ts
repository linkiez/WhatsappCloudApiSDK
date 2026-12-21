import { isJsonArray, isJsonObject, type JsonObject, type JsonValue } from './Json.js';
import type {
  CallActionResult,
  GetCallPermissionsParams,
  GetCallPermissionsResult,
  GetCallingSettingsParams,
  GetCallingSettingsResult,
  SendCallPermissionRequestParams,
  StartCallParams,
  StartCallResult,
  WhatsAppCallingSettings,
} from './WhatsAppCallingTypes.js';
import { WhatsAppClient } from './WhatsAppClient.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import type { WhatsAppSendMessageResult } from './WhatsAppMessageTypes.js';
import { WhatsAppPhoneBase, type WhatsAppPhoneClientOptions } from './WhatsAppPhoneBase.js';
import { isNonEmptyString } from './whatsAppUtils.js';

export type * from './WhatsAppCallingTypes.js';

function requireCallId(callId: string): void {
  if (!isNonEmptyString(callId)) throw new WhatsAppValidationError('WhatsApp callId is required');
}

function requireSdp(sdp: string, label: string): void {
  if (!isNonEmptyString(sdp)) throw new WhatsAppValidationError(`WhatsApp ${label} SDP is required`);
}

/**
 * WhatsApp Business Calling API of a phone number: call control (`/<PHONE_ID>/calls`), calling settings,
 * call permissions and the call permission request message. SDP always travels inside `session`.
 *
 * @example
 * ```typescript
 * const calling = new WhatsAppCallingClient({ accessToken, apiVersion, phoneNumberId });
 * const { callId } = await calling.startCall({ to: '5511999999999', sdpOffer });
 * ```
 */
export default class WhatsAppCallingClient extends WhatsAppPhoneBase {
  private readonly messages: WhatsAppClient;

  constructor(options: WhatsAppPhoneClientOptions) {
    super(options);
    this.messages = new WhatsAppClient(options);
  }

  /**
   * Starts a business-initiated call (requires the user's call permission).
   *
   * @param params - Recipient (`to` or BSUID `recipient`) and SDP offer
   * @returns The call id
   * @throws {WhatsAppValidationError} When the recipient or the SDP is missing
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async startCall(params: StartCallParams): Promise<StartCallResult> {
    if (!isNonEmptyString(params?.to) && !isNonEmptyString(params?.recipient)) {
      throw new WhatsAppValidationError('WhatsApp to or recipient is required');
    }
    requireSdp(params.sdpOffer, 'offer');

    const raw = await this.requestJson(this.phoneUrl('calls'), {
      method: 'POST',
      body: {
        messaging_product: 'whatsapp',
        ...(isNonEmptyString(params.to) ? { to: params.to } : { recipient: params.recipient as string }),
        action: 'connect',
        session: { sdp_type: 'offer', sdp: params.sdpOffer },
        ...(isNonEmptyString(params.bizOpaqueCallbackData)
          ? { biz_opaque_callback_data: params.bizOpaqueCallbackData }
          : {}),
        ...(params.recording === undefined ? {} : { recording: params.recording }),
        ...(params.transcription === undefined ? {} : { transcription: params.transcription }),
        ...(isNonEmptyString(params.messagingAccountId) ? { messaging_account_id: params.messagingAccountId } : {}),
      },
    });

    const calls = isJsonObject(raw) && isJsonArray(raw['calls']) ? raw['calls'] : [];
    const first = calls[0];
    return { callId: isJsonObject(first) && isNonEmptyString(first['id']) ? first['id'] : undefined, raw };
  }

  /**
   * Pre-accepts an inbound call so media can start before the call is answered.
   *
   * @param callId - Call id from the `calls` webhook
   * @param sdpAnswer - SDP answer
   * @returns Whether Meta accepted the action
   * @throws {WhatsAppValidationError} When the id or the SDP is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async preAccept(callId: string, sdpAnswer: string): Promise<CallActionResult> {
    return this.answer('pre_accept', callId, sdpAnswer);
  }

  /**
   * Accepts an inbound call.
   *
   * @param callId - Call id from the `calls` webhook
   * @param sdpAnswer - SDP answer
   * @param options - `bizOpaqueCallbackData` echoed in the call webhooks (optional)
   * @returns Whether Meta accepted the action
   * @throws {WhatsAppValidationError} When the id or the SDP is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async accept(
    callId: string,
    sdpAnswer: string,
    options: { bizOpaqueCallbackData?: string } = {},
  ): Promise<CallActionResult> {
    return this.answer('accept', callId, sdpAnswer, options.bizOpaqueCallbackData);
  }

  /**
   * Rejects an inbound call.
   *
   * @param callId - Call id from the `calls` webhook
   * @returns Whether Meta accepted the action
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async reject(callId: string): Promise<CallActionResult> {
    return this.control('reject', callId);
  }

  /**
   * Terminates an active call.
   *
   * @param callId - Call id
   * @returns Whether Meta accepted the action
   * @throws {WhatsAppValidationError} When the id is blank
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async terminate(callId: string): Promise<CallActionResult> {
    return this.control('terminate', callId);
  }

  /**
   * Changes the calling settings of the number (only the keys sent change, except `call_hours`, which is replaced).
   *
   * @param settings - Calling settings
   * @returns Whether Meta accepted the update
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async updateCallingSettings(settings: WhatsAppCallingSettings): Promise<CallActionResult> {
    const raw = await this.requestJson(this.phoneUrl('settings'), {
      method: 'POST',
      body: { calling: settings as JsonObject },
    });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }

  /**
   * Reads the calling settings of the number.
   *
   * @param params - `includeSipCredentials` also returns the SIP password (keep the answer out of logs)
   * @returns The `calling` object
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async getCallingSettings(params: GetCallingSettingsParams = {}): Promise<GetCallingSettingsResult> {
    const raw = await this.requestJson(
      this.phoneUrl('settings', { include_sip_credentials: params.includeSipCredentials ? 'true' : undefined }),
      { method: 'GET' },
    );
    const calling = isJsonObject(raw) ? raw['calling'] : undefined;
    return { settings: (isJsonObject(calling) ? calling : {}) as WhatsAppCallingSettings, raw };
  }

  /**
   * Reads whether the business may call a user (permission state and per-action limits).
   *
   * @param params - Phone (`userWaId`) or BSUID (`recipient`) of the user
   * @returns Permission status, expiry and the actions allowed
   * @throws {WhatsAppValidationError} When neither identifier is sent
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async getCallPermissions(params: GetCallPermissionsParams): Promise<GetCallPermissionsResult> {
    if (!isNonEmptyString(params?.userWaId) && !isNonEmptyString(params?.recipient)) {
      throw new WhatsAppValidationError('WhatsApp userWaId or recipient is required');
    }

    const raw = await this.requestJson(
      this.phoneUrl('call_permissions', isNonEmptyString(params.userWaId)
        ? { user_wa_id: params.userWaId }
        : { recipient: params.recipient }),
      { method: 'GET' },
    );
    const root = isJsonObject(raw) ? raw : {};
    const permission = isJsonObject(root['permission']) ? root['permission'] : {};
    const actions = isJsonArray(root['actions']) ? root['actions'] : [];

    return {
      permissionStatus: isNonEmptyString(permission['status']) ? permission['status'] : undefined,
      expirationTime: typeof permission['expiration_time'] === 'number' ? permission['expiration_time'] : undefined,
      actions: actions.filter(isJsonObject).map((action) => ({
        actionName: isNonEmptyString(action['action_name']) ? action['action_name'] : undefined,
        canPerformAction: typeof action['can_perform_action'] === 'boolean' ? action['can_perform_action'] : undefined,
        limits: isJsonArray(action['limits']) ? action['limits'] : [],
      })),
      raw,
    };
  }

  /**
   * Sends the call permission request (interactive `call_permission_request`). Meta limits it to 1 per 24 hours
   * and 2 per 7 days per user.
   *
   * @param params - Recipient (`to` or BSUID `recipient`) and the body text
   * @returns The message id
   * @throws {WhatsAppValidationError} When the recipient or the text is missing
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async sendCallPermissionRequest(params: SendCallPermissionRequestParams): Promise<WhatsAppSendMessageResult> {
    if (!isNonEmptyString(params?.bodyText)) throw new WhatsAppValidationError('WhatsApp bodyText is required');

    return this.messages.sendMessage({
      type: 'interactive',
      to: params.to,
      recipient: params.recipient,
      interactive: {
        type: 'call_permission_request',
        body: { text: params.bodyText },
        action: { name: 'call_permission_request' },
      },
    });
  }

  private async answer(
    action: 'pre_accept' | 'accept',
    callId: string,
    sdpAnswer: string,
    bizOpaqueCallbackData?: string,
  ): Promise<CallActionResult> {
    requireCallId(callId);
    requireSdp(sdpAnswer, 'answer');
    return this.post({
      messaging_product: 'whatsapp',
      call_id: callId,
      action,
      session: { sdp_type: 'answer', sdp: sdpAnswer },
      ...(isNonEmptyString(bizOpaqueCallbackData) ? { biz_opaque_callback_data: bizOpaqueCallbackData } : {}),
    });
  }

  private async control(action: 'reject' | 'terminate', callId: string): Promise<CallActionResult> {
    requireCallId(callId);
    return this.post({ messaging_product: 'whatsapp', call_id: callId, action });
  }

  private async post(body: JsonValue): Promise<CallActionResult> {
    const raw = await this.requestJson(this.phoneUrl('calls'), { method: 'POST', body });
    return { success: isJsonObject(raw) && raw['success'] === true, raw };
  }
}
