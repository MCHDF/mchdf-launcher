import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import * as auth from '../src/main/auth.js';
import { set } from '../src/main/endpoints.js';
import { BadSkin, cutFace, faces } from '../src/main/faces.js';
import { buildArgs, errorLog, writeOptions, writeServers } from '../src/main/game.js';
import { allowed, install, mavenPath, readPlan, repair, safe } from '../src/main/install.js';
import { loadPack, valid } from '../src/main/pack.js';
import { ping } from '../src/main/ping.js';
import { getShader, updateShaders, useShader } from '../src/main/shaders.js';
import { clean, memoryLimits } from '../src/main/store.js';
import { findLauncher, newer, versionIn } from '../src/main/updates.js';
import { crowd, fake, fakeServer } from './fake.js';

let f, dir;
before(async () => { f = await fake(); set(f.endpoints); });
after(() => f.close());
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'mchdf-')); Object.assign(f.o, { revision: 1, iris: '1.0', xerr: 0, approved: true, owns: true, named: false, bedrock: false, refreshOk: true, down: null, fabric264: true, bsl11: false, release: null, badRelease: false, busy: false, noProfile: null }); });
const has = (p) => readFile(join(dir, p)).then(() => true, () => false);
const kind = (k) => (e) => e.kind === k;

test('서버에 물어보면 접속 인원을 알려 준다', async () => {
  const s = await fakeServer(7);
  assert.deepEqual(await ping({ host: '127.0.0.1', port: s.port }), { players: 7, version: 'Paper 26.3', list: [] });
  await s.close();
  await assert.rejects(ping({ host: '127.0.0.1', port: s.port }, 500));
});

test('서버가 보내 준 접속자를 이름순으로 알려 주고, 숨긴 사람과 안내 문구는 뺀다', async () => {
  const s = await fakeServer(5, 0, 'Paper 26.3', [...crowd(3), { name: '.Bedrock', id: '00000000-0000-0000-0009-000000000001' }, null, { name: 'NoId' }]);
  const { players, list } = await ping({ host: '127.0.0.1', port: s.port }); await s.close();
  assert.equal(players, 5); assert.deepEqual(list.map((p) => p.name), ['.Bedrock', 'Player_01', 'Player_02', 'Player_03']);
  assert.equal(list[1].id, '00000001000040008000000000000000');
});

test('스킨에서 얼굴을 자르고 모자를 겹친다', () => {
  const skin = (h) => Buffer.alloc(64 * h * 4), paint = (b, x, y, c) => b.set(c, (y * 64 + x) * 4);
  const s = skin(64); for (let y = 8; y < 16; y++) for (let x = 8; x < 16; x++) paint(s, x, y, [x, y, 1, 255]);
  paint(s, 42, 11, [9, 9, 9, 255]);
  const face = cutFace(s, 64, 64), at = (x, y) => [...face.subarray((y * 8 + x) * 4, (y * 8 + x) * 4 + 4)];
  assert.equal(face.length, 256); assert.deepEqual(at(0, 0), [8, 8, 1, 255]); assert.deepEqual(at(7, 7), [15, 15, 1, 255]); assert.deepEqual(at(2, 3), [9, 9, 9, 255]);
  // 예전 형식에서 모자 부분이 통째로 칠해져 있으면 얼굴만 써요.
  const old = skin(32).fill(255); for (let y = 8; y < 16; y++) for (let x = 8; x < 16; x++) paint(old, x, y, [1, 2, 3, 255]);
  assert.deepEqual([...cutFace(old, 64, 32).subarray(0, 4)], [1, 2, 3, 255]);
  assert.throws(() => cutFace(Buffer.alloc(16), 2, 2), BadSkin);
});

