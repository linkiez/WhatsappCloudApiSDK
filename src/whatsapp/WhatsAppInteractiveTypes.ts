import type { JsonObject } from './Json.js';
import type {
  WhatsAppCatalogMessageInteractive,
  WhatsAppProductInteractive,
  WhatsAppProductListInteractive,
} from './WhatsAppCatalogMessageTypes.js';
import type { WhatsAppMediaRef } from './WhatsAppMessageTypes.js';
import type {
  WhatsAppOrderDetailsInteractive,
  WhatsAppOrderStatusInteractive,
} from './WhatsAppPaymentMessageTypes.js';

/** A reply button of an interactive `button` message. */
export type WhatsAppInteractiveButtonReply = {
  id: string;
  title: string;
};

/** A row of an interactive `list` message. */
export type WhatsAppInteractiveListRow = {
  id: string;
  title: string;
  description?: string;
};

/** A section of an interactive `list` message. */
export type WhatsAppInteractiveListSection = {
  title?: string;
  rows: WhatsAppInteractiveListRow[];
};

/** Header of an interactive message (text or media). */
export type WhatsAppInteractiveHeader = {
  type: 'text' | 'image' | 'video' | 'document';
  text?: string;
  image?: WhatsAppMediaRef;
  video?: WhatsAppMediaRef;
  document?: WhatsAppMediaRef & { filename?: string };
};

/** Action of an interactive `flow` message (Flow message version 3). */
export type WhatsAppFlowMessageAction = {
  name: 'flow';
  parameters: {
    /** Flow message version, `'3'` for current Flows. */
    flow_message_version: string;
    /** Flow id. Send this or `flow_name`. */
    flow_id?: string;
    /** Flow name. Send this or `flow_id`. */
    flow_name?: string;
    /** Label of the button that opens the Flow. */
    flow_cta: string;
    /** `draft` opens an unpublished Flow (testing only). */
    mode?: 'draft' | 'published';
    /** Opaque token echoed back in the `nfm_reply` response. */
    flow_token?: string;
    flow_action?: 'navigate' | 'data_exchange';
    flow_action_payload?: { screen: string; data?: JsonObject };
  };
};

/** Interactive payload accepted by the `/messages` endpoint. */
export type WhatsAppInteractive =
  | {
      type: 'button';
      body: { text: string };
      footer?: { text: string };
      action: { buttons: Array<{ type: 'reply'; reply: WhatsAppInteractiveButtonReply }> };
      header?: WhatsAppInteractiveHeader;
    }
  | {
      type: 'list';
      body: { text: string };
      footer?: { text: string };
      action: { button: string; sections: WhatsAppInteractiveListSection[] };
      header?: WhatsAppInteractiveHeader;
    }
  | {
      type: 'cta_url';
      body: { text: string };
      footer?: { text: string };
      action: { name: 'cta_url'; parameters: { display_text: string; url: string } };
      header?: { type: 'text'; text: string };
    }
  | {
      type: 'location_request_message';
      body: { text: string };
      action: { name: 'send_location' };
    }
  | {
      type: 'flow';
      body: { text: string };
      footer?: { text: string };
      header?: WhatsAppInteractiveHeader;
      action: WhatsAppFlowMessageAction;
    }
  | {
      /** Button that starts a WhatsApp voice call to the business. */
      type: 'voice_call';
      /** Up to 1024 characters. */
      body: { text: string };
      /** Text header only, up to 60 characters. */
      header?: { type: 'text'; text: string };
      action: {
        name: 'voice_call';
        parameters?: {
          /** Button label, up to 20 characters (Meta default: "Call on WhatsApp"). */
          display_text?: string;
          /** Assumption (not confirmed in the docs read): minutes the button stays valid. */
          ttl_minutes?: number;
          /** Assumption (not confirmed in the docs read): opaque payload echoed in the call webhooks. */
          payload?: string;
        };
      };
    }
  | {
      /** Asks the contact to allow business-initiated calls (limits: 1 per 24 h, 2 per 7 days). */
      type: 'call_permission_request';
      body: { text: string };
      action: { name: 'call_permission_request' };
    }
  | WhatsAppProductInteractive
  | WhatsAppProductListInteractive
  | WhatsAppCatalogMessageInteractive
  | WhatsAppOrderDetailsInteractive
  | WhatsAppOrderStatusInteractive;
