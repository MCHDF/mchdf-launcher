// 실제 앱 창을 띄워 로그인부터 게임이 꺼질 때까지 확인해요. 리눅스에서 xvfb-run node test/app.e2e.js [화면을 저장할 폴더]
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crowd, fake, fakeServer } from './fake.js';

const require = createRequire(import.meta.url), { _electron } = require('playwright');
const shots = process.argv[2]; if (shots) await mkdir(shots, { recursive: true });
const root = await mkdtemp(join(tmpdir(), 'mchdf-e2e-')), dir = join(root, '.mchdf'), userData = join(root, 'mchdf-launcher');
// 런처는 revision이 큰 쪽을 쓰므로, 가짜 설정은 저장소의 pack.json보다 항상 크게 둬요.
let server = await fakeServer(15, 0, 'Paper 26.3', crowd(12)); const port = server.port, f = await fake({ port, clientId: '', revision: 100001 });
const env = { ...process.env, FAKE_GAME_SECONDS: '2', FAKE_LAUNCHER: JSON.stringify({ endpoints: f.endpoints, appData: root }) };
let app, page, logs = [];
const open = async () => {
  app = await _electron.launch({ executablePath: require('electron'), args: ['-r', join(import.meta.dirname, 'hooks.cjs'), '.', '--no-sandbox', '--password-store=basic', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], env });
  app.process().stderr.on('data', (d) => logs.push(String(d))); page = await app.firstWindow(); page.setDefaultTimeout(10_000);
  page.on('pageerror', (e) => { throw e; }); page.on('console', (m) => { if (m.type() === 'error') logs.push('page: ' + m.text()); });
  await page.waitForSelector('html:not([hidden])', { state: 'attached' });
};
const shot = async (n) => { if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: join(shots, n + '.png') }); } };
const see = (text) => page.getByText(text, { exact: false }).filter({ visible: true }).first().waitFor();
const press = (name) => page.getByRole('button', { name, exact: true }).filter({ visible: true }).first().click();
const title = (text) => page.locator('.pop[data-on=true] h2', { hasText: text }).waitFor();
const closed = () => page.locator('.pop[data-on=false]').waitFor({ state: 'attached' });
// 런처가 연 주소를 사람 대신 열어요. deny를 켜면 Microsoft 화면에서 거절한 것처럼 돌아와요.
const opened = () => app.evaluate(() => globalThis.opened);
const useBrowser = async ({ deny } = {}) => {
  const asked = new URL((await opened()).at(-1)), back = asked.searchParams.get('redirect_uri'), state = asked.searchParams.get('state'); assert.match(back, /^http:\/\/localhost:\d+$/); assert.equal(asked.origin, f.base);
  assert.equal((await fetch(`${back}/?code=good&state=other`)).status, 404, '우리가 시작하지 않은 로그인은 받지 않는다');
  const link = deny ? `${back}/?error=access_denied&state=${state}` : /href="([^"]+)"/.exec(await (await fetch(asked)).text())[1], res = await fetch(link); assert.equal(res.status, 200); return res.text();
};
const step = async (name, run) => { const t = Date.now(); await run(); console.log(`ok  ${name} (${Date.now() - t}ms)`); };

