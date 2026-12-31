// 고치지 않은 런처를 로그인하지 않은 상태로 띄워서, 로그인하지 않으면 게임을 받지도 켜지도 못하는지 확인해요.
// 로그인을 흉내 내는 길은 없어요. 리눅스에서 xvfb-run node test/app.e2e.js [화면을 저장할 폴더]
import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crowd, fakeServer } from './fake.js';
import { failed, openWindow, step } from './window.js';

const root = await mkdtemp(join(tmpdir(), 'mchdf-e2e-')), data = join(root, 'mchdf-launcher'), dir = join(root, '.mchdf');
let server = await fakeServer(15, 0, 'Paper 26.3', crowd(12)), w; const { port } = server;
const [mine, { version }] = await Promise.all(['pack.json', 'package.json'].map(async (f) => JSON.parse(await readFile(new URL(`../${f}`, import.meta.url), 'utf8'))));
// 런처가 마지막으로 받아 둔 pack.json. 서버 주소만 이 컴퓨터로 바꿔서, 진짜 서버에는 묻지 않아요.
const pack = (more) => writeFile(join(data, 'pack.json'), JSON.stringify({ ...mine, contact: 'help@server.example', ...more, revision: mine.revision + 100_000, server: { name: 'MCHDF', host: '127.0.0.1', port } }));
// 어떤 주소도 찾지 못하게 해서, 테스트하는 동안에는 인터넷에 나가지 않아요. 브라우저를 여는 대신 주소를 적어 둬요.
let runs = 0;
const open = async () => { w = await openWindow(['.', '--host-resolver-rules=MAP * ~NOTFOUND', `--log-net-log=${join(root, `net-${runs++}.json`)}`], { XDG_CONFIG_HOME: root }); await w.app.evaluate(({ shell }) => { globalThis.opened = []; shell.openExternal = async (url) => { globalThis.opened.push(url); }; }); };
const reopen = async () => { await w.app.close(); await open(); };
const opened = () => w.app.evaluate(() => globalThis.opened), state = () => w.page.evaluate(() => window.launcher.do('state')), there = (p) => access(p).then(() => true, () => false);
const signedOut = async () => { const s = await state(); assert.deepEqual([s.account, s.job], [null, null]); assert.ok(!(await there(join(data, 'account.bin')))); };
const back = async () => { const url = new URL((await opened()).at(-1)), q = url.searchParams; return { url, q, visit: (query) => fetch(`${q.get('redirect_uri')}/?${query}`) }; };

