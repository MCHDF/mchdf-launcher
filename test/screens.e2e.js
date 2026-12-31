// 로그인한 다음의 화면을 예시 값으로 그려서, 글자와 버튼이 맞는지 확인해요. 런처는 켜지 않아요(screens.cjs).
// 리눅스에서 xvfb-run node test/screens.e2e.js [화면을 저장할 폴더]
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { failed, openWindow, step } from './window.js';

// 64x64 크기의 까만 스킨
const skin = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAYklEQVR42u3QMREAAAgAoe9fWnN4MlCAqnlOgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIECBAgAABAgQIuG4BWHzw4uJRQGoAAAAASUVORK5CYII=';
const w = await openWindow([join(import.meta.dirname, 'screens.cjs')]), { app, page, see, press, title, closed, shot } = w;
const show = (next) => app.evaluate((_, v) => globalThis.show(v), next), popup = (id) => app.evaluate((_, v) => globalThis.popup(v), id), asked = () => app.evaluate(() => globalThis.asked.splice(0));
const only = async (...want) => assert.deepEqual((await asked()).filter(([name]) => name !== 'ready'), want);

try {
  await step('로그인하면 이름과 캐릭터가 나오고, 계정을 바꾸거나 로그아웃할 수 있다', async () => {
    await show({ account: { id: 'a', name: 'Player' }, skin: { id: 'a', skin, cape: null, slim: true } }); await page.locator('canvas.model[data-ready=true]').waitFor(); await shot('3-signed-in');
    await press('Player'); await press('계정 바꾸기'); await page.waitForTimeout(400); await press('Player'); await press('로그아웃'); await page.waitForTimeout(400); await only(['signIn'], ['signOut']);
    await press('런처 정보'); await title('MCHDF 런처'); assert.deepEqual(await page.locator('.facts dt').allTextContents(), ['만든 곳', '라이선스', '함께 들어 있는 것'], '문의할 이메일이 없으면 그 칸은 없다'); await show({ contact: `${'a'.repeat(90)}@server.example` }); assert.deepEqual(await page.locator('.facts dd').evaluateAll((all) => all.map((x) => x.scrollWidth <= x.clientWidth)), [true, true, true, true], '긴 이메일도 칸을 넘지 않는다'); await show({ contact: '' }); await press('닫기'); await closed();
  });
  await step('받는 동안 얼마나 받았는지, 멈추면 왜 멈췄는지 보여 준다', async () => {
    await show({ job: { update: false, stage: 'run', p: 42, group: '게임', got: 42e6, total: 100e6 } }); await see('설치 중'); await see('게임 받는 중 42 / 100MB'); await see('42%'); await shot('4-installing');
    await show({ job: { update: true, stage: 'run', p: 10, group: '모드', got: 1e6, total: 10e6 } }); await see('업데이트 중'); await shot('11-updating');
    await show({ job: { update: false, stage: 'fail', p: 42, reason: 'offline' } }); await see('이어서 받기'); await see('인터넷 연결이 끊겼어요'); await press('이어서 받기'); await only(['play']);
    await show({ job: { stage: 'play' } }); await see('게임 실행 중'); await page.locator('.play[aria-disabled=true]').waitFor(); await show({ job: null }); await see('게임 시작');
  });
  await step('게임이 갑자기 꺼지면 오류 기록을 복사할 수 있다', async () => { await popup('crash'); await title('게임이 갑자기 꺼졌어요'); await shot('5-crash'); await press('오류 기록 복사'); await see('복사했어요'); await press('닫기'); await closed(); await only(['copyLog']); });
  await step('서버가 닫혀 있으면 다시 확인하거나 게임만 켤 수 있다', async () => { await show({ server: { status: 'closed', players: 0, list: [] } }); await popup('server'); await title('서버가 닫혀 있어요'); await shot('9-server-closed'); await press('다시 확인'); await see('확인하는 중'); await see('다시 확인'); await press('게임만 켜기'); await closed(); await only(['look'], ['play', { alone: true }]); await show({ server: { status: 'open', players: 3, list: [] } }); });
  await step('셰이더를 받는 동안 진행 상황을 보여 준다', async () => {
    await press('셰이더'); await page.waitForTimeout(500); await page.locator('.pick', { hasText: 'BSL' }).click(); await show({ shader: { key: 'bsl', p: 30 } }); await title('셰이더를 받고 있어요'); await see('30%'); await shot('6-shader-loading');
    await show({ shader: null, settings: { memory: 8, full: false, join: true, hide: true, shader: 'bsl', dir: '/games/.mchdf' } }); await closed(); await page.locator('.pick[aria-pressed=true]', { hasText: 'BSL' }).waitFor(); await press('셰이더 닫기'); await only(['shader', 'bsl']);
  });
  await step('런처 정보를 읽는 동안에는 셰이더를 받고 있다는 팝업이 기다린다', async () => {
    const load = async () => { await show({ shader: { key: 'bsl', p: 30 } }); await press('런처 정보'); await page.waitForTimeout(1300); await title('MCHDF 런처'); };
    await load(); await press('닫기'); await title('셰이더를 받고 있어요'); await show({ shader: null }); await closed();
    await page.waitForTimeout(500); await load(); await show({ shader: null }); await press('닫기'); await closed(); await page.waitForTimeout(700); await closed(); await only();
  });
  await step('파일 검사 결과를 알려 준다', async () => {
    await press('설정'); await page.waitForTimeout(500); await press('검사하기'); await only(['check']); await show({ check: { stage: 'run' } }); await see('파일을 하나씩 확인하고 있어요');
    for (const [check, text] of [[{ stage: 'ok', fixed: 1 }, '망가진 파일 1개를 다시 받았어요'], [{ stage: 'ok', fixed: 0 }, '모두 정상이에요'], [{ stage: 'none' }, '아직 받은 게임이 없어요'], [{ stage: 'fail' }, '파일을 다시 받지 못했어요']]) { await show({ check }); await see(text); } await show({ check: { stage: '' } }); await press('설정 닫기'); await page.waitForTimeout(400);
  });
  await step('게임 버전과 모드 소식을 알려 준다', async () => {
    await show({ game: '26.4', missing: ['iris'] }); await popup('notYet'); await title('아직 접속할 수 없어요'); await see('서버가 26.4 버전으로'); await shot('10-not-yet'); await press('확인'); await closed();
    await popup('missing'); await title('아직 나오지 않은 모드가 있어요'); await see('26.4용이 없어서 빼고 설치했어요: Iris'); await shot('12-missing'); await press('확인'); await closed();
  });
  await step('새 런처가 있으면 물어보고, 받는 동안과 실패했을 때를 알려 준다', async () => {
    await show({ release: { version: '9.0.0', p: 0 } }); await popup('launcher'); await title('새 런처가 나왔어요'); await see('9.0.0 버전으로'); await shot('13-launcher'); await press('업데이트'); await title('런처를 업데이트하고 있어요'); await show({ release: { version: '9.0.0', p: 60 } }); await see('60%'); await shot('15-launcher-loading');
    await popup('launcherFail'); await title('런처를 업데이트하지 못했어요'); await shot('14-launcher-fail'); await press('닫기'); await closed(); await only(['updateLauncher']);
  });
  await step('로그인하지 못한 까닭을 알려 준다', async () => { for (const [id, text] of [['noGame', '마인크래프트가 없는 계정이에요'], ['xbox', '로그인이 제한된 계정이에요'], ['expired', '다시 로그인해 주세요'], ['loginFail', '로그인하지 못했어요']]) { await popup(id); await title(text); if (id === 'noGame') await shot('2-no-game'); await press('닫기'); await closed(); } });
  await step('로그아웃하면 물음표 캐릭터로 돌아간다', async () => { await show({ account: null, skin: null }); await page.getByRole('button', { name: '로그인', exact: true }).waitFor(); await page.locator('.model[data-ready=true] canvas.guest').waitFor(); await shot('16-signed-out'); });
  console.log('모두 통과');
} catch (e) { await failed(w, e); }
finally { await app.close().catch(() => {}); }
