import { endpoints } from './endpoints.js';
import { HttpError, getJson } from './net.js';

// 서버가 알려 준 이름("Paper 26.3")에서 게임 버전을 읽어요. 버전이 여러 개 적혀 있거나 없으면 알 수 없는 것으로 봐요.
export function versionIn(name) {
  const ids = new Set(String(name ?? '').match(/(?<![\d.])\d+\.\d+(?:\.\d+)?(?![\d.]|-(?:rc|pre|snapshot))/gi));
  return ids.size === 1 ? [...ids][0] : null;
}
export const isRelease = async (version, signal) => (await getJson(endpoints.versions, { signal })).versions.some((v) => v.id === version && v.type === 'release');

export function newer(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

// GitHub Releases에 더 새 런처가 있으면 받을 파일을, 없으면 null을 돌려줘요.
export async function findLauncher(current, signal) {
  const r = await getJson(endpoints.release, { signal }).catch((e) => { if (e instanceof HttpError && e.status === 404) return null; throw e; });
  const version = /^v(\d+\.\d+\.\d+)$/.exec(r?.tag_name ?? '')?.[1];
  if (!version || !newer(version, current)) return null;
  const a = r.assets.find((x) => /^MCHDF-Launcher-Setup-[\d.]+\.exe$/.test(x.name)), sha256 = /^sha256:([0-9a-f]{64})$/.exec(a?.digest ?? '')?.[1];
  // 확인값이 없으면 받은 파일이 맞는지 알 수 없어서 쓰지 않아요.
  return sha256 ? { version, name: a.name, url: a.browser_download_url, size: a.size, sha256 } : null;
}
