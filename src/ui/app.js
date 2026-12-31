import { bind } from './bind.js';
import { EDGE, PANEL, SHADE, Slides, ramp } from './photos.js';

const run = (name, ...args) => window.launcher.do(name, ...args).catch((e) => console.error(name, e));
// 화면 위쪽 가운데의 서버 상태: [글자, 점 색]. 열려 있을 때는 글자 대신 접속 인원만 보여 줘요.
const SERVER = { open: ['', '#6FCF5B'], wait: ['서버 확인 중', '#FFD24A'], closed: ['서버 닫힘', '#FF7A68'], offline: ['인터넷 끊김', '#FF7A68'] };
const SHADERS = { off: '끔', sildurs: "Sildur's", bsl: 'BSL', complementary: 'Complementary', rethinking: 'Rethinking Voxels' };

// 저절로 뜨는 안내 팝업
const WAITS = ['launcher', 'missing', 'notYet', 'loading'], waiting = [];
const MODS = { 'fabric-api': 'Fabric API', iris: 'Iris(셰이더)', sodium: 'Sodium', lithium: 'Lithium', 'ferrite-core': 'FerriteCore', immediatelyfast: 'ImmediatelyFast', 'dynamic-fps': 'Dynamic FPS', jei: 'JEI', appleskin: 'AppleSkin', 'chat-heads': 'Chat Heads' };

let s = await window.launcher.do('state'), view = {}, page;
const ui = { page: 'home', open: false, leaving: false, noModel: false, pop: null, shown: null, want: null, asking: false, copied: false, people: false, turning: false, guestLeaving: false };
const el = { landAt: 0 }, timers = {};
const later = (name, f, ms) => { clearTimeout(timers[name]); timers[name] = setTimeout(f, ms); };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function change(next) { Object.assign(ui, next); draw(); }

// ── 캐릭터: 로그인한 계정의 스킨과 망토 ──────────
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function stand(canvas) {
  const v = new window.skinview3d.SkinViewer({ canvas, width: 361, height: 440, fov: 18, zoom: .86 });
  v.globalLight.intensity = 3; v.cameraLight.intensity = .9; v.playerWrapper.rotation.y = -.42;
  v.controls.enableZoom = v.controls.enablePan = false; v.controls.minPolarAngle = v.controls.maxPolarAngle = Math.PI / 2;
  return v;
}
let viewer = null;
async function model(canvas) {
  viewer?.dispose(); viewer = null; el.model = canvas;
  if (!canvas || !s.skin?.skin) return;
  const { skin, cape, slim } = s.skin;
  try {
    const v = viewer = stand(canvas);
    await v.loadSkin(skin, { model: slim ? 'slim' : 'default' });
    if (cape) await v.loadCape(cape);
    // 물음표 캐릭터가 사라진 다음에 나타나요.
    await wait(Math.max(0, el.landAt - Date.now()));
    if (el.model !== canvas) return;
    if (!still()) v.animation = new window.skinview3d.IdleAnimation();
    canvas.dataset.ready = 'true';
  } catch (e) { console.error('model', e); if (el.model === canvas) change({ noModel: true }); }
}

// ── 로그인 전 캐릭터: 스킨을 아직 몰라서 회색 몸에 물음표를 그려요 ──
const MARK = ['.####.', '##..##', '....##', '...##.', '..##..', '..##..', '......', '..##..'];
function unknownSkin() {
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = c.getContext('2d');
  const box = (color, ...r) => { g.fillStyle = color; g.fillRect(...r); };
  box('#8F8A99', 0, 0, 32, 16); box('#7F7A8A', 16, 16, 24, 16);
  for (const [x, y] of [[40, 16], [32, 48]]) box('#8A8594', x, y, 16, 16);
  for (const [x, y] of [[0, 16], [16, 48]]) box('#6F6A7A', x, y, 16, 16);
  // 앞과 뒤에 모두 그려서, 돌려 봐도 물음표가 보여요.
  for (const at of [20, 32]) MARK.forEach((row, y) => [...row].forEach((k, x) => { if (k === '#') box('#FFFFFF', at + 1 + x, 22 + y, 1, 1); }));
  return c;
}
let stranger = null;
async function guest(canvas) {
  stranger?.dispose(); stranger = null; el.guest = canvas;
  if (!canvas) return;
  try {
    const v = stranger = stand(canvas);
    await v.loadSkin(unknownSkin(), { model: 'default' });
    if (el.guest !== canvas) return;
    if (!still()) v.animation = new window.skinview3d.IdleAnimation();
    canvas.parentElement.dataset.ready = 'true';
  } catch (e) { console.error('guest', e); }
}

