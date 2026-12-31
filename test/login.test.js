// 게임이 없는 계정을 막는지, 로그인 함수만 불러서 확인해요. 런처를 띄우지 않고, 게임을 받거나 켜는 코드는 쓰지 않아요.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import * as auth from '../src/main/auth.js';
import { endpoints as at } from '../src/main/endpoints.js';

const web = globalThis.fetch, kind = (k) => (e) => e.kind === k, who = { DisplayClaims: { xui: [{ uhs: 'uhs' }] } };
let o;
const answers = {
  [`${at.msAuth}/token`]: ({ body }) => { const q = new URLSearchParams(body); return q.get('grant_type') === 'refresh_token' ? (o.refreshOk ? { access_token: 'ms' } : [400, { error: 'invalid_grant' }]) : q.get('code') === 'good' && q.get('code_verifier') ? { access_token: 'ms', refresh_token: 'refresh' } : [400, { error: 'invalid_request' }]; },
  [at.xbl]: ({ body }) => (JSON.parse(body).Properties.RpsTicket === 'd=ms' ? { Token: 'xbl', ...who } : [401, {}]),
  [at.xsts]: () => (o.xerr ? [401, { XErr: o.xerr }] : { Token: 'xsts', ...who }),
  [`${at.minecraft}/authentication/login_with_xbox`]: ({ body }) => (!o.approved ? [403, { errorMessage: 'Invalid app registration' }] : JSON.parse(body).identityToken === 'XBL3.0 x=uhs;xsts' ? { access_token: 'mc', expires_in: 86400 } : [401, {}]),
  [`${at.minecraft}/entitlements/license`]: () => (o.licenseDown ? [503, {}] : { items: o.items.map((name) => ({ name, source: 'PURCHASE' })) }),
  [`${at.minecraft}/minecraft/profile`]: () => (o.named ? { id: 'abc123', name: 'MCHDF', skins: [{ state: 'ACTIVE', url: 'https://textures.minecraft.net/texture/1', variant: 'SLIM' }], capes: [] } : [404, {}]),
};
before(() => { globalThis.fetch = async (url, options) => { if (o.down) throw new TypeError('fetch failed'); const u = new URL(url), got = answers[u.origin + u.pathname](options), [status, body] = Array.isArray(got) ? got : [200, got]; return Response.json(body, { status }); }; });
after(() => { globalThis.fetch = web; });
beforeEach(() => { o = { items: ['product_minecraft', 'game_minecraft'], named: true, approved: true, xerr: 0, refreshOk: true }; });
const code = () => ({ ...auth.begin('client', 'http://localhost:1'), code: 'good' });

test('로그인은 Microsoft의 로그인 페이지에서만 한다', () => {
  const a = auth.begin('client', 'http://localhost:1'), url = new URL(a.url), q = url.searchParams;
  assert.equal(url.origin + url.pathname, 'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize');
  assert.equal(q.get('client_id'), 'client'); assert.equal(q.get('response_type'), 'code'); assert.equal(q.get('code_challenge_method'), 'S256'); assert.ok(q.get('code_challenge') && !a.url.includes(a.verifier)); assert.equal(q.get('client_secret'), null);
});

test('우리가 시작한 로그인의 답만 받는다', () => {
  const { state } = auth.begin('client', 'http://localhost:1');
  assert.equal(auth.answer('/other?code=1', state), null); assert.equal(auth.answer('/?code=good&state=other', state), null); assert.equal(auth.answer(`/?code=good&state=${state}`, state), 'good');
  assert.throws(() => auth.answer(`/?state=${state}`, state), kind('loginFail')); assert.throws(() => auth.answer(`/?error=access_denied&state=${state}`, state), kind('closed'));
});

test('자바 에디션을 가진 계정만 통과하고, 없거나 확인하지 못하면 막는다', async () => {
  const s = await auth.finish('client', code()); assert.deepEqual([s.owned, s.profile.name, s.profile.slim], [true, 'MCHDF', true]);
  for (const [change, want] of [[{ items: [] }, 'noGame'], [{ items: [], named: false }, 'noGame'], [{ items: ['product_minecraft_bedrock'] }, 'noGame'], [{ named: false }, 'noGame'], [{ licenseDown: true }, 'loginFail']]) {
    const before = o; o = { ...o, ...change }; await assert.rejects(auth.finish('client', code()), kind(want), JSON.stringify(change)); o = before;
  }
});

test('런처가 승인되지 않았거나 Xbox를 쓸 수 없는 계정이면 까닭을 알려 준다', async () => {
  for (const [change, want] of [[{ approved: false }, 'notReady'], [{ xerr: 2148916233 }, 'noGame'], [{ xerr: 2148916238 }, 'xbox'], [{ down: true }, 'offline']]) { const before = o; o = { ...o, ...change }; await assert.rejects(auth.finish('client', code()), kind(want), want); o = before; }
  await assert.rejects(auth.finish('client', { ...code(), code: 'made-up' }), kind('loginFail'));
});

test('하루가 지났거나 소유를 확인하지 않은 로그인은 처음부터 다시 확인한다', async () => {
  const s = await auth.finish('client', code()); assert.equal(await auth.refresh('client', s), s);
  o.items = [];
  await assert.rejects(auth.refresh('client', { ...s, until: 0 }), kind('noGame')); await assert.rejects(auth.refresh('client', { ...s, owned: undefined }), kind('noGame'));
  o.refreshOk = false; await assert.rejects(auth.refresh('client', { ...s, until: 0 }), kind('expired'));
});

test('브라우저에서 돌아온 코드를 받고, 그만두거나 오래 걸리면 끝낸다', async () => {
  const visit = (q) => async (url) => { const u = new URL(url).searchParams; setTimeout(() => web(`${u.get('redirect_uri')}/?${q(u.get('state'))}`).catch(() => {})); };
  const a = await auth.askBrowser('client', { open: visit((s) => `code=good&state=${s}`) }); assert.equal(a.code, 'good'); assert.match(a.redirect, /^http:\/\/localhost:\d+$/);
  await assert.rejects(auth.askBrowser('client', { open: visit((s) => `error=access_denied&state=${s}`) }), kind('closed'));
  await assert.rejects(auth.askBrowser('client', { open: visit(() => 'code=good&state=other'), limit: 200 }), kind('closed'));
  const stop = new AbortController(); await assert.rejects(auth.askBrowser('client', { signal: stop.signal, open: async () => stop.abort(new Error('stopped')) }), /stopped/);
});
