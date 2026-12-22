import type { JsonValue } from './Json.js';

/** Coexistence data sync: contacts (`smb_app_state_sync`) or message history (`history`). */
export type WhatsAppAppDataSyncType = 'smb_app_state_sync' | 'history';

export type SyncAppDataResult = {
  /** Id of the sync request, echoed in the sync webhooks. */
  requestId?: string;
  raw: JsonValue | undefined;
};

/** Outcome of an action that Meta answers with `{ success }`. */
export type WhatsAppSuccessResult = {
  success: boolean;
  raw: JsonValue | undefined;
};

export type RequestVerificationCodeParams = {
  codeMethod: 'SMS' | 'VOICE';
  /** Locale of the message, such as `pt_BR`. */
  language: string;
};

/** Number to add to a WABA (`addPhoneNumber`). */
export type AddPhoneNumberParams = {
  /** Country calling code, digits only (`55`). */
  countryCode: string;
  /** National number, digits only. */
  phoneNumber: string;
  /** Name shown on the number once Meta approves it. */
  verifiedName: string;
};

export type AddPhoneNumberResult = {
  /** Id Meta gave the number; it still needs a verification code and registration. */
  phoneNumberId: string;
  raw: JsonValue | undefined;
};

export type WhatsAppBusinessProfile = {
  /** 1 to 139 characters. */
  about?: string;
  address?: string;
  description?: string;
  email?: string;
  profilePictureUrl?: string;
  websites: string[];
  /** Industry, for example `OTHER` or `RETAIL`. */
  vertical?: string;
};

export type GetProfileResult = {
  profile: WhatsAppBusinessProfile;
  raw: JsonValue | undefined;
};

export type UpdateProfileParams = {
  about?: string;
  address?: string;
  description?: string;
  email?: string;
  vertical?: string;
  websites?: string[];
  /** Handle returned by `WhatsAppMediaClient.uploadResumable`. */
  profilePictureHandle?: string;
};

export type WhatsAppAutomationCommand = {
  /** Up to 32 characters. */
  name: string;
  /** Up to 256 characters. */
  description: string;
};

export type ConversationalAutomation = {
  /** Whether the welcome message is on; present only when Meta reports it. */
  enableWelcomeMessage?: boolean;
  commands: WhatsAppAutomationCommand[];
  /** Ice breakers. */
  prompts: string[];
};

/** Fields left out are not sent; Meta replaces what is sent. */
export type SetConversationalAutomationParams = {
  /** Turns the welcome message on or off; sent only when informed. */
  enableWelcomeMessage?: boolean;
  /** Up to 30 commands. */
  commands?: WhatsAppAutomationCommand[];
  /** Up to 4 ice breakers of up to 80 characters. */
  prompts?: string[];
};

export type GetConversationalAutomationResult = ConversationalAutomation & {
  raw: JsonValue | undefined;
};

export type CreateQrLinkParams = {
  /** Up to 140 characters. */
  prefilledMessage: string;
  /** Also generate the QR image. */
  imageFormat?: 'SVG' | 'PNG';
};

/** Options of `listQrLinks`. */
export type ListQrLinksParams = {
  /** Also ask Meta for the QR image in this format. */
  imageFormat?: 'SVG' | 'PNG';
};

export type WhatsAppQrLink = {
  code: string;
  prefilledMessage?: string;
  deepLinkUrl?: string;
  qrImageUrl?: string;
};

export type ListQrLinksResult = {
  links: WhatsAppQrLink[];
  raw: JsonValue | undefined;
};
