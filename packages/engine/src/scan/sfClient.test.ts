import { afterEach, describe, expect, it, vi } from 'vitest';
import { CorsBlockedError, NetworkError, SfClient } from './sfClient.js';

const client = new SfClient({
  accessToken: 'x',
  instanceUrl: 'https://acme.my.salesforce.com',
  apiVersion: '66.0',
} as ConstructorParameters<typeof SfClient>[0]);

describe('a request that never reaches Salesforce', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is a network error in Node', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('fetch failed')));
    await expect(client.query('SELECT Id FROM X')).rejects.toBeInstanceOf(NetworkError);
  });

  it('is reported as blocked by the browser in a Web Worker, which has no document', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
    vi.stubGlobal('WorkerGlobalScope', class {});
    await expect(client.query('SELECT Id FROM X')).rejects.toBeInstanceOf(CorsBlockedError);
  });
});
