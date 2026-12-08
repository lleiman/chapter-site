import { sign } from 'node:crypto';

const tokenUrl = 'https://oauth2.googleapis.com/token';
const readOnlyScope = 'https://www.googleapis.com/auth/webmasters.readonly';
const property = 'https://leimanlab.com/';
const dayMs = 86_400_000;
const googleDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' });

export class SearchConsoleError extends Error {
  constructor(status, code, upstreamStatus) {
    super(code);
    this.status = status;
    this.code = code;
    this.upstreamStatus = upstreamStatus;
  }
}

const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const analyticsUrl = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`;

export function createSearchConsole(credentialsJson, { request = fetch, now = Date.now } = {}) {
  let token;
  let renewal;

  async function google(url, options, operation) {
    try {
      const response = await request(url, { ...options, signal: AbortSignal.timeout(10_000), redirect: 'error' });
      if (!response.ok) throw new SearchConsoleError(502, operation, response.status);
      return await response.json();
    } catch (error) {
      if (error instanceof SearchConsoleError) throw error;
      throw new SearchConsoleError(502, operation);
    }
  }

  async function renewToken() {
    let assertion;
    try {
      const credentials = JSON.parse(credentialsJson);
      if (credentials.type !== 'service_account' || !credentials.client_email || !credentials.private_key) throw new Error();
      const iat = Math.floor(now() / 1000);
      const claim = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
        iss: credentials.client_email, scope: readOnlyScope, aud: tokenUrl, iat, exp: iat + 3600,
      })}`;
      assertion = `${claim}.${sign('RSA-SHA256', Buffer.from(claim), credentials.private_key).toString('base64url')}`;
    } catch {
      throw new SearchConsoleError(503, 'credentials_invalid');
    }
    const result = await google(tokenUrl, {
      method: 'POST',
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    }, 'token_exchange_failed');
    if (!result.access_token || !Number.isFinite(result.expires_in) || result.expires_in <= 0) {
      throw new SearchConsoleError(502, 'token_exchange_failed');
    }
    token = { value: result.access_token, expiresAt: now() + result.expires_in * 1000 };
    return token.value;
  }

  async function call(url, payload, operation) {
    if (!credentialsJson) throw new SearchConsoleError(503, 'not_configured');
    if (!token || token.expiresAt - now() < 60_000) {
      renewal ??= renewToken().finally(() => { renewal = undefined; });
      await renewal;
    }
    return google(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token.value}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }, operation);
  }

  return {
    async intelligence() {
      const end = now() - 3 * dayMs;
      const window = (offset) => ({ startDate: googleDate.format(end - (27 + offset) * dayMs), endDate: googleDate.format(end - offset * dayMs) });
      const current = window(0), previous = window(28), limit = 5000;
      const getRows = async (dates, dimensions) => {
        const result = await call(analyticsUrl, { ...dates, dimensions, type:'web', dataState:'final', rowLimit:limit }, 'intelligence_failed');
        return { rows:result.rows ?? [], limitReached:(result.rows ?? []).length >= limit };
      };
      const [pages, oldPages, queries, pairs] = await Promise.all([
        getRows(current,['page']),getRows(previous,['page']),getRows(current,['query']),getRows(current,['page','query'])
      ]);
      return {current,previous,limit,pages,oldPages,queries,pairs,collectedAt:new Date(now()).toISOString()};
    },
    async international() {
      const end=now()-3*dayMs;
      const window={startDate:googleDate.format(end-29*dayMs),endDate:googleDate.format(end)};
      const limit=25000;
      const rows=async dimensions=>{
        const result=await call(analyticsUrl,{...window,dimensions,type:'web',dataState:'final',rowLimit:limit},'international_failed');
        return {rows:result.rows??[],limitReached:(result.rows??[]).length>=limit};
      };
      // Do not mix page/country and property-level country/query totals.
      const [dailyPageCountry,countryQuery]=await Promise.allSettled([rows(['date','page','country']),rows(['country','query'])]);
      if(dailyPageCountry.status!=='fulfilled')throw dailyPageCountry.reason;
      return {window,collectedAt:new Date(now()).toISOString(),limit,dailyPageCountry:dailyPageCountry.value,countryQuery:countryQuery.status==='fulfilled'?countryQuery.value:null};
    },
    async performance() {
      const end = now() - 3 * dayMs;
      const startDate = googleDate.format(end - 27 * dayMs);
      const endDate = googleDate.format(end);
      const result = await call(analyticsUrl, {
        startDate, endDate, dimensions: ['page'], type: 'web', dataState: 'final', rowLimit: 25000,
      }, 'performance_failed');
      return { startDate, endDate, rows: result.rows ?? [] };
    },
    async dailyTotals(days) {
      const end = now() - 3 * dayMs;
      const startDate = googleDate.format(end - (days - 1) * dayMs);
      const endDate = googleDate.format(end);
      const result = await call(analyticsUrl, {
        startDate, endDate, dimensions: ['date'], type: 'web', dataState: 'final', aggregationType: 'byProperty', rowLimit: days,
      }, 'daily_totals_failed');
      return {coverage:{startDate,endDate},rows:(result.rows ?? []).map(({ keys, clicks, impressions, ctr, position }) => ({ date: keys[0], clicks, impressions, ctr, position }))};
    },
    async inspect(value, language) {
      let url;
      try { url = new URL(value); } catch { throw new SearchConsoleError(400, 'invalid_url'); }
      if (url.origin !== new URL(property).origin || url.username || url.password || url.hash) {
        throw new SearchConsoleError(400, 'invalid_url');
      }
      const result = await call('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
        inspectionUrl: url.href, siteUrl: property, languageCode: language === 'ru' ? 'ru-RU' : 'en-US',
      }, 'inspection_failed');
      return { url: url.href, status: result.inspectionResult?.indexStatusResult ?? null };
    },
  };
}
