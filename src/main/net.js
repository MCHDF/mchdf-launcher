import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, readFileSync } from 'node:fs';
import { mkdir, rename, rm, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

// 어느 서버에든 이 런처의 이름을 그대로 밝혀요.
export const AGENT = `MCHDF/mchdf-launcher/${JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version}`;
const STALL = 30_000;
let fetcher = (...a) => globalThis.fetch(...a);
export const useFetch = (f) => { fetcher = f; };

export class HttpError extends Error {
  constructor(status, url, body) { super(`HTTP ${status} ${new URL(url).host}`); this.status = status; this.body = body; }
}

const sleep = (ms, signal) => new Promise((ok, no) => {
  const t = setTimeout(ok, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true });
});
// 잠깐의 장애만 다시 시도해요. 404 같은 답은 몇 번을 물어도 같아요.
const temporary = (e) => !(e instanceof HttpError) || e.status === 429 || e.status >= 500;

export async function request(url, { timeout = 20_000, signal, headers, ...rest } = {}) {
  const limit = AbortSignal.timeout(timeout);
  const res = await fetcher(url, { ...rest, headers: { 'User-Agent': AGENT, ...headers }, signal: signal ? AbortSignal.any([signal, limit]) : limit });
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = text; }
  if (!res.ok) throw new HttpError(res.status, url, body);
  return body;
}

export async function getJson(url, options = {}) {
  for (let n = 0; ; n++) {
    try { return await request(url, options); }
    catch (e) { if (n >= 2 || options.signal?.aborted || !temporary(e)) throw e; await sleep(500 * 2 ** n, options.signal); }
  }
}
export const postJson = (url, data, options = {}) => request(url, { ...options, method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...options.headers } });

export async function hashFile(path, algorithm = 'sha1') {
  const h = createHash(algorithm);
  await pipeline(createReadStream(path), h);
  return h.digest('hex');
}

async function fetchTo(file, path, { signal, onBytes }) {
  const stall = new AbortController(), any = signal ? AbortSignal.any([signal, stall.signal]) : stall.signal;
  let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => stall.abort(new Error('download stalled')), STALL); };
  const part = path + '.part'; let got = 0;
  try {
    alive();
    const res = await fetcher(file.url, { headers: { 'User-Agent': AGENT }, signal: any });
    if (!res.ok) throw new HttpError(res.status, file.url);
    const h = createHash(file.sha256 ? 'sha256' : 'sha1'), want = file.sha256 ?? file.sha1;
    const count = new Transform({ transform(chunk, _, next) { alive(); h.update(chunk); got += chunk.length; onBytes?.(chunk.length); next(null, chunk); } });
    await pipeline(Readable.fromWeb(res.body), count, createWriteStream(part), { signal: any });
    if (want && h.digest('hex') !== want) throw new Error(`checksum mismatch: ${file.path ?? path}`);
    if (file.size != null && got !== file.size) throw new Error(`size mismatch: ${file.path ?? path}`);
    await rename(part, path);
  } catch (e) {
    onBytes?.(-got); await rm(part, { force: true }); throw e;
  } finally { clearTimeout(timer); }
}

export async function download(file, path, options = {}) {
  await mkdir(dirname(path), { recursive: true });
  for (let n = 0; ; n++) {
    try { return await fetchTo(file, path, options); }
    catch (e) { if (n >= 3 || options.signal?.aborted || !temporary(e)) throw e; await sleep(600 * 2 ** n, options.signal); }
  }
}

// 여러 개를 한꺼번에 처리하되, 하나라도 실패하면 나머지도 멈춰요.
export async function pool(items, size, work, signal) {
  const stop = new AbortController(), any = signal ? AbortSignal.any([signal, stop.signal]) : stop.signal;
  let next = 0;
  const run = async () => { while (next < items.length) { any.throwIfAborted(); await work(items[next++], any); } };
  const runs = Array.from({ length: Math.min(size, items.length) }, () => run().catch((e) => { stop.abort(e); throw e; }));
  const failed = (await Promise.allSettled(runs)).find((r) => r.status === 'rejected');
  if (failed) throw stop.signal.reason ?? failed.reason;
}

export const sizeOf = (path) => stat(path).then((s) => (s.isFile() ? s.size : -1), () => -1);
