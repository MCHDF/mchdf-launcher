// pack.json의 모드, 셰이더와 Fabric이 지금 게임 버전용으로 올라와 있고 파일이 온전한지 확인해요.
// 게임 파일은 게임을 가진 계정으로 로그인해야만 받아요. 그래서 여기서는 Mojang의 공개된 버전 목록만 읽고, 게임은 받지 않아요.
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { broken, makePlan } from '../src/main/install.js';
import { download, pool } from '../src/main/net.js';
import { ping } from '../src/main/ping.js';
import { getShader } from '../src/main/shaders.js';
import { versionIn } from '../src/main/updates.js';

const pack = JSON.parse(await readFile(new URL('../pack.json', import.meta.url), 'utf8')), root = await mkdtemp(join(tmpdir(), 'mchdf-mods-'));
const say = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const mojangs = ({ url }) => /(^|\.)(mojang\.com|minecraft\.net)$/.test(new URL(url).hostname);
let bad = false;
await ping(pack.server).then((r) => say('서버', JSON.stringify(r.version), '→', versionIn(r.version)), (e) => say('서버가 답하지 않아요:', e.message));
try {
  const plan = await makePlan(pack, root), files = plan.files.filter((f) => !mojangs(f));
  if (plan.missingMods.length) { bad = true; say('이 게임 버전용이 없는 모드:', plan.missingMods.join(', ')); }
  await pool(files, 8, (f, signal) => download(f, join(root, f.path), { signal }));
  if ((await broken(root, { files }, { deep: true })).length) throw new Error('받은 파일이 맞지 않아요');
  say(plan.launch.version, `모드 ${plan.mods.length}개, Fabric 파일 ${files.length - plan.mods.length}개, ${Math.round(files.reduce((n, f) => n + (f.size ?? 0), 0) / 1e6)}MB. 게임 파일 ${plan.files.length - files.length}개는 받지 않았어요`);
  for (const key of Object.keys(pack.shaders)) await getShader(key, pack, root).then((n) => say('셰이더', key, n), (e) => { bad = true; say('셰이더 실패', key, e.message); });
  if (!bad) say('모두 온전해요');
} catch (e) { bad = true; console.error(e); }
finally { await rm(root, { recursive: true, force: true, maxRetries: 5 }); }
process.exit(bad ? 1 : 0);
