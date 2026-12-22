# WhatsApp Cloud API SDK

SDK em TypeScript (ESM) para consumir a WhatsApp Cloud API (Meta).

## Instalação

```bash
yarn add @linkiez/whatsapp-cloud-api-sdk
```

## Uso

```ts
import {
  WHATSAPP_GRAPH_API_DEFAULT_VERSION,
  WhatsAppClient,
} from '@linkiez/whatsapp-cloud-api-sdk';

const client = new WhatsAppClient({
  apiVersion: WHATSAPP_GRAPH_API_DEFAULT_VERSION,
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID!,
  accessToken: process.env.WHATSAPP_ACCESS_TOKEN!,
});

await client.sendTextMessage({
  to: '5511999999999',
  text: 'Olá!',
});
```

## Versão da Graph API

`apiVersion` é **obrigatório** em todos os clientes (`WhatsAppClient`, `WhatsAppManagementClient`,
`WhatsAppMediaClient`, `WhatsAppBlockClient`, `WhatsAppGroupsClient`, `WhatsAppCallingClient`, `WhatsAppCatalogClient`, `WhatsAppOAuthClient`); o SDK não assume versão padrão. Use
`WHATSAPP_GRAPH_API_DEFAULT_VERSION` (`v27.0`) como valor de referência e
`getGraphApiVersionStatus(version)` para saber se uma versão expirou ou quando expira
(`WHATSAPP_GRAPH_API_EXPIRY` é uma tabela estática, mantida a partir do changelog da Graph API).

```ts
const { expired, daysUntilExpiry } = getGraphApiVersionStatus('v21.0');
```

## Cadastro incorporado: troca do `code` e app do token

`WhatsAppOAuthClient` troca o `code` do Embedded Signup por um access token (`GET /oauth/access_token`). Como
`client_secret` e `code` vão na query string, nenhum erro do SDK (mensagem, `raw`, `cause`) traz a URL, o segredo, o
código ou o `redirect_uri`. `WhatsAppManagementClient.getApp()` lê o app que emitiu o token (`GET /app`).

```ts
const { accessToken } = await new WhatsAppOAuthClient({ apiVersion }).exchangeOAuthCode({
  clientId, clientSecret, code, redirectUri,
});
const { id: appId } = await new WhatsAppManagementClient({ accessToken, apiVersion }).getApp();
```

## Scripts

- `yarn test`
- `yarn build`
- `yarn release` (usa semantic-release)
