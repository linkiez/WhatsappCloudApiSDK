import type { WhatsAppRequestFn } from './WhatsAppRequest.js';

/** Options of {@link WhatsAppOAuthClient}. It holds no access token: the token is what the exchange produces. */
export type WhatsAppOAuthClientOptions = {
  /** Graph API version (required), e.g. `WHATSAPP_GRAPH_API_DEFAULT_VERSION`. */
  apiVersion: string;
  baseUrl?: string;
  requestFn?: WhatsAppRequestFn;
};

/** Credentials and one-time code of an Embedded Signup exchange. */
export type ExchangeOAuthCodeParams = {
  /** Meta app id. */
  clientId: string;
  /** Meta app secret; it travels in the query string, so it never appears in errors raised by the SDK. */
  clientSecret: string;
  /** Short-lived code returned by the Embedded Signup `FB.login` callback. */
  code: string;
  /** `redirect_uri` used when the code was issued. */
  redirectUri: string;
};

/** Access token returned by the exchange. */
export type ExchangeOAuthCodeResult = {
  accessToken: string;
  tokenType?: string;
  /** Lifetime in seconds, when Meta sends it. */
  expiresIn?: number;
};