// ── 팝업 ─────────────────────────────────
function openPop(id) {
  // 다른 팝업을 보고 있으면 닫을 때까지 기다렸다가 띄워요.
  if (ui.pop && ui.pop !== 'loading' && WAITS.includes(id)) { if (ui.pop !== id && !waiting.includes(id)) waiting.push(id); return; }
  if (!ui.pop) el.from = document.activeElement;
  change({ pop: id, shown: id, open: false, people: false, asking: false, copied: false });
  setTimeout(() => el.pop.querySelector('.box').focus({ preventScroll: true }), 60);
}
function closePop() {
  if (!ui.pop) return;
  change({ pop: null, asking: false });
  const back = el.from; el.from = null;
  if (waiting.length) later('next', () => { if (!ui.pop && waiting.length) openPop(waiting.shift()); }, 400);
  setTimeout(() => { if (back?.isConnected) back.focus({ preventScroll: true, focusVisible: false }); }, 60);
}
// 팝업이 떠 있는 동안 뒤쪽 버튼은 눌리지도, Tab으로 옮겨 가지도 않게 해요. 창 버튼은 그대로 쓸 수 있어요.
function lock() { for (const x of el.pop.parentElement.children) if (x !== el.pop && x.getAttribute('aria-label') !== '창 버튼') x.inert = !!ui.pop; }

// ── 접속자 목록: 바뀌었을 때만 다시 그려요. 얼굴을 아직 못 받았거나 스킨이 없으면 기본 얼굴을 보여 줘요 ──
let listed = '', size = {};
function people() {
  const { list } = s.server, now = JSON.stringify(list);
  // 서버에 닿지 않게 되면 목록이 접히는 동안 마지막 내용을 그대로 둬요.
  if (!list.length || now === listed) return;
  listed = now;
  el.who.replaceChildren(...list.map(({ name, face }) => {
    const row = document.createElement('li'), img = document.createElement('img'), text = document.createElement('span');
    img.src = face || 'assets/face.svg'; img.alt = ''; text.textContent = name; row.append(img, text); return row;
  }));
}

// ── 화면 이동과 계정 메뉴 ────────────────────
function go(to) {
  const from = ui.page, section = { settings: el.settings, shader: el.shaders }[to];
  change({ page: to, open: false, people: false });
  if (section) setTimeout(() => section.querySelector('button').focus({ preventScroll: true, focusVisible: false }), 60);
  else (from === 'shader' ? el.photo : el.gear).focus({ preventScroll: true, focusVisible: false });
}
// 캐릭터는 나타날 때와 반대로, 살짝 튄 다음 위로 뛰어오르며 사라져요. 메뉴가 접히는 모습이 보인 다음에 계정을 바꿔요.
function leaveThen(name) {
  change({ open: false, leaving: !still() && !!view.modelLive });
  later('leave', () => change({ leaving: false }), 560); later('account', () => run(name), 230);
}

// ── 셰이더: 금방 받으면 팝업을 띄우지 않아서 깜빡이지 않아요 ──
function pick(key) { if (key === s.settings.shader) return; ui.want = key; run('shader', key); }
function watchShader(before) {
  if (s.shader && !before) later('shader', () => { if (s.shader) openPop('loading'); }, 1000);
  if (!s.shader && before) { clearTimeout(timers.shader); if (waiting.includes('loading')) waiting.splice(waiting.indexOf('loading'), 1); if (ui.pop === 'loading') closePop(); }
}

