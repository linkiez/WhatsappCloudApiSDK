import { WhatsAppValidationError } from './WhatsAppErrors';
import WhatsAppBlockClient from './WhatsAppBlockService';
import WhatsAppCallingClient from './WhatsAppCallingClient';
import WhatsAppGroupsClient from './WhatsAppGroupsClient';
import { WhatsAppClient } from './WhatsAppClient';
import WhatsAppManagementClient from './WhatsAppManagementService';
import WhatsAppMediaClient from './WhatsAppMediaService';
import { WhatsAppOAuthClient } from './WhatsAppOAuthClient';

describe('apiVersion is required (no implicit default)', () => {
  const noVersion = { accessToken: 'token', phoneNumberId: '123' } as never;
  const blankVersion = { accessToken: 'token', phoneNumberId: '123', apiVersion: '  ' } as never;

  it.each([
    ['WhatsAppClient', (o: never) => new WhatsAppClient(o)],
    ['WhatsAppManagementClient', (o: never) => new WhatsAppManagementClient(o)],
    ['WhatsAppMediaClient', (o: never) => new WhatsAppMediaClient(o)],
    ['WhatsAppBlockClient', (o: never) => new WhatsAppBlockClient(o)],
    ['WhatsAppGroupsClient', (o: never) => new WhatsAppGroupsClient(o)],
    ['WhatsAppCallingClient', (o: never) => new WhatsAppCallingClient(o)],
    ['WhatsAppOAuthClient', (o: never) => new WhatsAppOAuthClient(o)],
  ])('%s rejects a missing apiVersion', (_name, build) => {
    expect(() => build(noVersion)).toThrow(WhatsAppValidationError);
    expect(() => build(noVersion)).toThrow('WhatsApp apiVersion is required');
  });

  it.each([
    ['WhatsAppClient', (o: never) => new WhatsAppClient(o)],
    ['WhatsAppManagementClient', (o: never) => new WhatsAppManagementClient(o)],
    ['WhatsAppMediaClient', (o: never) => new WhatsAppMediaClient(o)],
    ['WhatsAppBlockClient', (o: never) => new WhatsAppBlockClient(o)],
    ['WhatsAppGroupsClient', (o: never) => new WhatsAppGroupsClient(o)],
    ['WhatsAppCallingClient', (o: never) => new WhatsAppCallingClient(o)],
    ['WhatsAppOAuthClient', (o: never) => new WhatsAppOAuthClient(o)],
  ])('%s rejects a blank apiVersion', (_name, build) => {
    expect(() => build(blankVersion)).toThrow(WhatsAppValidationError);
  });
});
