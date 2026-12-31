import { readFile, writeFile } from 'node:fs/promises';
import { endpoints } from './endpoints.js';
import { request } from './net.js';

// 서버 주소, 게임 버전, 모드 목록. 저장소의 pack.json을 고치면 런처를 다시 설치하지 않아도 적용돼요.
const bundled = new URL('../../pack.json', import.meta.url);

export function valid(p) {
  const id = /^[\w.+-]+$/;
  return !!p && Number.isInteger(p.revision) && id.test(p.minecraft ?? '') && id.test(p.fabricLoader ?? '')
    && /^[\w.-]+$/.test(p.server?.host ?? '') && Number.isInteger(p.server?.port)
    && Array.isArray(p.mods) && p.mods.every((m) => id.test(m))
    && (p.contact === undefined || /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(p.contact))
    && typeof p.microsoftClientId === 'string' && typeof p.shaders === 'object' && p.shaders !== null;
}

export async function loadPack(cache) {
  const read = (f) => readFile(f, 'utf8').then(JSON.parse).catch(() => null);
  const own = await read(bundled);
  const online = await request(endpoints.pack, { timeout: 5000, cache: 'no-store' }).catch(() => null);
  if (valid(online)) await writeFile(cache, JSON.stringify(online)).catch(() => {});
  return [valid(online) ? online : await read(cache), own].filter(valid).sort((a, b) => b.revision - a.revision)[0];
}
