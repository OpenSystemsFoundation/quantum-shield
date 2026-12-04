/**
 * The fictional org behind the public sample report (/demo).
 *
 * A small nonprofit on the Nonprofit Success Pack, with the kind of leftovers
 * a real org collects over a few years: an expired self-signed certificate
 * that SSO request signing still points at, remote sites from an address
 * verification service nobody uses any more, and an RSA-2048 identity
 * provider certificate. Every name, host and Id below is made up; the
 * third-party hosts are the vendors' public API hosts, nothing org-specific.
 *
 * It answers the same read-only queries a live org answers, so the sample is
 * produced by the real scanners and rule catalog, like a real scan.
 */
import { SalesforceApiError, type QueryResult, type ScanClient } from '@lib/scan/sfClient';
import { RSA_2048_CERT } from '@lib/scan/fixtures/testCertificates';

type Row = Record<string, unknown>;

const CERTIFICATES: Row[] = [
  {
    // Self-signed, created when SSO was set up, never renewed.
    Id: '0P1Hs0000004nQaKAI',
    DeveloperName: 'SSO_Request_Signing',
    MasterLabel: 'SSO_Request_Signing',
    KeySize: 2048,
    ExpirationDate: '2025-03-14',
  },
  {
    Id: '0P1Hs0000004pW2KAI',
    DeveloperName: 'Integration_JWT_2025',
    MasterLabel: 'Integration_JWT_2025',
    KeySize: 2048,
    ExpirationDate: '2027-09-30',
  },
];

const REMOTE_SITES: Row[] = [
  // Left behind by an old NPSP address verification setup, still plain HTTP.
  { Id: '0rpHs000000GxTzIAK', SiteName: 'SmartyStreets_Legacy', EndpointUrl: 'http://api.smartystreets.com', IsActive: true },
  // NPSP address verification remote sites. Address verification is switched
  // off in this org, but the sites are still active.
  { Id: '0rpHs000000GxU0IAK', SiteName: 'SmartyStreets_Street', EndpointUrl: 'https://us-street.api.smartystreets.com', IsActive: true },
  { Id: '0rpHs000000GxU1IAK', SiteName: 'SmartyStreets_Zipcode', EndpointUrl: 'https://us-zipcode.api.smartystreets.com', IsActive: true },
  { Id: '0rpHs000000GxU2IAK', SiteName: 'Google_Geocoding', EndpointUrl: 'https://maps.googleapis.com', IsActive: true },
  { Id: '0rpHs000000GxU3IAK', SiteName: 'Cicero', EndpointUrl: 'https://cicero.azavea.com', IsActive: false },
];

const SAML_CONFIGS: Row[] = [
  {
    Id: '0LEHs0000000AbcOAE',
    DeveloperName: 'Entra_ID',
    MasterLabel: 'Microsoft Entra ID',
    RequestSignatureMethod: 'RSA-SHA256',
    ValidationCert: RSA_2048_CERT,
  },
];

const PACKAGES: Array<[string, string, number, number]> = [
  ['Nonprofit Success Pack', 'npsp', 3, 231],
  ['Contacts & Organizations', 'npe01', 3, 22],
  ['Households', 'npo02', 3, 18],
  ['Recurring Donations', 'npe03', 3, 21],
  ['Relationships', 'npe4', 3, 15],
  ['Affiliations', 'npe5', 3, 12],
  ['Mailchimp for Salesforce', 'MC4SF', 2, 64],
];

const APEX_CLASSES: Row[] = [
  {
    Id: '01pHs00000Dk2aBIAR',
    Name: 'DonationWebhookController',
    ApiVersion: 58,
    NamespacePrefix: null,
    Body: `@RestResource(urlMapping='/donations/webhook')
global with sharing class DonationWebhookController {
    @HttpPost
    global static void receive() {
        RestRequest req = RestContext.request;
        String signature = req.headers.get('X-Signature');
        Blob secret = Blob.valueOf(Donation_Settings__mdt.getInstance('Default').Webhook_Secret__c);
        Blob expected = Crypto.generateMac('hmacSHA256', req.requestBody, secret);
        if (EncodingUtil.convertToHex(expected) != signature) {
            RestContext.response.statusCode = 401;
            return;
        }
        DonationImport.enqueue(req.requestBody.toString());
    }
}`,
  },
];

