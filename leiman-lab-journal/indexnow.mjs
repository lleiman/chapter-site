export const indexNowKey = '0b901f16fd025cf4ba075735e65dddcc';
export const indexNowKeyPath = `/${indexNowKey}.txt`;

export async function submitIndexNow(origin, previous, current, request = fetch) {
  const paths = new Set([...Object.keys(previous), ...Object.keys(current)]);
  const urlList = [...paths].filter(path => previous[path] !== current[path]).map(path => new URL(path, origin).href);
  if (!urlList.length) return { count: 0 };

  const response = await request('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(origin).hostname, key: indexNowKey, keyLocation: origin + indexNowKeyPath, urlList }),
    signal: AbortSignal.timeout(15_000),
    redirect: 'error',
  });
  if (response.status !== 200 && response.status !== 202) throw new Error(`IndexNow HTTP ${response.status}`);
  return { count: urlList.length, status: response.status };
}
