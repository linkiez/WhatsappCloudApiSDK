import { Blob, Buffer } from 'node:buffer';
import { FormData } from 'undici';

import type { JsonValue } from './Json.js';
import { isJsonObject } from './Json.js';
import { WhatsAppApiError, WhatsAppValidationError } from './WhatsAppErrors.js';
import {
    defaultRequestFn,
    readJsonSafely,
    type WhatsAppRequestFn,
} from './WhatsAppRequest.js';
import { buildGraphUrl, isNonEmptyString, requireApiVersion } from './whatsAppUtils.js';

export type WhatsAppMediaClientOptions = {
  accessToken: string;
  phoneNumberId: string;
  /** Graph API version (required), e.g. `WHATSAPP_GRAPH_API_DEFAULT_VERSION`. */
  apiVersion: string;
  baseUrl?: string;
  requestFn?: WhatsAppRequestFn;
};

export type UploadWhatsAppMediaParams = {
  fileName: string;
  contentType: string;
  content: Uint8Array;
};

export type GetWhatsAppMediaUrlParams = {
  mediaId: string;
};

export type DownloadWhatsAppMediaParams = {
  mediaUrl: string;
};

export type DeleteWhatsAppMediaParams = {
  mediaId: string;
};

export type UploadResumableParams = {
  /** Id of the Meta app that owns the access token. */
  appId: string;
  fileName: string;
  contentType: string;
  content: Uint8Array;
};

export type UploadResumableResult = {
  /** File handle (`h`) to use as `example.header_handle` of a template or as `profile_picture_handle`. */
  handle: string;
};

export default class WhatsAppMediaClient {
  private readonly accessToken: string;
  private readonly phoneNumberId: string;
  private readonly apiVersion: string;
  private readonly baseUrl: string;
  private readonly requestFn: WhatsAppRequestFn;

  constructor(options: WhatsAppMediaClientOptions) {
    if (!isNonEmptyString(options?.accessToken)) {
      throw new WhatsAppValidationError('WhatsApp accessToken is required');
    }

    if (!isNonEmptyString(options?.phoneNumberId)) {
      throw new WhatsAppValidationError('WhatsApp phoneNumberId is required');
    }

    this.accessToken = options.accessToken;
    this.phoneNumberId = options.phoneNumberId;
    this.apiVersion = requireApiVersion(options.apiVersion);
    this.baseUrl = isNonEmptyString(options.baseUrl)
      ? options.baseUrl
      : 'https://graph.facebook.com';
    this.requestFn = options.requestFn ?? defaultRequestFn;
  }

  async uploadMedia(
    params: UploadWhatsAppMediaParams,
  ): Promise<{ mediaId: string }> {
    if (!isNonEmptyString(params.fileName)) {
      throw new WhatsAppValidationError('fileName is required');
    }

    if (!isNonEmptyString(params.contentType)) {
      throw new WhatsAppValidationError('contentType is required');
    }

    if (!params.content || params.content.length === 0) {
      throw new WhatsAppValidationError('content is required');
    }

    const url = buildGraphUrl(
      this.baseUrl,
      this.apiVersion,
      `${this.phoneNumberId}/media`,
    );

    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('type', params.contentType);
    const blob = new Blob([Buffer.from(params.content)], {
      type: params.contentType,
    });
    form.append('file', blob, params.fileName);

    const response = await this.requestFn(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
      body: form,
    });