const actions = {
  stageRef: (x) => { el.stage = x; }, blurRef: (x) => { el.blur = x; }, popRef: (x) => { el.pop = x; }, settingsRef: (x) => { el.settings = x; }, shaderRef: (x) => { el.shaders = x; }, gearRef: (x) => { el.gear = x; }, photoRef: (x) => { el.photo = x; }, modelRef: model, guestRef: guest,
  play: () => { if (view.busy !== 'true') run(s.account ? 'play' : 'signIn'); }, signIn: () => run('signIn'),
  toggle: () => change({ open: !ui.open }), close: () => change({ open: false }), change: () => leaveThen('signIn'), signOut: () => leaveThen('signOut'),
  // 서버에 다시 물어봐요. 얼굴은 처음 보는 사람만 새로 받아요. 아이콘은 한 바퀴를 다 돌고 멈춰요.
  refresh: async () => { if (ui.turning) return; const t = Date.now(); change({ turning: true }); await run('look'); const spent = Date.now() - t; await wait(Math.max(1, Math.ceil(spent / 700)) * 700 - spent); change({ turning: false }); },
  whoRef: (x) => { el.who = x; }, whoToggle: () => change({ people: !ui.people, open: false }), whoClose: () => change({ people: false }), whoKey: (e) => { if (e.key === 'Escape') { e.stopPropagation(); change({ people: false }); } },
  onKey: (e) => { if (e.key === 'Escape') { const box = e.currentTarget; change({ open: false }); box.querySelector('button').focus(); } },
  closePage: () => go('home'), toggleSettings: () => go(ui.page === 'settings' ? 'home' : 'settings'), toggleShader: () => go(ui.page === 'shader' ? 'home' : 'shader'), pageKey: (e) => { if (e.key === 'Escape') go('home'); },
  setMem: (e) => { s.settings.memory = Number(e.target.value); draw(); run('setting', 'memory', s.settings.memory); },
  openFolder: () => run('openFolder'), moveFolder: () => { if (view.working !== 'true') run('moveFolder'); }, check: () => { if (view.checkOff !== 'true') run('check'); },
  minimize: () => run('minimize'), quit: () => run('close'), buy: () => run('buy'), terms: () => run('terms'), privacy: () => run('privacy'), contact: () => run('contact'), license: () => run('license'), notices: () => run('notices'), source: () => run('source'), about: () => openPop('about'),
  popClose: () => { if (ui.pop === 'launcherLoad') return; if (ui.pop === 'loading') run('stopShader'); if (ui.pop === 'browser') run('stopSignIn'); closePop(); }, popKey: (e) => { if (e.key === 'Escape') { e.stopPropagation(); actions.popClose(); } },
  // 바깥을 눌러도 포커스는 팝업에 남아서 Esc로 닫을 수 있어요. 런처 정보는 바깥을 누르면 바로 닫혀요.
  popOut: (e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); if (ui.pop === 'about') closePop(); },
  popLogin: () => { closePop(); run('signIn'); }, popRestart: () => { closePop(); run('play'); }, popPlay: () => { closePop(); run('play', { alone: true }); }, popReget: () => { closePop(); run('shader', ui.want); },
  popUpdate: () => { openPop('launcherLoad'); run('updateLauncher'); },
  popCheck: () => { el.from = null; closePop(); go('settings'); run('check'); },
  popCopy: async () => { await run('copyLog'); change({ copied: true }); later('copy', () => change({ copied: false }), 2000); },
  popAsk: async () => { if (ui.asking) return; change({ asking: true }); const [status] = await Promise.all([run('look'), new Promise((r) => setTimeout(r, 700))]); if (ui.pop !== 'server') return; if (status === 'open') { closePop(); run('play'); } else change({ asking: false }); },
};
for (const k of Object.keys(SHADERS)) actions[k + 'Use'] = () => pick(k);
const CHOICES = [['windowed', 'full', false], ['full', 'full', true], ['joinYes', 'join', true], ['joinNo', 'join', false], ['hide', 'hide', true], ['keep', 'hide', false]];
for (const [name, key, value] of CHOICES) actions[name] = () => run('setting', key, value);