test('얼굴은 한 명씩 사이를 두고 묻고, 저장해 두고 하루 동안 다시 묻지 않는다', async () => {
  const ids = [1, 2, 3].map((n) => `0000000${n}000040008000000000000000`), file = join(dir, 'faces.json'), asked = () => f.o.hits.filter((p) => p.startsWith('/sessions/')).length;
  let time = 1e12, drawn = 0; const make = () => faces(file, { gap: 60, now: () => time, draw: async () => `face${++drawn}` });
  f.o.hits.length = 0; f.o.noProfile = [ids[2]]; let book = await make(); const t = Date.now(), shown = [];
  await Promise.all([book.load([...ids, '00000000000000000009000000000001'], (id) => shown.push(id)), book.load(ids)]);
  assert.ok(Date.now() - t >= 110); assert.deepEqual(shown, ids); assert.equal(asked(), 3); assert.deepEqual(ids.map(book.get), ['face1', 'face2', '']);
  // 런처를 다시 켜도 저장한 얼굴을 써요. 없는 사람도 다시 묻지 않아요.
  book = await make(); await book.load(ids); assert.equal(asked(), 3); assert.equal(book.get(ids[0]), 'face1');
  // 하루가 지나면 다시 묻되, 스킨이 그대로면 그림은 다시 받지 않아요.
  time += 25 * 3_600_000; await book.load(ids); assert.equal(asked(), 6); assert.equal(drawn, 2);
});

