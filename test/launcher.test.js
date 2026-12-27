import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import * as auth from '../src/main/auth.js';
import { set } from '../src/main/endpoints.js';
import { buildArgs, errorLog, writeOptions, writeServers } from '../src/main/game.js';
import { allowed, install, mavenPath, readPlan, repair, safe } from '../src/main/install.js';
import { loadPack, valid } from '../src/main/pack.js';
import { ping } from '../src/main/ping.js';
import { getShader, useShader } from '../src/main/shaders.js';
import { clean, memoryLimits } from '../src/main/store.js';
import { fake, fakeServer } from './fake.js';

let f, dir;
before(async () => { f = await fake(); set(f.endpoints); });
after(() => f.close());
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'mchdf-')); Object.assign(f.o, { revision: 1, iris: '1.0', xerr: 0, approved: true, owns: true, refreshOk: true, down: null }); });
const has = (p) => readFile(join(dir, p)).then(() => true, () => false);
const kind = (k) => (e) => e.kind === k;

test('서버에 물어보면 접속 인원을 알려 준다', async () => {
  const s = await fakeServer(7);
  assert.deepEqual(await ping({ host: '127.0.0.1', port: s.port }), { players: 7 });
  await s.close();
  await assert.rejects(ping({ host: '127.0.0.1', port: s.port }, 500));
});

test('게임, Java, Fabric, 모드를 한 번에 받고 다음에는 다시 받지 않는다', async () => {
  let last; const plan = await install(f.pack(), dir, { onProgress: (p) => { last = p; } });
  assert.equal(last.got, last.total);
  for (const p of ['versions/26.3/26.3.jar', 'assets/indexes/99.json', 'libraries/a/both/1/both-1.jar', 'libraries/org/ow2/asm/asm/9.9/asm-9.9.jar', 'mods/fabric-api-1.0.jar', 'mods/iris-1.0.jar', plan.java]) assert.ok(await has(p), p);
  assert.ok(!(await has('libraries/org/ow2/asm/asm/9.0/asm-9.0.jar')), 'Fabric과 겹치는 라이브러리는 하나만');
  assert.ok(await has('mods/sodium-0.8.jar') && !(await has('mods/sodium-0.9.jar')), 'Iris가 고른 Sodium 버전');
  const n = f.o.hits.length; await install(f.pack(), dir); assert.equal(f.o.hits.length, n, '이미 받았으면 인터넷을 쓰지 않는다');
});

test('업데이트하면 예전 모드만 지우고 직접 넣은 모드는 남긴다', async () => {
  await install(f.pack(), dir); await writeFile(join(dir, 'mods/mine.jar'), 'mine');
  Object.assign(f.o, { revision: 2, iris: '2.0' }); let started;
  await install(f.pack(), dir, { onStart: (v) => { started = v; } });
  assert.deepEqual((await readdir(join(dir, 'mods'))).sort(), ['fabric-api-1.0.jar', 'iris-2.0.jar', 'mine.jar', 'sodium-0.8.jar']); assert.ok(started.update);
});

test('받다가 끊기면 받은 파일은 남기고 이어서 받는다', async () => {
  f.o.down = (p) => p.includes('client.jar');
  await assert.rejects(install(f.pack(), dir)); assert.ok(!(await has('versions/26.3/26.3.jar')) && !(await has('versions/26.3/26.3.jar.part')));
  f.o.down = null; await install(f.pack(), dir); assert.ok(await has('versions/26.3/26.3.jar'));
});

test('파일 검사는 크기가 같아도 내용이 망가진 파일을 찾아 고친다', async () => {
  assert.equal(await repair(dir), null);
  await install(f.pack(), dir); assert.equal(await repair(dir), 0);
  await writeFile(join(dir, 'libraries/a/both/1/both-1.jar'), 'BOTH'); await rm(join(dir, 'mods/iris-1.0.jar'));
  assert.equal(await repair(dir), 2); assert.equal(await readFile(join(dir, 'libraries/a/both/1/both-1.jar'), 'utf8'), 'both');
});

test('받은 내용이 약속한 것과 다르면 쓰지 않는다', async () => {
  const good = f.blobs.get('/blob/client.jar'); f.blobs.set('/blob/client.jar', Buffer.from('x'.repeat(good.length)));
  await assert.rejects(install(f.pack(), dir), /checksum/); assert.ok(!(await has('versions/26.3/26.3.jar'))); f.blobs.set('/blob/client.jar', good);
});

test('실행 명령에 서버 주소와 로그인 정보가 들어간다', async () => {
  await install(f.pack(), dir); const plan = await readPlan(dir), session = { access: 'T', profile: { id: 'I', name: 'N' } };
  const a = buildArgs(plan, dir, { session, memory: 8, server: { host: 'play.example', port: 25565 } });
  assert.equal(a[0], '-Xmx8G'); assert.equal(a[a.indexOf('--quickPlayMultiplayer') + 1], 'play.example:25565'); assert.equal(a[a.indexOf('--accessToken') + 1], 'T');
  assert.ok(a.includes('net.fabricmc.loader.impl.launch.knot.KnotClient')); assert.ok(!a.includes('--demo') && !a.some((x) => x.includes('${')));
  assert.ok(!buildArgs(plan, dir, { session, memory: 8, server: null }).includes('--quickPlayMultiplayer'));
});

