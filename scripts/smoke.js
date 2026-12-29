// 실제 Mojang, Fabric, Modrinth에서 pack.json대로 파일을 받아, 모두 온전한지 확인해요.
// 게임은 마인크래프트를 가진 계정으로 로그인해야만 켤 수 있어서, 여기서는 켜지 않아요.
import { execFile } from 'node:child_process';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { broken, install } from '../src/main/install.js';
import { ping } from '../src/main/ping.js';
import { getShader } from '../src/main/shaders.js';
import { versionIn } from '../src/main/updates.js';

const pack = JSON.parse(await readFile(new URL('../pack.json', import.meta.url), 'utf8')), root = await mkdtemp(join(tmpdir(), 'mchdf-smoke-'));
const say = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
let bad = false;
await ping(pack.server).then((r) => say('서버', JSON.stringify(r.version), '→', versionIn(r.version)), (e) => say('서버가 답하지 않아요:', e.message));
try {
  let last = 0; const plan = await install(pack, root, { onProgress: ({ group, got, total }) => { if (Date.now() - last > 5000) { last = Date.now(); say(group, Math.floor(100 * got / total) + '%'); } } });
  say(plan.launch.version, `파일 ${plan.files.length}개, ${Math.round(plan.files.reduce((n, f) => n + (f.size ?? 0), 0) / 1e6)}MB`, plan.mods.join(', '));
  if (plan.missingMods.length) { bad = true; say('이 게임 버전용이 없는 모드:', plan.missingMods.join(', ')); }
  if ((await broken(root, plan, { deep: true })).length) throw new Error('받은 파일이 맞지 않아요');
  for (const p of plan.launch.classpath) await access(join(root, p));
  say('Java', (await promisify(execFile)(join(root, plan.java), ['-version'])).stderr.split('\n')[0]);
  for (const key of Object.keys(pack.shaders)) await getShader(key, pack, root).then((n) => say('셰이더', key, n), (e) => { bad = true; say('셰이더 실패', key, e.message); });
  if (!bad) say('모두 온전해요');
} catch (e) { bad = true; console.error(e); }
finally { await rm(root, { recursive: true, force: true, maxRetries: 5 }); }
process.exit(bad ? 1 : 0);
