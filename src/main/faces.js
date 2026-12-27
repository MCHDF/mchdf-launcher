import { endpoints } from './endpoints.js';
import { HttpError, request } from './net.js';
import { readJson, writeSafe } from './store.js';

export class BadSkin extends Error {}
const DAY = 86_400_000, REST = 600_000;

// 스킨 그림에서 얼굴 앞면 8×8칸을 잘라, 그 위에 모자를 겹쳐요. 한 칸은 4바이트고 마지막이 투명도예요.
export function cutFace(pixels, width, height) {
  if (width !== 64 || (height !== 64 && height !== 32) || pixels.length !== width * height * 4) throw new BadSkin(`skin size ${width}x${height}`);
  const at = (x, y) => (y * width + x) * 4, out = Buffer.alloc(8 * 8 * 4);
  // 예전 형식(64×32)은 모자 부분이 통째로 칠해져 있으면 게임에서도 모자로 보지 않아요.
  let hat = height === 64;
  for (let y = 0; y < 16 && !hat; y++) for (let x = 32; x < 64; x++) if (pixels[at(x, y) + 3] < 128) { hat = true; break; }
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const to = (y * 8 + x) * 4, over = hat && pixels[at(40 + x, 8 + y) + 3] >= 128;
    pixels.copy(out, to, at((over ? 40 : 8) + x, 8 + y), at((over ? 40 : 8) + x, 8 + y) + 3); out[to + 3] = 255;
  }
  return out;
}

function skinIn(value) {
  try { return String(JSON.parse(Buffer.from(value, 'base64').toString()).textures?.SKIN?.url ?? ''); } catch { throw new BadSkin('unreadable profile'); }
}

// 접속자의 얼굴. Mojang에 짧은 시간에 많이 묻지 않도록 받은 얼굴은 파일에 저장해서 하루 동안 다시 묻지 않고,
// 여러 명이어도 한 명씩 사이를 두고 물어봐요. 너무 많이 물었다고 하거나 연결이 안 되면 한동안 쉬어요.
export async function faces(file, { draw, gap = 500, now = Date.now }) {
  const saved = await readJson(file), book = new Map(Object.entries(saved ?? {}).filter(([, v]) => v?.at)), queue = new Set();
  let busy = false, until = 0;
  const fresh = (id) => Math.abs(now() - (book.get(id)?.at ?? -Infinity)) < DAY;
  // Mojang이 만든 고유 번호는 버전 4예요. 다른 번호는 물어봐도 스킨이 없어요.
  const real = (id) => /^[0-9a-f]{12}4[0-9a-f]{19}$/.test(id);

  async function ask(id) {
    const before = book.get(id), next = { at: now(), skin: before?.skin ?? '', face: before?.face ?? '' };
    try {
      const profile = await request(`${endpoints.sessions}/session/minecraft/profile/${id}`, { timeout: 10_000 });
      const value = profile?.properties?.find((p) => p.name === 'textures')?.value;
      const skin = value ? skinIn(value) : '';
      // 스킨이 그대로면 그림은 다시 받지 않아요.
      if (skin !== next.skin || (skin && !next.face)) { next.face = skin ? await draw(skin) : ''; next.skin = skin; }
    } catch (e) {
      // 없는 사람이거나 그림이 이상하면 하루 동안 다시 묻지 않고, 잠깐의 문제면 쉬었다가 다시 물어요.
      if (!(e instanceof BadSkin) && !(e instanceof HttpError && e.status < 500 && e.status !== 429)) throw e;
      console.error('face:', e.message);
    }
    book.set(id, next);
    for (const [key, v] of book) if (now() - v.at > 30 * DAY) book.delete(key);
    await writeSafe(file, JSON.stringify(Object.fromEntries(book))).catch((e) => console.error('faces:', e.message));
  }

  return {
    get: (id) => book.get(id)?.face ?? '',
    // 모르는 얼굴만 차례로 받아요. 한 명을 받을 때마다 onFace를 불러요.
    async load(ids, onFace) {
      for (const id of ids) if (real(id) && !fresh(id)) queue.add(id);
      if (busy) return;
      busy = true;
      try {
        while (queue.size && now() >= until) {
          // 다 물어본 다음에 줄에서 빼야, 묻는 동안 같은 사람이 다시 줄을 서지 않아요.
          const [id] = queue; await ask(id); queue.delete(id); onFace?.(id);
          if (queue.size) await new Promise((r) => setTimeout(r, gap));
        }
      } catch (e) { console.error('faces:', e.message); until = now() + REST; }
      finally { queue.clear(); busy = false; }
    },
  };
}