test('게임 설정은 필요한 줄만 바꾼다', async () => {
  await writeOptions(dir, { full: false }); assert.equal(await readFile(join(dir, 'options.txt'), 'utf8'), 'lang:ko_kr\nfullscreen:false\n');
  await writeFile(join(dir, 'options.txt'), 'fov:0.5\nfullscreen:false\nlang:en_us\n'); await writeOptions(dir, { full: true });
  assert.equal(await readFile(join(dir, 'options.txt'), 'utf8'), 'fov:0.5\nfullscreen:true\nlang:en_us\n');
  await writeServers(dir, { name: 'MCHDF', host: 'play.example', port: 25565 }); const nbt = await readFile(join(dir, 'servers.dat')); assert.ok(nbt.includes('play.example') && nbt[0] === 10 && nbt.at(-1) === 0);
  await writeFile(join(dir, 'servers.dat'), 'mine'); await writeServers(dir, { name: 'a', host: 'b', port: 1 }); assert.equal(await readFile(join(dir, 'servers.dat'), 'utf8'), 'mine');
});

test('셰이더를 받아서 Iris 설정에 적는다', async () => {
  const name = await getShader('sildurs', f.pack(), dir); assert.match(name, /Medium/);
  const n = f.o.hits.length; await getShader('sildurs', f.pack(), dir); assert.equal(f.o.hits.length, n);
  await useShader(dir, null); await writeFile(join(dir, 'config/iris.properties'), 'maxShadowRenderDistance=32\nshaderPack=old.zip\nenableShaders=false\n'); await useShader(dir, name);
  assert.equal(await readFile(join(dir, 'config/iris.properties'), 'utf8'), `maxShadowRenderDistance=32\nshaderPack=${name}\nenableShaders=true\n`);
  await assert.rejects(getShader('rethinking', f.pack(), dir));
});

test('로그인하고, 문제마다 알맞은 까닭을 알려 준다', async () => {
  const b = auth.begin('client'); assert.equal(auth.answer('https://login.example/?code=1', b.state), null); assert.equal(auth.answer(`http://localhost/?code=good&state=${b.state}`, b.state), 'good');
  assert.throws(() => auth.answer('http://localhost/?code=good&state=other', b.state), kind('loginFail')); assert.throws(() => auth.answer(`http://localhost/?error=access_denied&state=${b.state}`, b.state), kind('closed'));
  const s = await auth.finish('client', 'good', b.verifier); assert.deepEqual([s.profile.name, s.profile.slim, s.access], ['MCHDF', true, 'token-mc']);
  assert.equal(await auth.refresh('client', s), s); assert.equal((await auth.refresh('client', { ...s, until: 0 })).access, 'token-mc');
  for (const [change, want] of [[{ owns: false }, 'noGame'], [{ approved: false }, 'notReady'], [{ xerr: 2148916233 }, 'noGame'], [{ xerr: 2148916238 }, 'xbox']]) { Object.assign(f.o, { owns: true, approved: true, xerr: 0 }, change); await assert.rejects(auth.finish('client', 'good', b.verifier), kind(want)); }
  f.o.xerr = 0; f.o.refreshOk = false; await assert.rejects(auth.refresh('client', { ...s, until: 0 }), kind('expired'));
  f.o.down = () => true; await assert.rejects(auth.finish('client', 'good', b.verifier), kind('offline'));
});

test('오류 기록에서 로그인 토큰을 가린다', async () => {
  await install(f.pack(), dir); await writeFile(join(dir, 'launcher/game.log'), 'boom SECRET end'); assert.equal(await errorLog(dir, 0, ['SECRET', null]), 'boom (가림) end');
});

test('작은 규칙들', async () => {
  assert.equal(mavenPath('a.b:c:1:n'), 'a/b/c/1/c-1-n.jar'); for (const p of ['../x', 'a/../../x', '/x', 'C:\\x', '\\x']) assert.throws(() => safe(p));
  assert.ok(allowed([{ action: 'allow' }, { action: 'disallow', os: { name: 'osx' } }], { platform: 'win32' })); assert.ok(!allowed([{ action: 'allow', os: { arch: 'x86' } }], { platform: 'win32', arch: 'x64' }));
  assert.deepEqual(memoryLimits(16 * 2 ** 30), { max: 14, best: 8 }); assert.deepEqual(memoryLimits(8 * 2 ** 30), { max: 6, best: 4 }); assert.deepEqual(memoryLimits(4 * 2 ** 30), { max: 3, best: 3 });
  assert.deepEqual(clean({ memory: 99, shader: 'x', full: 'y' }, { max: 14, best: 8 }, 'D'), { memory: 14, full: false, join: true, hide: true, shader: 'off', dir: 'D' });
  assert.ok(valid(JSON.parse(await readFile(new URL('../pack.json', import.meta.url), 'utf8')))); assert.ok(!valid({ ...f.pack(), minecraft: '../x' }));
  f.o.revision = 100005; assert.equal((await loadPack(join(dir, 'pack.json'))).revision, 100005); f.o.down = () => true; assert.equal((await loadPack(join(dir, 'pack.json'))).revision, 100005, '인터넷이 끊기면 마지막으로 받은 것');
});
