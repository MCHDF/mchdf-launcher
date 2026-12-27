// 실제 Mojang, Fabric, Modrinth에서 pack.json대로 게임을 받아 켜 봐요. 로그인은 하지 않고, 첫 화면까지 뜨는지만 확인해요.
// 리눅스에서: xvfb-run -a npm run smoke
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { errorLog, start } from '../src/main/game.js';
import { broken, install } from '../src/main/install.js';
import { ping } from '../src/main/ping.js';
import { getShader, useShader } from '../src/main/shaders.js';
import { versionIn } from '../src/main/updates.js';

const pack = JSON.parse(await readFile(new URL('../pack.json', import.meta.url), 'utf8')), root = await mkdtemp(join(tmpdir(), 'mchdf-smoke-'));
const say = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
let bad = false, child;
await ping(pack.server).then((r) => say('서버', JSON.stringify(r.version), '→', versionIn(r.version)), (e) => say('서버가 답하지 않아요:', e.message));
try {
  let last = 0; const plan = await install(pack, root, { onProgress: ({ group, got, total }) => { if (Date.now() - last > 5000) { last = Date.now(); say(group, Math.floor(100 * got / total) + '%'); } } });
  say(plan.launch.version, `파일 ${plan.files.length}개, ${Math.round(plan.files.reduce((n, f) => n + (f.size ?? 0), 0) / 1e6)}MB`, plan.mods.join(', '));
  if (plan.missingMods.length) { bad = true; say('이 게임 버전용이 없는 모드:', plan.missingMods.join(', ')); }
  if ((await broken(root, plan, { deep: true })).length) throw new Error('받은 파일이 맞지 않아요');
  for (const key of Object.keys(pack.shaders)) await getShader(key, pack, root).then((n) => say('셰이더', key, n), (e) => { bad = true; say('셰이더 실패', key, e.message); });
  await useShader(root, null);

  const g = await start(plan, root, { session: { access: 'none', profile: { id: '0'.repeat(32), name: 'Smoke' } }, memory: 2, full: false, server: null, list: pack.server });
  child = g.child; child.ref(); const until = Date.now() + 180_000, read = () => readFile(g.log, 'utf8').catch(() => ''); let up = false;
  while (Date.now() < until && child.exitCode === null && !up) { await new Promise((r) => setTimeout(r, 1000)); up = /Created: .*textures\/atlas|Sound engine started/i.test(await read()); }
  if (up) { await new Promise((r) => setTimeout(r, 5000)); up = child.exitCode === null; }
  const log = await read(); say('\n' + log.split('\n').filter((l) => /Loading Minecraft|Render thread/i.test(l) && !/refmap/.test(l)).slice(0, 60).map((l) => l.slice(0, 220)).join('\n'));
  if (!up) { say((await errorLog(root, g.at)).slice(-8000)); throw new Error('게임이 첫 화면까지 뜨지 않았어요'); }
  say('게임이 첫 화면까지 떴어요');
} catch (e) { bad = true; console.error(e); }
finally { if (child?.exitCode === null) { child.kill('SIGKILL'); await new Promise((r) => child.once('exit', r)); } await rm(root, { recursive: true, force: true, maxRetries: 5 }); }
process.exit(bad ? 1 : 0);