try {
  await mkdir(data, { recursive: true }); await pack({ microsoftClientId: '' }); await open();
  await step('로그인하지 않아도 서버 상태와 접속자는 볼 수 있다', async () => {
    const { page, see, shot } = w, button = page.locator('.net button').first(), shown = (on) => page.locator(`.who[data-open=${on}]`).waitFor({ state: 'attached' });
    await see('15명 접속 중'); await page.locator('.model[data-ready=true] canvas.guest').waitFor(); await shot('1-home');
    await button.click(); await shown(true); await see('Player_01'); await see('외 3명이 더 있어요'); assert.equal(await page.locator('.who li').count(), 12); assert.equal(await page.locator('.who li img').evaluateAll((all) => all.every((i) => i.src.endsWith('/face.svg') && i.naturalWidth === 32)), true); await shot('1-players');
    await page.keyboard.press('Escape'); await shown(false); await button.click(); await shown(true); await page.mouse.click(300, 600); await shown(false);
  });
  await step('새로고침하면 인원과 목록이 바뀐다', async () => {
    await server.close(); server = await fakeServer(13, port, 'Paper 26.3', crowd(13)); await w.page.locator('.net button').first().click(); await w.press('접속 인원 새로고침'); await w.page.locator('.turn[aria-disabled=true]').waitFor();
    await w.see('13명 접속 중'); await w.page.locator('.who li:last-child', { hasText: 'Player_13' }).waitFor(); await w.page.locator('.turn[aria-disabled=false]').waitFor(); await w.page.keyboard.press('Escape');
  });
  await step('물음표를 누르면 런처 소개, 공식 제품이 아니라는 안내, 라이선스가 나온다', async () => {
    const { page } = w, notice = page.getByText('NOT AN OFFICIAL MINECRAFT PRODUCT').filter({ visible: true }); assert.equal(await notice.count(), 0, '첫 화면에는 안내문이 없다');
    // 어느 화면에서나 열 수 있고, 닫으면 보던 화면으로 돌아가요.
    for (const from of [null, '설정', '셰이더']) {
      if (from) { await w.press(from); await page.waitForTimeout(500); if (from === '셰이더') await w.shot('7-shader'); }
      await w.press('런처 정보'); await w.title('MCHDF 런처'); await w.see(`버전 ${version}`); await w.see('비공식 런처예요');
      assert.deepEqual(await page.locator('.pop .legal p').filter({ visible: true }).allTextContents(), ['공식 MINECRAFT 제품이 아닙니다. MOJANG 또는 MICROSOFT에 의해 승인되지 않았거나 관련되지 않았습니다.', 'NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.']);
      if (!from) { const fits = await page.locator('.box').evaluate((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && [...x.querySelectorAll('.pbtn')].every((i) => i.scrollWidth <= i.clientWidth); }); assert.ok(fits, '팝업이 창 안에 다 들어온다'); await page.waitForFunction(() => document.querySelector('.who-made img').naturalWidth > 0); await w.shot('8-about'); }
      await page.locator('.box:focus').waitFor(); await page.keyboard.press('Escape'); await w.closed(); await page.locator('.help:focus').waitFor(); if (from) { await w.press(`${from} 닫기`); await page.waitForTimeout(400); }
    }
  });
  await step('런처 정보에서 문의, 라이선스, 약관, 개인정보 처리 방침, 소스 코드를 연다', async () => {
    const repo = 'https://github.com/MCHDF/mchdf-launcher', links = { 'help@server.example': 'mailto:help@server.example', 'Apache License 2.0': `${repo}/blob/main/LICENSE`, '이용 약관': `${repo}/blob/main/TERMS.md`, '개인정보 처리 방침': `${repo}/blob/main/PRIVACY.md`, '오픈소스 고지': `${repo}/blob/main/THIRD-PARTY-NOTICES.md`, '소스 코드': repo };
    await w.press('런처 정보'); await w.title('MCHDF 런처'); for (const name of Object.keys(links)) await w.press(name); assert.deepEqual(await opened(), Object.values(links)); await w.press('닫기'); await w.closed();
    await w.press('런처 정보'); await w.title('MCHDF 런처'); await w.page.locator('.box').click({ position: { x: 400, y: 20 } }); await w.title('MCHDF 런처'); await w.page.mouse.click(100, 360); await w.closed(); await w.page.locator('.help:focus').waitFor();
  });
  await step('설정에서 런처 버전을 보고 설정을 바꾼다', async () => {
    await w.press('설정'); await w.page.waitForTimeout(500); await w.see(`런처 ${version}`); await w.shot('8-settings');
    await w.page.getByRole('group', { name: '게임 화면' }).getByRole('button', { name: '전체 화면' }).click(); await w.page.keyboard.press('Escape');
  });
  await step('앱을 등록하기 전에는 로그인할 수 없다고 알린다', async () => { await w.press('로그인'); await w.title('아직 로그인할 수 없어요'); await w.shot('2-not-ready'); await w.press('확인'); await w.closed(); });
  await step('다른 팝업은 바깥을 눌러도 닫히지 않고, Esc를 누르면 닫힌다', async () => { await w.press('로그인'); await w.title('아직 로그인할 수 없어요'); await w.page.locator('.box:focus').waitFor(); await w.page.mouse.click(100, 360); await w.page.waitForTimeout(400); await w.title('아직 로그인할 수 없어요'); await w.page.keyboard.press('Escape'); await w.closed(); });

  await pack(); await reopen();
  await step('로그인은 Microsoft의 진짜 로그인 페이지를 브라우저로 연다', async () => {
    await w.press('로그인'); await w.title('브라우저에서 로그인해 주세요'); await w.see('공식 제품이 아니에요'); assert.equal(w.app.windows().length, 1, '런처 안에 로그인 창은 없다'); await w.shot('2-browser');
    const { url, q, visit } = await back(); assert.equal(url.origin + url.pathname, 'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize'); assert.equal(q.get('client_id'), mine.microsoftClientId); assert.match(q.get('redirect_uri'), /^http:\/\/localhost:\d+$/); assert.equal(q.get('code_challenge_method'), 'S256');
    assert.equal((await visit('code=made-up&state=other')).status, 404, '우리가 시작하지 않은 로그인은 받지 않는다');
    await w.press('브라우저 다시 열기'); for (let n = 0; n < 50 && (await opened()).length < 2; n++) await w.page.waitForTimeout(50); assert.equal(new Set(await opened()).size, 1);
    await w.press('취소'); await w.closed(); await assert.rejects(visit('code=made-up')); await signedOut();
  });
  await step('Microsoft 화면에서 거절하면 로그인되지 않는다', async () => { await w.press('로그인'); await w.title('브라우저에서 로그인해 주세요'); const { q, visit } = await back(); assert.match(await (await visit(`error=access_denied&state=${q.get('state')}`)).text(), /마치지 못했어요/); await w.title('로그인을 마치지 못했어요'); await w.press('닫기'); await w.closed(); await signedOut(); });
  await step('지어낸 코드로는 로그인되지 않는다', async () => { await w.press('로그인'); await w.title('브라우저에서 로그인해 주세요'); const { q, visit } = await back(); await visit(`code=made-up&state=${q.get('state')}`); await w.title('인터넷에 연결할 수 없어요'); await w.press('닫기'); await w.closed(); await signedOut(); });
  await step('로그인하지 않고 게임 시작을 누르면 로그인부터 하고, 아무것도 받지 않는다', async () => {
    await w.press('게임 시작'); await w.title('브라우저에서 로그인해 주세요'); await w.press('취소'); await w.closed();
    // 버튼을 거치지 않고 런처에 바로 시켜도 같아요.
    await w.page.evaluate(() => { window.launcher.do('play', { alone: true }); }); await w.title('브라우저에서 로그인해 주세요'); await w.press('취소'); await w.closed(); await signedOut(); assert.ok(!(await there(dir)), '게임 폴더가 생기지 않는다');
  });
  await step('이미 받은 게임이 있어도 로그인하지 않으면 업데이트도 검사도 하지 않는다', async () => {
    await mkdir(join(dir, 'launcher'), { recursive: true }); await writeFile(join(dir, 'launcher/plan.json'), JSON.stringify({ key: 'old', files: [{ path: 'mods/lost.jar', url: 'https://files.invalid/lost.jar', sha1: '0', size: 1 }], java: 'runtime/java', mods: [], missingMods: [], launch: {} }));
    await reopen(); await w.see('13명 접속 중'); await w.page.waitForTimeout(1000); await signedOut();
    await w.press('설정'); await w.see('로그인하면 검사할 수 있어요'); await w.page.locator('.act[aria-disabled=true]', { hasText: '검사하기' }).waitFor(); await w.page.evaluate(() => window.launcher.do('check')); assert.equal((await state()).check.stage, '');
    assert.equal(await w.page.getByRole('group', { name: '게임 화면' }).getByRole('button', { name: '전체 화면' }).getAttribute('aria-pressed'), 'true', '설정은 남아 있다'); await w.page.keyboard.press('Escape'); await w.page.waitForTimeout(400); assert.deepEqual(await readdir(dir), ['launcher']); assert.deepEqual(await readdir(join(dir, 'launcher')), ['plan.json']);
  });
  await step('인터넷이 안 되면 셰이더를 받지 못했다고 알린다', async () => { await w.press('셰이더'); await w.page.waitForTimeout(500); await w.page.locator('.pick', { hasText: 'BSL' }).click(); await w.title('셰이더를 받지 못했어요'); await w.press('닫기'); await w.closed(); await w.page.locator('.pick[aria-pressed=true]', { hasText: '끔' }).waitFor(); await w.press('셰이더 닫기'); });
  await step('서버가 닫히면 알려 준다', async () => { await server.close(); await w.press('접속 인원 새로고침'); await w.see('서버 닫힘'); });
  await step('지금까지 연결하려고 한 웹 서버는 모두 개인정보 처리 방침에 적혀 있다', async () => {
    await w.app.close(); const logs = await Promise.all(Array.from({ length: runs }, (_, n) => readFile(join(root, `net-${n}.json`), 'utf8'))), hosts = [...new Set(logs.flatMap((log) => [...log.matchAll(/"url":"https?:\/\/([^/":]+)/g)].map(([, host]) => host)))].sort();
    for (const host of ['raw.githubusercontent.com', 'login.microsoftonline.com', 'api.modrinth.com']) assert.ok(hosts.includes(host), `${host}에 연결하려고 한 기록이 있다`);
    const policy = await readFile(new URL('../PRIVACY.md', import.meta.url), 'utf8'); assert.deepEqual(hosts.filter((host) => !policy.includes(`\`${host}\``)), []);
  });
  console.log('모두 통과');
} catch (e) { await failed(w, e); }
finally { await w?.app.close().catch(() => {}); server.close(); await rm(root, { recursive: true, force: true }); }