test('Mojang이 너무 많이 물었다고 하면 멈추고 10분 쉰다', async () => {
  const ids = [1, 2, 3].map((n) => `0000000${n}000040008000000000000000`), asked = () => f.o.hits.filter((p) => p.startsWith('/sessions/')).length;
  let time = 1e12; const book = await faces(join(dir, 'faces.json'), { gap: 1, now: () => time, draw: async () => 'face' });
  f.o.hits.length = 0; f.o.busy = true; await book.load(ids); assert.equal(asked(), 1); f.o.busy = false;
  time += 300_000; await book.load(ids); assert.equal(asked(), 1); assert.equal(book.get(ids[0]), '');
  time += 301_000; await book.load(ids); assert.equal(asked(), 4); assert.equal(book.get(ids[0]), 'face');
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

test('게임 버전이 바뀌면 그 버전용으로 다시 받고, 없는 모드는 빼고, 예전 파일은 지운다', async () => {
  await install(f.pack(), dir); const plan = await install({ ...f.pack(), minecraft: '26.4' }, dir);
  // Iris 26.4용은 나왔지만 필요한 다른 모드가 없어서 뺀다
  assert.deepEqual((await readdir(join(dir, 'mods'))).sort(), ['fabric-api-2.0.jar', 'sodium-1.0.jar']); assert.deepEqual(plan.missingMods, ['iris']);
  assert.ok(await has('versions/26.4/26.4.jar') && !(await has('versions/26.3/26.3.jar')));
  f.o.fabric264 = false; await rm(join(dir, 'launcher/plan.json')); await assert.rejects(install({ ...f.pack(), minecraft: '26.4' }, dir), kind('notYet'));
});

test('켤 때 확인하면 새 모드를 받고, 확인하지 못하면 쓰던 것을 그대로 쓴다', async () => {
  await install(f.pack(), dir); f.o.iris = '2.0'; let started = false;
  await install(f.pack(), dir); assert.ok(await has('mods/iris-1.0.jar'), '확인하지 않으면 그대로');
  for (const down of ['/modrinth/', 'iris-2.0']) { f.o.down = (p) => p.includes(down); await install(f.pack(), dir, { check: true }); assert.deepEqual((await readdir(join(dir, 'mods'))).sort(), ['fabric-api-1.0.jar', 'iris-1.0.jar', 'sodium-0.8.jar'], down); }
  f.o.down = null; await install(f.pack(), dir, { check: true, onStart: (v) => { started = v.update; } }); assert.ok(started && await has('mods/iris-2.0.jar') && !(await has('mods/iris-1.0.jar')));
  started = false; await install(f.pack(), dir, { check: true, onStart: () => { started = true; } }); assert.ok(!started, '새 것이 없으면 조용히');
});

test('셰이더 새 버전을 받으면 고친 설정을 옮긴다', async () => {
  await getShader('bsl', f.pack(), dir); await writeFile(join(dir, 'shaderpacks/BSL-10.zip.txt'), 'SHADOW=1'); assert.deepEqual(await updateShaders(f.pack(), dir), []);
  f.o.bsl11 = true; assert.deepEqual(await updateShaders(f.pack(), dir), [], '26.3용은 그대로'); assert.deepEqual(await updateShaders({ ...f.pack(), minecraft: '26.4' }, dir), ['bsl']);
  assert.deepEqual((await readdir(join(dir, 'shaderpacks'))).sort(), ['BSL-11.zip', 'BSL-11.zip.txt']); assert.equal(await getShader('bsl', f.pack(), dir), 'BSL-11.zip');
});

test('서버 버전과 새 런처를 알아본다', async () => {
  for (const [name, want] of [['Paper 26.3', '26.3'], ['26.4.1', '26.4.1'], ['Paper 1.21.11', '1.21.11'], ['Velocity 1.8.x-26.3', '26.3'], ['ViaVersion 1.21-26.3', null], ['26.4-rc-1', null], ['점검 중', null], [undefined, null]]) assert.equal(versionIn(name), want, name);
  assert.ok(newer('1.10.0', '1.9.9') && !newer('1.0.0', '1.0.0') && !newer('1.0.0', '1.0.1'));
  assert.equal(await findLauncher('1.0.0'), null); f.o.release = '1.0.0'; assert.equal(await findLauncher('1.0.0'), null); f.o.release = '1.1.0'; assert.equal((await findLauncher('1.0.0')).version, '1.1.0');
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
  const b = { ...auth.begin('client', 'http://localhost:1'), code: 'good' }; assert.equal(auth.answer('/other?code=1', b.state), null); assert.equal(auth.answer('/?code=good&state=other', b.state), null); assert.equal(auth.answer(`/?code=good&state=${b.state}`, b.state), 'good');
  assert.throws(() => auth.answer(`/?state=${b.state}`, b.state), kind('loginFail')); assert.throws(() => auth.answer(`/?error=access_denied&state=${b.state}`, b.state), kind('closed'));
  const s = await auth.finish('client', b); assert.deepEqual([s.profile.name, s.profile.slim, s.access], ['MCHDF', true, 'token-mc']);
  assert.equal(await auth.refresh('client', s), s); assert.equal((await auth.refresh('client', { ...s, until: 0 })).access, 'token-mc');
  for (const [change, want] of [[{ owns: false }, 'noGame'], [{ owns: false, named: true }, 'noGame'], [{ owns: false, named: true, bedrock: true }, 'noGame'], [{ approved: false }, 'notReady'], [{ xerr: 2148916233 }, 'noGame'], [{ xerr: 2148916238 }, 'xbox']]) { Object.assign(f.o, { owns: true, named: false, bedrock: false, approved: true, xerr: 0 }, change); await assert.rejects(auth.finish('client', b), kind(want)); }
  // 소유를 확인하지 않은 로그인은 남아 있어도 다시 확인해요.
  Object.assign(f.o, { xerr: 0, owns: false }); await assert.rejects(auth.refresh('client', { ...s, owned: undefined }), kind('noGame')); f.o.owns = true;
  f.o.refreshOk = false; await assert.rejects(auth.refresh('client', { ...s, until: 0 }), kind('expired'));
  f.o.down = () => true; await assert.rejects(auth.finish('client', b), kind('offline'));
});

test('브라우저에서 돌아온 코드를 받고, 그만두거나 오래 걸리면 끝낸다', async () => {
  const visit = (q) => async (url) => { const u = new URL(url).searchParams; setTimeout(() => fetch(`${u.get('redirect_uri')}/?${q(u.get('state'))}`).catch(() => {})); };
  const a = await auth.askBrowser('client', { open: visit((s) => `code=good&state=${s}`) }); assert.equal(a.code, 'good'); assert.match(a.redirect, /^http:\/\/localhost:\d+$/);
  await assert.rejects(auth.askBrowser('client', { open: visit((s) => `error=access_denied&state=${s}`) }), kind('closed'));
  await assert.rejects(auth.askBrowser('client', { open: visit(() => 'code=good&state=other'), limit: 200 }), kind('closed'));
  const stop = new AbortController(); await assert.rejects(auth.askBrowser('client', { signal: stop.signal, open: async () => stop.abort(new Error('stopped')) }), /stopped/);
});

test('진짜 주소와 가짜 로그인 주소를 섞을 수 없고, 런처의 이름을 밝힌다', async () => {
  assert.throws(() => set({ msAuth: f.endpoints.msAuth })); assert.throws(() => set({ ...f.endpoints, versions: 'https://piston-meta.mojang.com/x' }));
  await install(f.pack(), dir); assert.ok([...f.o.agents].some((x) => /^MCHDF\/mchdf-launcher\/\d/.test(x))); assert.ok(![...f.o.agents].some((x) => /^minecraft-launcher/.test(x)));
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