    const body = await readJsonSafely(response.body);

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new WhatsAppApiError('WhatsApp media upload failed', {
        statusCode: response.statusCode,
        responseBody: body,
        raw: body,
      });
    }

    const mediaId = (() => {
      if (!isJsonObject(body)) return undefined;
      const id = body['id'];
      return isNonEmptyString(id) ? id : undefined;
    })();

    if (!mediaId) {
      throw new WhatsAppApiError('WhatsApp media upload returned invalid body', {
        responseBody: body,
        raw: body,
      });
    }

    return { mediaId };
  }

  async getMediaUrl(
    params: GetWhatsAppMediaUrlParams,
  ): Promise<{ url: string; raw?: JsonValue }> {
    if (!isNonEmptyString(params.mediaId)) {
      throw new WhatsAppValidationError('mediaId is required');
    }

    const url = buildGraphUrl(this.baseUrl, this.apiVersion, params.mediaId);

    const response = await this.requestFn(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    const body = await readJsonSafely(response.body);

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new WhatsAppApiError('WhatsApp get media url failed', {
        statusCode: response.statusCode,
        responseBody: body,
        raw: body,
      });
    }

    const mediaUrl = (() => {
      if (!isJsonObject(body)) return undefined;
      const urlValue = body['url'];
      return isNonEmptyString(urlValue) ? urlValue : undefined;
    })();

    if (!mediaUrl) {
      throw new WhatsAppApiError('WhatsApp get media url returned invalid body', {
        responseBody: body,
        raw: body,
      });
    }

    return { url: mediaUrl, raw: body };
  }

  async downloadMedia(
    params: DownloadWhatsAppMediaParams,
  ): Promise<{ content: Uint8Array }> {
    if (!isNonEmptyString(params.mediaUrl)) {
      throw new WhatsAppValidationError('mediaUrl is required');
    }

    const response = await this.requestFn(params.mediaUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    if (response.statusCode < 200 || response.statusCode >= 300) {
      const body = await readJsonSafely(response.body);
      throw new WhatsAppApiError('WhatsApp download media failed', {
        statusCode: response.statusCode,
        responseBody: body,
        raw: body,
      });
    }

    const bytes = await response.body.arrayBuffer();
    return { content: new Uint8Array(bytes) };
  }

  async deleteMedia(params: DeleteWhatsAppMediaParams): Promise<void> {
    if (!isNonEmptyString(params.mediaId)) {
      throw new WhatsAppValidationError('mediaId is required');
    }

    const url = buildGraphUrl(this.baseUrl, this.apiVersion, params.mediaId);

    const response = await this.requestFn(url, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    const body = await readJsonSafely(response.body);

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new WhatsAppApiError('WhatsApp delete media failed', {
        statusCode: response.statusCode,
        responseBody: body,
        raw: body,
      });
    }
  }

  /**
   * Uploads a file through Meta's Resumable Upload API (`POST /<APP_ID>/uploads`, then `POST /upload:<session>`),
   * used for template sample media and the business profile picture.
   *
   * @param params - App id, file name, MIME type and bytes
   * @returns The file handle
   * @throws {WhatsAppValidationError} When a field is blank or the file is empty
   * @throws {WhatsAppApiError} When Meta refuses the session or the bytes, or omits the id / handle
   */
  async uploadResumable(params: UploadResumableParams): Promise<UploadResumableResult> {
    if (!isNonEmptyString(params?.appId)) throw new WhatsAppValidationError('appId is required');
    if (!isNonEmptyString(params.fileName)) throw new WhatsAppValidationError('fileName is required');
    if (!isNonEmptyString(params.contentType)) throw new WhatsAppValidationError('contentType is required');
    if (!(params.content instanceof Uint8Array) || params.content.length === 0) {
      throw new WhatsAppValidationError('content is required');
    }

    const authorization = { Authorization: `OAuth ${this.accessToken}` };
    const session = await this.readResumableField(
      await this.requestFn(
        buildGraphUrl(this.baseUrl, this.apiVersion, `${params.appId}/uploads`, {
          file_name: params.fileName,
          file_length: String(params.content.length),
          file_type: params.contentType,
        }),
        { method: 'POST', headers: authorization },
      ),
      'id',
    );

    const handle = await this.readResumableField(
      await this.requestFn(buildGraphUrl(this.baseUrl, this.apiVersion, session), {
        method: 'POST',
        headers: { ...authorization, file_offset: '0' },
        body: params.content,
      }),
      'h',
    );

    return { handle };
  }

  private async readResumableField(
    response: Awaited<ReturnType<WhatsAppRequestFn>>,
    field: 'id' | 'h',
  ): Promise<string> {
    const body = await readJsonSafely(response.body);
    const failed = response.statusCode < 200 || response.statusCode >= 300;
    const value = isJsonObject(body) ? body[field] : undefined;

    if (failed || !isNonEmptyString(value)) {
      throw new WhatsAppApiError(
        failed ? 'WhatsApp resumable upload failed' : `WhatsApp resumable upload response missing ${field}`,
        { statusCode: response.statusCode, responseBody: body, raw: body },
      );
    }
    return value;
  }
}
