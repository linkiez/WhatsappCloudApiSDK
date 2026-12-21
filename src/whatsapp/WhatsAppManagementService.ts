import { isJsonArray, isJsonObject } from './Json.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import { WhatsAppManagementRegistrationClient } from './WhatsAppManagementRegistrationClient.js';
import type {
  GetWabaFieldsParams,
  GetWabaFieldsResult,
  ListPhoneNumbersParams,
  ListPhoneNumbersResult,
  PhoneNumberSummary,
} from './WhatsAppManagementTypes.js';
import { buildGraphUrl, isNonEmptyString } from './whatsAppUtils.js';

export type * from './WhatsAppManagementTypes.js';
export type * from './WhatsAppTemplateTypes.js';
export type * from './WhatsAppFlowTypes.js';
export type * from './WhatsAppAnalyticsTypes.js';
export type * from './WhatsAppPhoneAdminTypes.js';

export default class WhatsAppManagementClient extends WhatsAppManagementRegistrationClient {
  async listPhoneNumbers(
    params: ListPhoneNumbersParams,
  ): Promise<ListPhoneNumbersResult> {
    if (!isNonEmptyString(params?.wabaId)) {
      throw new WhatsAppValidationError('WhatsApp WABA ID is required');
    }
  
    const url = buildGraphUrl(
      this.baseUrl,
      this.apiVersion,
      `${params.wabaId}/phone_numbers`,
      {
        fields:
          params.fields && params.fields.length > 0
            ? params.fields.join(',')
            : undefined,
      },
    );
  
    const body = await this.requestJson(url, { method: 'GET' });

    const dataValue = isJsonObject(body) ? body['data'] : undefined;
    const data = isJsonArray(dataValue) ? dataValue : [];
  
    const phoneNumbers: PhoneNumberSummary[] = data.map((item) => {
      if (!isJsonObject(item)) return {};

      return {
        id: isNonEmptyString(item['id']) ? String(item['id']) : undefined,
        displayPhoneNumber: isNonEmptyString(item['display_phone_number'])
          ? String(item['display_phone_number'])
          : undefined,
        verifiedName: isNonEmptyString(item['verified_name'])
          ? String(item['verified_name'])
          : undefined,
        status: isNonEmptyString(item['status']) ? String(item['status']) : undefined,
      };
    });
  
    return { phoneNumbers, raw: body };
  }

  async getWabaFields(
    params: GetWabaFieldsParams,
  ): Promise<GetWabaFieldsResult> {
    if (!isNonEmptyString(params?.wabaId)) {
      throw new WhatsAppValidationError('WhatsApp WABA ID is required');
    }
  
    if (!Array.isArray(params.fields) || params.fields.length === 0) {
      throw new WhatsAppValidationError('WhatsApp fields are required');
    }
  
    const url = buildGraphUrl(this.baseUrl, this.apiVersion, params.wabaId, {
      fields: params.fields.join(','),
    });
  
    const body = await this.requestJson(url, { method: 'GET' });
  
    return { raw: body };
  }
}
