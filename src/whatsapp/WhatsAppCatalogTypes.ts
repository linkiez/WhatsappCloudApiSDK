import type { JsonValue } from './Json.js';
import type { WhatsAppSuccessResult } from './WhatsAppPhoneAdminTypes.js';

/** Options of `listCatalogProducts`. */
export type ListCatalogProductsParams = {
  /** Page size; positive integer. */
  limit?: number;
  /** Cursor returned in `paging.after` by the previous page. */
  after?: string;
  /** Product fields to read; defaults to {@link DEFAULT_CATALOG_PRODUCT_FIELDS}. */
  fields?: string[];
};

/** Product of a Meta catalog. Only the fields requested in `fields` are present. */
export type WhatsAppCatalogProduct = {
  id: string;
  /** Content ID (SKU) used as `product_retailer_id` in catalog messages. */
  retailer_id?: string;
  name?: string;
  description?: string;
  /** Price as formatted by Meta for the item currency (for example `R$ 300,00`). */
  price?: string;
  currency?: string;
  availability?: string;
  image_url?: string;
  url?: string;
};

/** Cursors of the next and previous pages. */
export type WhatsAppCatalogPaging = { after?: string; before?: string; hasNext: boolean };

/** One page of catalog products. */
export type ListCatalogProductsResult = {
  products: WhatsAppCatalogProduct[];
  paging?: WhatsAppCatalogPaging;
  raw: JsonValue | undefined;
};

/** Commerce settings of a number (`whatsapp_commerce_settings`). */
export type WhatsAppCommerceSettings = {
  /** Catalog connected to the number; null when none (Meta answers the number's own id then). */
  catalogId: string | null;
  isCartEnabled?: boolean;
  isCatalogVisible?: boolean;
  raw: JsonValue | undefined;
};

/** Fields to change in the commerce settings; at least one. */
export type UpdateCommerceSettingsParams = {
  isCartEnabled?: boolean;
  isCatalogVisible?: boolean;
};

/** Outcome of `updateCommerceSettings`. */
export type UpdateCommerceSettingsResult = WhatsAppSuccessResult;
