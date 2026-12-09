import type { Session } from '../../auth/types.js';

/** A fake session for the demo org (no network calls are made with it). */
export function buildMockSession(apiVersion = '66.0', scope = 'api id'): Session {
  return {
    accessToken: 'MOCK_TOKEN_00D3x0000008cDaEAI',
    instanceUrl: 'https://nl-acme.my.salesforce.com',
    identityUrl: 'https://login.salesforce.com/id/00D3x0000008cDaEAI/0053x00000ABCDEAA3',
    tokenType: 'Bearer',
    issuedAt: new Date().toISOString(),
    scope,
    org: {
      orgId: '00D3x0000008cDaEAI',
      userId: '0053x00000ABCDEAA3',
      username: 'admin@acme-europe.nl.demo',
      displayName: 'Demo Admin',
      orgName: 'ACME Europe B.V.',
      orgType: 'Production',
    },
    environmentId: 'production',
    apiVersion,
    mock: true,
  };
}
