/** Single-product interactive message (`type: 'product'`): one catalog item with a View button. */
export type WhatsAppProductInteractive = {
  type: 'product';
  /** Optional, up to 1024 characters. */
  body?: { text: string };
  /** Optional, up to 60 characters. */
  footer?: { text: string };
  action: {
    /** Catalog connected to the WhatsApp Business Account. */
    catalog_id: string;
    /** Content ID (SKU) of the item in the catalog. */
    product_retailer_id: string;
  };
};

/** Section of a multi-product message. */
export type WhatsAppProductListSection = {
  title: string;
  product_items: Array<{ product_retailer_id: string }>;
};

/** Multi-product interactive message (`type: 'product_list'`): up to 30 items in sections. */
export type WhatsAppProductListInteractive = {
  type: 'product_list';
  /** Required by Meta and must be a text header. */
  header: { type: 'text'; text: string };
  body: { text: string };
  footer?: { text: string };
  action: {
    catalog_id: string;
    sections: WhatsAppProductListSection[];
  };
};

/** Catalog interactive message (`type: 'catalog_message'`): a View catalog button. */
export type WhatsAppCatalogMessageInteractive = {
  type: 'catalog_message';
  /** Up to 1024 characters. */
  body: { text: string };
  /** Up to 60 characters. */
  footer?: { text: string };
  action: {
    name: 'catalog_message';
    /** Without it WhatsApp uses the image of the first catalog item as the thumbnail. */
    parameters?: { thumbnail_product_retailer_id?: string };
  };
};
