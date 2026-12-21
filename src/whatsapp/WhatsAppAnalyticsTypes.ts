import type { JsonValue } from './Json.js';

/** Period shared by the analytics queries: Unix timestamps in seconds. */
export type WhatsAppAnalyticsPeriod = {
  wabaId: string;
  start: number;
  end: number;
};

/** Granularity accepted by `analytics`. */
export type WhatsAppAnalyticsGranularity = 'HALF_HOUR' | 'DAY' | 'MONTH';

/** Granularity accepted by `pricing_analytics` (differs from `analytics`). */
export type WhatsAppPricingGranularity = 'HALF_HOUR' | 'DAILY' | 'MONTHLY';

export type GetAnalyticsParams = WhatsAppAnalyticsPeriod & {
  granularity: WhatsAppAnalyticsGranularity;
  phoneNumbers?: string[];
  /** Product types: 0 notification, 2 customer support, 100 unknown. */
  productTypes?: number[];
  countryCodes?: string[];
};

export type GetPricingAnalyticsParams = WhatsAppAnalyticsPeriod & {
  granularity: WhatsAppPricingGranularity;
  phoneNumbers?: string[];
  countryCodes?: string[];
  metricTypes?: Array<'COST' | 'VOLUME'>;
  pricingTypes?: string[];
  pricingCategories?: string[];
  dimensions?: Array<'COUNTRY' | 'PHONE' | 'PRICING_CATEGORY' | 'PRICING_TYPE' | 'TIER'>;
};

/** Template analytics only supports daily granularity. */
export type GetTemplateAnalyticsParams = WhatsAppAnalyticsPeriod & {
  /** At most 10 template ids. */
  templateIds: string[];
  /** For example `SENT`, `DELIVERED`, `READ`, `CLICKED`, `COST`. */
  metricTypes?: string[];
  productType?: 'CLOUD_API' | 'MARKETING_MESSAGES_LITE_API';
  useWabaTimezone?: boolean;
};

/** Data points extracted from an analytics answer plus the whole body. */
export type WhatsAppAnalyticsResult = {
  dataPoints: JsonValue[];
  raw: JsonValue | undefined;
};
