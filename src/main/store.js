import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { totalmem } from 'node:os';
import { dirname } from 'node:path';

export async function writeSafe(file, data) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file + '.part', data); await rename(file + '.part', file);
}

// 이 컴퓨터에 달린 메모리에 맞춰 고를 수 있는 최대값과 추천값을 정해요. 윈도우가 쓸 만큼은 남겨 둬요.
export function memoryLimits(bytes = totalmem()) {
  const gb = Math.round(bytes / 2 ** 30), max = Math.min(16, Math.max(3, gb - 2));
  return { max, best: gb >= 15 ? 8 : gb >= 11 ? 6 : Math.min(4, max) };
}

const SHADERS = ['off', 'sildurs', 'bsl', 'complementary', 'rethinking'];
export function clean(s, limits, defaultDir) {
  const yes = (v, d) => (typeof v === 'boolean' ? v : d);
  return {
    memory: Number.isInteger(s?.memory) ? Math.min(limits.max, Math.max(2, s.memory)) : limits.best,
    full: yes(s?.full, false), join: yes(s?.join, true), hide: yes(s?.hide, true),
    shader: SHADERS.includes(s?.shader) ? s.shader : 'off',
    dir: typeof s?.dir === 'string' && s.dir ? s.dir : defaultDir,
  };
}
export const readJson = (file) => readFile(file, 'utf8').then(JSON.parse).catch(() => null);

// 로그인 정보는 윈도우 계정으로 암호화해서 저장해요. 암호화할 수 없으면 저장하지 않고, 다음에 다시 로그인해요.
export const accounts = (file, crypt) => ({
  load: async () => {
    try { return JSON.parse((await crypt.decryptStringAsync(await readFile(file))).result); } catch { return null; }
  },
  save: async (session) => {
    try { if (await crypt.isAsyncEncryptionAvailable()) await writeSafe(file, await crypt.encryptStringAsync(JSON.stringify(session))); }
    catch (e) { console.error('account:', e.message); }
  },
  clear: () => rm(file, { force: true }),
});