try {
  await open();
  await step('서버 상태와 첫 화면', async () => { await see('15명 접속 중'); await page.locator('.model[data-ready=true] canvas.guest').waitFor(); await shot('1-home'); });
  await step('접속자 목록을 펼치고 접는다', async () => {
    const button = page.locator('.net button').first(), open = (on) => page.locator(`.who[data-open=${on}]`).waitFor({ state: 'attached' }); await button.click(); await open(true); await see('Player_01'); await see('외 3명이 더 있어요'); assert.equal(await page.locator('.who li').count(), 12);
    // 얼굴은 한 명씩 받아서 차례로 바뀌어요.
    await page.locator('.who li:last-child img[src^="data:image/png"]').waitFor(); assert.equal(f.o.hits.filter((p) => p.startsWith('/sessions/')).length, 12); assert.equal(await page.locator('.who li img').evaluateAll((all) => all.every((i) => i.naturalWidth === 8)), true); await shot('1-players');
    await page.keyboard.press('Escape'); await open(false); await button.click(); await open(true); await page.mouse.click(300, 600); await open(false);
  });
  await step('새로고침하면 인원과 목록이 바뀌고, 처음 보는 사람만 물어본다', async () => {
    await server.close(); server = await fakeServer(13, port, 'Paper 26.3', crowd(13)); await page.locator('.net button').first().click(); await press('접속 인원 새로고침'); await page.locator('.turn[aria-disabled=true]').waitFor();
    await see('13명 접속 중'); await page.locator('.who li:last-child', { hasText: 'Player_13' }).locator('img[src^="data:image/png"]').waitFor(); assert.equal(f.o.hits.filter((p) => p.startsWith('/sessions/')).length, 13);
    await page.locator('.turn[aria-disabled=false]').waitFor(); await shot('1-refreshed'); await page.keyboard.press('Escape');
  });
  await step('앱 등록 전에는 로그인할 수 없다고 알린다', async () => { await press('로그인'); await title('아직 로그인할 수 없어요'); await shot('2-not-ready'); await press('확인'); await closed(); });
  await app.close(); f.o.clientId = 'client'; f.o.revision++; await open();
  await step('로그인은 브라우저에서 하고, 취소할 수 있다', async () => {
    await press('로그인'); await title('브라우저에서 로그인해 주세요'); assert.equal(app.windows().length, 1); await see('공식 제품이 아니에요'); await shot('2-browser');
    await press('브라우저 다시 열기'); for (let n = 0; n < 50 && (await opened()).length < 2; n++) await page.waitForTimeout(50); const [a, b] = await opened(); assert.equal(a, b);
    await press('취소'); await closed(); await page.getByRole('button', { name: '로그인', exact: true }).waitFor(); await assert.rejects(fetch(new URL(a).searchParams.get('redirect_uri')));
  });
  await step('Microsoft 화면에서 거절하면 팝업', async () => { await press('로그인'); await title('브라우저에서 로그인해 주세요'); assert.match(await useBrowser({ deny: true }), /마치지 못했어요/); await title('로그인을 마치지 못했어요'); });
  await step('게임이 없는 계정으로는 로그인할 수 없다', async () => { f.o.owns = false; f.o.named = true; await press('다시 로그인'); await title('브라우저에서 로그인해 주세요'); await useBrowser(); await title('마인크래프트가 없는 계정이에요'); assert.equal(await readFile(join(userData, 'account.bin')).then(() => 1, () => 0), 0); f.o.owns = true; });
  await step('다시 로그인', async () => { await press('다른 계정으로 로그인'); await title('브라우저에서 로그인해 주세요'); assert.match(await useBrowser(), /마쳤어요/); await closed(); await page.getByRole('button', { name: 'MCHDF', exact: true }).waitFor(); await page.locator('canvas.model[data-ready=true]').waitFor(); assert.equal(await page.locator('canvas.guest').count(), 0); await shot('3-signed-in'); });
  await step('설치하고 게임 실행, 서버로 바로 접속', async () => {
    f.o.slow = 1500; f.o.slowName = 'client.jar'; await press('게임 시작'); await see('설치 중'); await see('받는 중'); await shot('4-installing'); await see('게임 실행 중'); f.o.slow = 0;
    const args = await readFile(join(dir, 'launched.txt'), 'utf8'); assert.match(args, new RegExp(`--quickPlayMultiplayer 127.0.0.1:${port}`)); assert.match(args, /--accessToken token-mc/);
    await see('게임 시작'); assert.match(await readFile(join(dir, 'config/iris.properties'), 'utf8'), /enableShaders=false/);
  });
  await step('게임이 갑자기 꺼지면 오류 기록 복사', async () => {
    await writeFile(join(dir, 'crash-now'), ''); await press('게임 시작'); await title('게임이 갑자기 꺼졌어요'); await shot('5-crash'); await press('오류 기록 복사'); await see('복사했어요');
    const text = await app.evaluate(({ clipboard }) => clipboard.readText()); assert.ok(text.includes('boom') && !text.includes('token-mc')); await rm(join(dir, 'crash-now')); await press('닫기'); await closed();
  });
  await step('셰이더 받기와 실패', async () => {
    await press('셰이더'); await page.waitForTimeout(500); f.o.slow = 1800; f.o.slowName = 'BSL'; await page.locator('.pick', { hasText: 'BSL' }).click(); await title('셰이더를 받고 있어요'); await shot('6-shader-loading'); await page.locator('.pick[aria-pressed=true]', { hasText: 'BSL' }).waitFor(); await closed(); f.o.slow = 0; await shot('7-shader');
    await page.locator('.pick', { hasText: 'Rethinking' }).click(); await title('셰이더를 받지 못했어요'); await press('닫기'); await closed(); await page.locator('.pick[aria-pressed=true]', { hasText: 'BSL' }).waitFor(); await press('셰이더 닫기');
  });
  await step('설정과 파일 검사', async () => {
    await press('설정'); await page.waitForTimeout(500); await writeFile(join(dir, 'versions/26.3/26.3.jar'), 'broken'); await press('검사하기'); await see('망가진 파일 1개를 다시 받았어요');
    await page.getByRole('group', { name: '게임 화면' }).getByRole('button', { name: '전체 화면' }).click(); await see('비공식 런처예요'); await shot('8-settings'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  });
  await step('서버가 닫히면 팝업, 게임만 켜기', async () => {
    await server.close(); await press('게임 시작'); await title('서버가 닫혀 있어요'); await see('서버 닫힘'); await shot('9-server-closed'); await press('다시 확인'); await see('확인하는 중'); await see('다시 확인');
    await press('게임만 켜기'); await see('게임 실행 중'); assert.doesNotMatch(await readFile(join(dir, 'launched.txt'), 'utf8'), /quickPlay/);
    assert.match(await readFile(join(dir, 'options.txt'), 'utf8'), /fullscreen:true/); assert.match(await readFile(join(dir, 'config/iris.properties'), 'utf8'), /BSL-10\.zip\nenableShaders=true/); await see('게임 시작');
  });
  await step('다시 켜도 로그인과 설정이 남아 있다', async () => { await app.close(); server = await fakeServer(3, port, 'Paper 26.3', crowd(3)); await open(); await page.getByRole('button', { name: 'MCHDF', exact: true }).waitFor(); await see('3명 접속 중'); assert.equal(await page.locator('.who li img[src^="data:image/png"]').count(), 3); assert.equal(f.o.hits.filter((p) => p.startsWith('/sessions/')).length, 13); await press('셰이더'); await page.locator('.pick[aria-pressed=true]', { hasText: 'BSL' }).waitFor(); await press('셰이더 닫기'); await page.waitForTimeout(400); });
  await step('켤 때 새 모드를 찾아 받는다', async () => { await app.close(); f.o.iris = '2.0'; await open(); for (let n = 0; n < 100 && !(await readFile(join(dir, 'mods/iris-2.0.jar')).catch(() => null)); n++) await page.waitForTimeout(100); await see('게임 시작'); await readFile(join(dir, 'mods/iris-2.0.jar')); });
  await step('서버 버전이 바뀌었는데 Fabric이 없으면 알리고, 혼자서는 할 수 있다', async () => {
    await app.close(); await server.close(); server = await fakeServer(5, port, 'Paper 26.4'); await open(); await title('아직 접속할 수 없어요'); await see('서버가 26.4 버전으로'); await shot('10-not-yet');
    await press('게임만 켜기'); await see('게임 실행 중'); assert.match(await readFile(join(dir, 'launched.txt'), 'utf8'), /26\.3\.jar/); await see('게임 시작');
    await press('게임 시작'); await title('아직 접속할 수 없어요'); await press('확인'); await closed();
  });
  await step('Fabric이 나오면 새 버전으로 바꾸고 빠진 모드를 알린다', async () => {
    f.o.fabric264 = true; f.o.bsl11 = true; f.o.slow = 4500; f.o.slowName = 'fabric-api-2.0'; await app.close(); await open(); await see('업데이트 중'); await shot('11-updating'); await title('아직 나오지 않은 모드가 있어요'); await see('26.4용이 없어서 빼고 설치했어요: Iris'); await shot('12-missing'); f.o.slow = 0; await press('확인'); await closed();
    await press('게임 시작'); await see('게임 실행 중'); assert.match(await readFile(join(dir, 'launched.txt'), 'utf8'), /26\.4\.jar/); assert.match(await readFile(join(dir, 'config/iris.properties'), 'utf8'), /BSL-11\.zip/); await see('게임 시작');
  });
  await step('새 런처가 있으면 물어보고 설치한다', async () => {
    f.o.release = '9.0.0'; f.o.badRelease = true; await app.close(); await open(); await title('새 런처가 나왔어요'); await see('9.0.0 버전으로'); await shot('13-launcher'); await press('나중에'); await closed();
    await app.close(); await open(); await title('새 런처가 나왔어요'); await press('업데이트'); await title('런처를 업데이트하지 못했어요'); await shot('14-launcher-fail'); await press('닫기'); await closed();
    f.o.badRelease = false; await app.close(); await open(); await title('새 런처가 나왔어요'); f.o.slow = 5000; f.o.slowName = 'setup.exe'; const gone = app.waitForEvent('close'); await press('업데이트'); await title('런처를 업데이트하고 있어요'); await shot('15-launcher-loading'); await gone; f.o.slow = 0;
    let args = ''; for (let n = 0; n < 20 && !args; n++) { args = await readFile(join(userData, 'update/installed.txt'), 'utf8').catch(() => ''); await new Promise((r) => setTimeout(r, 100)); } assert.equal(args.trim(), '--updated /S --force-run'); f.o.release = null; await open(); await page.getByRole('button', { name: 'MCHDF', exact: true }).waitFor();
  });
  await step('로그아웃', async () => { await press('MCHDF'); await press('로그아웃'); await page.getByRole('button', { name: '로그인', exact: true }).waitFor(); await page.locator('.model[data-ready=true] canvas.guest').waitFor(); await shot('16-signed-out'); });
  await step('로그아웃하면 저장된 로그인 정보가 지워진다', async () => { assert.equal(await readFile(join(userData, 'account.bin')).then(() => 1, () => 0), 0); });
  console.log('모두 통과');
} catch (e) { await page?.screenshot({ path: join(shots ?? root, 'failed.png') }).catch(() => {}); console.error(e, '\n', logs.filter((l) => !/dbus|gpu|vaapi|gl_|GL Driver/i.test(l)).slice(-15).join('')); process.exitCode = 1; }
finally { await app?.close().catch(() => {}); f.close(); server.close(); await rm(root, { recursive: true, force: true }); }
