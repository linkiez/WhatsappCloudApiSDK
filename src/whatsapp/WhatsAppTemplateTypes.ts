import type { JsonValue } from './Json.js';

declare const __whatsAppStringBrand: unique symbol;
type WhatsAppExtensibleString = string & { readonly [__whatsAppStringBrand]: never };

export type WhatsAppTemplateCategory = 'MARKETING' | 'UTILITY' | 'AUTHENTICATION';

export type WhatsAppTemplateStatus =
  | 'APPROVED'
  | 'PENDING'
  | 'REJECTED'
  | 'PAUSED'
  | 'DISABLED'
  | WhatsAppExtensibleString;

export type WhatsAppMessageTemplateComponent = {
  type: 'HEADER' | 'BODY' | 'FOOTER' | 'BUTTONS' | WhatsAppExtensibleString;
  format?: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | WhatsAppExtensibleString;
  text?: string;
  example?: JsonValue;
  buttons?: JsonValue[];
};

export type WhatsAppMessageTemplate = {
  id?: string;
  name: string;
  language: string;
  category?: WhatsAppTemplateCategory;
  status?: WhatsAppTemplateStatus;
  components: WhatsAppMessageTemplateComponent[];
};

export type ListMessageTemplatesParams = {
  wabaId: string;
  fields?: string[];
  limit?: number;
  name?: string;
  status?: string;
};

export type CreateMessageTemplateBody = {
  name: string;
  language: string;
  category: WhatsAppTemplateCategory;
  components: WhatsAppMessageTemplateComponent[];
};

export type CreateMessageTemplateResult = {
  id?: string;
  name?: string;
  status?: WhatsAppTemplateStatus;
  category?: WhatsAppTemplateCategory;
  language?: string;
  raw: JsonValue | undefined;
};

export type UpdateMessageTemplateBody = {
  category?: WhatsAppTemplateCategory;
  components?: WhatsAppMessageTemplateComponent[];
};

export type DeleteMessageTemplateResult = {
  success: boolean;
  raw: JsonValue | undefined;
};