// ── 화면에 넣을 값 ───────────────────────────
const fixed = { panel: PANEL + 'px', playColor: '#FFFFFF', playEdge: 'rgb(173,168,189)', playText: '#1A1420' }, left = 1280 - PANEL - EDGE;
for (let i = 1; i <= 5; i++) fixed['m' + i] = ramp(left + EDGE * (i - 1) / 6, left + EDGE * (i + 1) / 6, '0,0,0', 1);
fixed.tint = ramp(left, left + EDGE + PANEL * .35, '16,12,22', SHADE);
const mb = (n) => Math.round(n / 1e6).toLocaleString('ko-KR');

function values() {
  const { settings: set, limits, job, account, signing, check } = s, home = ui.page === 'home', stage = job?.stage ?? 'none', at = Math.min(100, job?.p ?? 0), into = account && !signing;
  const v = { ...actions, ...fixed, version: s.version, email: s.contact, dir: set.dir, nickname: account?.name ?? '' };
  const net = ui.asking ? 'wait' : s.server.status;
  Object.assign(v, { serverText: SERVER[net][0], serverColor: SERVER[net][1], serverWait: net === 'wait', serverOpen: String(net === 'open'), serverIsOpen: net === 'open', serverPlayers: s.server.players.toLocaleString('ko-KR') + '명 접속 중' });
  // 서버가 이름을 보내 주지 않으면 인원만 보여 줘요. 여섯 명까지는 한 칸, 그보다 많으면 두 칸으로 놓아요.
  const { list, players } = s.server, whoCan = net === 'open' && list.length > 0;
  if (whoCan) size = { whoWide: String(list.length > 6), whoMore: players > list.length ? (players - list.length).toLocaleString('ko-KR') : '' };
  Object.assign(v, { whoCan, whoShut: whoCan && ui.people, whoOpen: String(whoCan && ui.people), ...size });

  Object.assign(v, { jobStage: stage, loading: stage === 'run' || stage === 'fail', opening: !signing && ['check', 'open', 'play'].includes(stage), openLabel: { check: '업데이트 확인 중', play: '게임 실행 중' }[stage] ?? '게임 여는 중', jobValue: Math.floor(at), jobPercent: Math.floor(at) + '%', jobClip: `inset(0 ${(100 - at).toFixed(2)}% 0 0)`,
    jobTitle: stage === 'fail' ? (at > 0 ? '이어서 받기' : '다시 시도') : job?.update ? '업데이트 중' : '설치 중',
    jobDetail: stage === 'fail' ? (job.reason === 'offline' ? '인터넷 연결이 끊겼어요' : '문제가 생겨서 멈췄어요') : !job?.total ? '받을 파일 확인하는 중' : job.got >= job.total ? '마무리하는 중' : `${job.group} 받는 중 ${mb(job.got)} / ${mb(job.total)}MB` });
  Object.assign(v, { signingIn: signing, idle: !signing && stage === 'none', busy: String(signing || ['check', 'run', 'open', 'play'].includes(stage)), playLabel: signing ? '로그인 중' : { run: v.jobTitle, fail: v.jobTitle, check: v.openLabel, open: v.openLabel, play: v.openLabel }[stage] ?? '게임 시작' });
  // 진행 중에는 밑에 깔린 버튼도 어둡게 해서 가장자리로 흰색이 비치지 않게 해요.
  [v.underColor, v.underEdge] = { run: ['#352D40', '#1F1927'], fail: ['#8E2A1E', '#5E1A12'] }[stage] ?? [v.playColor, v.playEdge];

  Object.assign(v, { modelLive: !ui.noModel && (ui.leaving || !!(into && s.skin?.skin && s.skin.id === account.id)), leaving: String(ui.leaving), guestLive: ui.guestLeaving || !into && !ui.leaving, guestLeaving: String(ui.guestLeaving), turning: String(ui.turning), open: ui.open && into, expanded: String(!!(ui.open && into)) });
  Object.assign(v, { onPage: String(!home), inSettings: String(ui.page === 'settings'), inShader: String(ui.page === 'shader'), showLogin: !account && !signing && home, showWait: signing && home, showName: into && home });

  const mem = set.memory, { best, max } = limits, working = ['check', 'run', 'open', 'play'].includes(stage) || check.stage === 'move', checking = check.stage === 'run';
  Object.assign(v, { mem, memMax: max, memText: mem + 'GB', memAt: String((mem - 2) / (max - 2)), memTip: mem < best - 2 ? `너무 적으면 게임이 자주 끊겨요. ${best}GB를 추천해요` : mem > best + 4 ? '너무 많이 할당하면 컴퓨터가 느려질 수 있어요' : `이 컴퓨터에는 ${best}GB를 추천해요`,
    working: String(working || checking), checkOff: String(!account || working || checking), checkLabel: checking ? '검사하는 중' : ['ok', 'fail'].includes(check.stage) ? '다시 검사' : '검사하기',
    checkTip: check.stage === 'move' ? '게임 폴더를 옮기고 있어요' : !account ? '게임을 가진 계정으로 로그인하면 검사할 수 있어요' : stage === 'check' ? '업데이트를 확인하고 있어요' : working ? '게임을 받거나 실행하는 동안에는 검사할 수 없어요' : checking ? '파일을 하나씩 확인하고 있어요' : check.stage === 'ok' ? (check.fixed ? `망가진 파일 ${check.fixed}개를 다시 받았어요` : '모두 정상이에요') : check.stage === 'none' ? '아직 받은 게임이 없어요. 게임 시작을 누르면 받아요' : check.stage === 'fail' ? '파일을 다시 받지 못했어요. 인터넷 연결을 확인해 주세요' : '게임이 켜지지 않을 때, 망가진 파일을 찾아 다시 받아요' });
  for (const [name, key, value] of CHOICES) v[name + 'On'] = String(set[key] === value);
  for (const k of Object.keys(SHADERS)) { const on = set.shader === k; v[k + 'Pick'] = String(on); v[k + 'Mark'] = on ? '사용 중' : '선택'; }

  // 팝업이 사라지는 동안에는 마지막 내용을 그대로 둬요.
  const p = s.shader?.p ?? (ui.pop ? 0 : 100);
  return Object.assign(v, { popOn: String(!!ui.pop), popIs: { [ui.shown ?? 'none']: true }, popWide: String(ui.shown === 'about'), popX: !['loading', 'launcherLoad'].includes(ui.shown), game: s.game, missing: s.missing.map((m) => MODS[m] ?? m).join(', '), newVersion: s.release?.version ?? '', newValue: s.release?.p ?? 0, newText: (s.release?.p ?? 0) + '%', copyLabel: ui.copied ? '복사했어요' : '오류 기록 복사', asking: String(ui.asking), askLabel: ui.asking ? '확인하는 중' : '다시 확인', wantName: SHADERS[s.shader?.key ?? ui.want ?? 'off'], loadValue: p, loadText: p + '%' });
}
function draw() { view = values(); page.update(view); people(); lock(); }

view = values(); page = bind(document.body, () => view); page.update(view); page.on(); people(); lock();
document.documentElement.hidden = false;
new Slides(el.stage, el.blur);
window.launcher.on('state', (next) => { const before = s.shader, inside = (x) => !!x.account && !x.signing; if (inside(next) && !inside(s) && !still()) { ui.guestLeaving = true; el.landAt = Date.now() + 560; later('guest', () => change({ guestLeaving: false }), 560); } if (next.skin !== s.skin) ui.noModel = false; if (!next.server.list.length) ui.people = false; s = next; if (!s.signing && ui.pop === 'browser') closePop(); watchShader(before); draw(); });
window.launcher.on('popup', openPop);
s = await window.launcher.do('state'); draw();
run('ready');
