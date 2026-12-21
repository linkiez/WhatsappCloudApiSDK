import { isJsonArray, isJsonObject, type JsonValue } from './Json.js';
import { WhatsAppValidationError } from './WhatsAppErrors.js';
import type {
  GetAnalyticsParams,
  GetPricingAnalyticsParams,
  GetTemplateAnalyticsParams,
  WhatsAppAnalyticsPeriod,
  WhatsAppAnalyticsResult,
} from './WhatsAppAnalyticsTypes.js';
import { WhatsAppManagementFlowsClient } from './WhatsAppManagementFlowsClient.js';
import { isNonEmptyString } from './whatsAppUtils.js';

const MAX_TEMPLATE_IDS = 10;

function checkPeriod(period: WhatsAppAnalyticsPeriod): void {
  if (!isNonEmptyString(period?.wabaId)) throw new WhatsAppValidationError('WhatsApp WABA ID is required');
  if (!Number.isFinite(period.start) || !Number.isFinite(period.end) || period.start >= period.end) {
    throw new WhatsAppValidationError('WhatsApp analytics period needs start before end (Unix seconds)');
  }
}

/** Phone numbers are digits-only ids sent unquoted; everything else is JSON quoted. */
function list(values: Array<string | number>): string {
  return `[${values.map((v) => (typeof v === 'number' || /^\d+$/.test(v) ? String(v) : JSON.stringify(v))).join(',')}]`;
}

function quotedList(values: string[]): string {
  return `[${values.map((v) => JSON.stringify(v)).join(',')}]`;
}

function firstArray(...candidates: Array<JsonValue | undefined>): JsonValue[] {
  for (const candidate of candidates) if (isJsonArray(candidate)) return candidate;
  return [];
}

/**
 * WABA analytics: messaging (`analytics`), pricing (`pricing_analytics`) and template (`template_analytics`).
 */
export class WhatsAppManagementAnalyticsClient extends WhatsAppManagementFlowsClient {
  /**
   * Reads message volume (sent and delivered) of the WABA.
   *
   * @param params - Period, granularity and optional filters
   * @returns The data points of the period
   * @throws {WhatsAppValidationError} When the WABA or the period is invalid
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async getAnalytics(params: GetAnalyticsParams): Promise<WhatsAppAnalyticsResult> {
    checkPeriod(params);
    const parts = [
      `analytics.start(${params.start})`,
      `end(${params.end})`,
      `granularity(${params.granularity})`,
      ...(params.phoneNumbers?.length ? [`phone_numbers(${list(params.phoneNumbers)})`] : []),
      ...(params.productTypes?.length ? [`product_types(${list(params.productTypes)})`] : []),
      ...(params.countryCodes?.length ? [`country_codes(${quotedList(params.countryCodes)})`] : []),
    ];
    const raw = await this.requestJson(this.graphUrl(params.wabaId, { fields: parts.join('.') }), { method: 'GET' });
    const analytics = isJsonObject(raw) ? raw['analytics'] : undefined;
    return { dataPoints: firstArray(isJsonObject(analytics) ? analytics['data_points'] : undefined), raw };
  }

  /**
   * Reads cost and volume by pricing category, type, country and tier.
   *
   * @param params - Period, granularity, metrics and dimensions
   * @returns The data points of the period
   * @throws {WhatsAppValidationError} When the WABA or the period is invalid
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async getPricingAnalytics(params: GetPricingAnalyticsParams): Promise<WhatsAppAnalyticsResult> {
    checkPeriod(params);
    const parts = [
      `pricing_analytics.start(${params.start})`,
      `end(${params.end})`,
      `granularity(${params.granularity})`,
      ...(params.phoneNumbers?.length ? [`phone_numbers(${list(params.phoneNumbers)})`] : []),
      ...(params.countryCodes?.length ? [`country_codes(${quotedList(params.countryCodes)})`] : []),
      ...(params.metricTypes?.length ? [`metric_types(${quotedList(params.metricTypes)})`] : []),
      ...(params.pricingTypes?.length ? [`pricing_types(${quotedList(params.pricingTypes)})`] : []),
      ...(params.pricingCategories?.length ? [`pricing_categories(${quotedList(params.pricingCategories)})`] : []),
      ...(params.dimensions?.length ? [`dimensions(${quotedList(params.dimensions)})`] : []),
    ];
    const raw = await this.requestJson(this.graphUrl(params.wabaId, { fields: parts.join('.') }), { method: 'GET' });
    const pricing = isJsonObject(raw) ? raw['pricing_analytics'] : undefined;
    const first = isJsonObject(pricing) && isJsonArray(pricing['data']) ? pricing['data'][0] : undefined;
    return { dataPoints: firstArray(isJsonObject(first) ? first['data_points'] : undefined), raw };
  }

  /**
   * Reads sent, delivered, read, clicked and cost per template (`/<WABA>/template_analytics`, daily).
   * Requires `is_enabled_for_insights` to be turned on once for the WABA (not done by this client).
   *
   * @param params - Period and up to 10 template ids
   * @returns The data points of the period
   * @throws {WhatsAppValidationError} When the period is invalid or there are 0 or more than 10 template ids
   * @throws {WhatsAppApiError} When the Graph API returns a non-2xx response
   */
  async getTemplateAnalytics(params: GetTemplateAnalyticsParams): Promise<WhatsAppAnalyticsResult> {
    checkPeriod(params);
    if (!Array.isArray(params.templateIds) || params.templateIds.length === 0) {
      throw new WhatsAppValidationError('WhatsApp template ids are required');
    }
    if (params.templateIds.length > MAX_TEMPLATE_IDS) {
      throw new WhatsAppValidationError(`WhatsApp template analytics accepts at most ${MAX_TEMPLATE_IDS} templates`);
    }

    const raw = await this.requestJson(
      this.graphUrl(`${params.wabaId}/template_analytics`, {
        start: String(params.start),
        end: String(params.end),
        granularity: 'DAILY',
        template_ids: list(params.templateIds),
        metric_types: params.metricTypes?.join(','),
        product_type: params.productType,
        use_waba_timezone: params.useWabaTimezone === undefined ? undefined : String(params.useWabaTimezone),
      }),
      { method: 'GET' },
    );
    const first = isJsonObject(raw) && isJsonArray(raw['data']) ? raw['data'][0] : undefined;
    return { dataPoints: firstArray(isJsonObject(first) ? first['data_points'] : undefined), raw };
  }
}