const STANDARD_OBJECTS = ['Account', 'Case', 'Contact', 'Individual', 'Lead', 'Opportunity'];
const CUSTOM_OBJECTS = [
  'npe03__Recurring_Donation__c',
  'npe4__Relationship__c',
  'npe5__Affiliation__c',
  'npsp__Address__c',
  'npsp__General_Accounting_Unit__c',
  'Volunteer_Shift__c',
];
const FIELDS: Array<{ object: string; field: string; classification: string | null; compliance: string | null }> = [
  { object: 'Contact', field: 'Birthdate', classification: 'Confidential', compliance: 'GDPR' },
  { object: 'Contact', field: 'Email', classification: 'Confidential', compliance: 'PII;GDPR' },
  { object: 'npsp__Address__c', field: 'npsp__MailingStreet__c', classification: 'Confidential', compliance: 'PII' },
];

function ok<T>(records: Row[]): QueryResult<T> {
  return { totalSize: records.length, done: true, records: records as T[] };
}

function invalidType(object: string): SalesforceApiError {
  const body = `[{"message":"sObject type '${object}' is not supported.","errorCode":"INVALID_TYPE"}]`;
  return new SalesforceApiError(`Salesforce API 400: ${body}`, 400, body, 'sample');
}

/** Object names listed in a query's `IN (...)` clause. */
function inList(soql: string): string[] {
  const m = /IN \(([^)]*)\)/.exec(soql);
  return m ? m[1].split(',').map((s) => s.trim().replace(/^'|'$/g, '')) : [];
}

function answer<T>(soql: string, api: 'query' | 'toolingQuery'): QueryResult<T> {
  const from = /\bFROM\s+(\w+)/.exec(soql)?.[1];
  switch (from) {
    case 'Certificate':
      return ok(CERTIFICATES);
    case 'ConnectedApplication':
    case 'ExternalClientApplication':
    case 'NamedCredential':
    case 'AuthProvider':
    case 'ApexTrigger':
      return ok([]);
    case 'ExternalCredential':
      if (api === 'query') throw invalidType('ExternalCredential');
      return ok([]);
    case 'RemoteSiteSetting':
      return ok(REMOTE_SITES);
    case 'SamlSsoConfig':
      return ok(SAML_CONFIGS);
    case 'TenantSecret':
      // No Shield Platform Encryption in this org, as in most nonprofit orgs.
      throw invalidType('TenantSecret');
    case 'ApexClass':
      return ok(APEX_CLASSES);
    case 'SessionSettings':
      return ok([{ Id: '000000000000000AAA', SessionTimeout: 'TwoHours' }]);
    case 'InstalledSubscriberPackage':
      return ok(
        PACKAGES.map(([name, ns, major, minor], i) => ({
          Id: `0A3Hs000000Pk${String(i).padStart(2, '0')}KAA`,
          SubscriberPackageId: `033Hs000000Sm${String(i).padStart(2, '0')}AAA`,
          SubscriberPackage: { Name: name, NamespacePrefix: ns },
          SubscriberPackageVersion: { MajorVersion: major, MinorVersion: minor, Name: `${major}.${minor}` },
        })),
      );
    case 'EntityDefinition': {
      if (soql.includes("LIKE '%__c'")) return ok(CUSTOM_OBJECTS.map((n) => ({ QualifiedApiName: n })));
      const wanted = new Set(inList(soql));
      return ok(STANDARD_OBJECTS.filter((n) => wanted.has(n)).map((n) => ({ QualifiedApiName: n })));
    }
    case 'FieldDefinition': {
      const wanted = new Set(inList(soql));
      const byClassification = soql.includes('SecurityClassification != null');
      return ok(
        FIELDS.filter((f) => wanted.has(f.object) && (byClassification ? f.classification : f.compliance)).map((f) => ({
          QualifiedApiName: f.field,
          EntityDefinition: { QualifiedApiName: f.object },
          SecurityClassification: f.classification,
          ComplianceGroup: f.compliance,
        })),
      );
    }
    case 'EntityParticle':
      return ok([]);
    default:
      throw new Error(`The sample org has no answer for: ${soql}`);
  }
}

export class SampleOrgClient implements ScanClient {
  async query<T>(soql: string): Promise<QueryResult<T>> {
    return answer<T>(soql, 'query');
  }

  async toolingQuery<T>(soql: string): Promise<QueryResult<T>> {
    return answer<T>(soql, 'toolingQuery');
  }

  async sobject<T>(_name: string, _id: string): Promise<T> {
    throw new Error('The sample org does not serve sobject() reads.');
  }
}
