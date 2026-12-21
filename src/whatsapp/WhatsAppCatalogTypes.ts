import type { JsonValue } from './Json.js';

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
