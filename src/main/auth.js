import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { endpoints } from './endpoints.js';
import { HttpError, postJson, request } from './net.js';

const SCOPE = 'XboxLive.signin offline_access';

// kind는 화면에 띄울 팝업의 이름이에요.
export class AuthError extends Error { constructor(kind, message = kind) { super(message); this.kind = kind; } }

const b64 = (b) => b.toString('base64url');
export function begin(clientId, redirect) {
  const verifier = b64(randomBytes(48)), state = b64(randomBytes(16));
  const q = new URLSearchParams({ client_id: clientId, response_type: 'code', redirect_uri: redirect, response_mode: 'query', scope: SCOPE, state, prompt: 'select_account', code_challenge_method: 'S256', code_challenge: b64(createHash('sha256').update(verifier).digest()) });
  return { url: `${endpoints.msAuth}/authorize?${q}`, verifier, state, redirect };
}

// 로그인을 마치고 돌아온 주소면 코드를, 우리가 시작한 로그인의 답이 아니면 null을 돌려줘요.
export function answer(url, state) {
  const u = new URL(url, 'http://localhost'), q = u.searchParams;
  if (u.pathname !== '/' || q.get('state') !== state) return null;
  if (q.get('error') === 'access_denied') throw new AuthError('closed');
  if (q.get('error') || !q.get('code')) throw new AuthError('loginFail', q.get('error') ?? 'bad redirect');
  return q.get('code');
}

const page = (title, text) => `<!doctype html><html lang="ko"><meta charset="utf-8"><title>MCHDF 런처</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;background:#1A1420;color:#fff;font:16px/1.6 sans-serif}h1{font-size:24px;margin:0}p{color:#DDD8E4}</style><h1>${title}</h1><p>${text}</p><script>history.replaceState(null,'','/')</script></html>`;
// Microsoft 로그인은 사람이 쓰는 브라우저에서 해요. 런처는 비밀번호를 볼 수 없고, 로그인이 끝나면 이 컴퓨터 안에서만 열리는 주소로 코드만 받아요.
// open(url)로 브라우저를 열고, signal로 그만둘 수 있어요.
export async function askBrowser(clientId, { open, signal, limit = 600_000 }) {
  const server = createServer(); let end;
  const code = new Promise((ok, no) => { end = { ok, no }; }); code.catch(() => {});
  const stop = () => end.no(signal.reason), timer = setTimeout(() => end.no(new AuthError('closed', 'login took too long')), limit);
  signal?.addEventListener('abort', stop, { once: true });
  try {
    await new Promise((ok, no) => { server.once('error', no); server.listen(0, '127.0.0.1', ok); });
    const asked = begin(clientId, `http://localhost:${server.address().port}`);
    server.on('request', (req, res) => {
      const say = (status, title, text) => { res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', Connection: 'close' }); res.end(page(title, text)); };
      try {
        const got = req.method === 'GET' ? answer(req.url, asked.state) : null;
        if (!got) return say(404, '여기에는 아무것도 없어요', '런처에서 로그인을 다시 시작해 주세요');
        say(200, 'Microsoft 로그인을 마쳤어요', '이 창을 닫고 MCHDF 런처로 돌아가 주세요'); end.ok(got);
      } catch (e) { say(200, '로그인을 마치지 못했어요', '이 창을 닫고 MCHDF 런처에서 다시 시도해 주세요'); end.no(e instanceof AuthError ? e : new AuthError('loginFail', e.message)); }
    });
    signal?.throwIfAborted();
    await open(asked.url);
    return { ...asked, code: await code };
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); server.close(); }
}

const token = (form) => request(`${endpoints.msAuth}/token`, { method: 'POST', body: new URLSearchParams(form).toString(), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });

async function toMinecraft(ms) {
  const xbl = await postJson(endpoints.xbl, { Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${ms.access_token}` }, RelyingParty: 'http://auth.xboxlive.com', TokenType: 'JWT' });
  const xsts = await postJson(endpoints.xsts, { Properties: { SandboxId: 'RETAIL', UserTokens: [xbl.Token] }, RelyingParty: 'rp://api.minecraftservices.com/', TokenType: 'JWT' }).catch((e) => {
    // 2148916233: Xbox 계정이 없음, 2148916235~8: 나라나 나이 때문에 Xbox를 쓸 수 없음
    const code = e.body?.XErr;
    if (code === 2148916233) throw new AuthError('noGame', 'no Xbox account');
    if (code >= 2148916235 && code <= 2148916238) throw new AuthError('xbox', `XSTS ${code}`);
    throw e;
  });
  const { uhs } = xsts.DisplayClaims.xui[0];
  const mc = await postJson(`${endpoints.minecraft}/authentication/login_with_xbox`, { identityToken: `XBL3.0 x=${uhs};${xsts.Token}` }).catch((e) => {
    // 앱이 아직 마인크래프트 API 승인을 받지 못했을 때의 답
    if (e.status === 403) throw new AuthError('notReady', 'app is not approved');
    throw e;
  });
  // 게임을 산 계정이나 게임패스 계정인지 확인해요. 확인하지 못하면 로그인되지 않아요.
  const own = await request(`${endpoints.minecraft}/entitlements/license?requestId=${randomUUID()}`, { headers: { Authorization: `Bearer ${mc.access_token}` } });
  if (!own.items?.some((x) => x.name === 'game_minecraft' || x.name === 'product_minecraft')) throw new AuthError('noGame', 'no Minecraft: Java Edition');
  const p = await request(`${endpoints.minecraft}/minecraft/profile`, { headers: { Authorization: `Bearer ${mc.access_token}` } }).catch((e) => {
    if (e.status === 404) throw new AuthError('noGame', 'no Minecraft profile');
    throw e;
  });
  const on = (list) => list?.find((x) => x.state === 'ACTIVE');
  const skin = on(p.skins), cape = on(p.capes);
  return {
    refresh: ms.refresh_token, access: mc.access_token, until: Date.now() + (mc.expires_in - 300) * 1000, uhs, owned: true,
    profile: { id: p.id, name: p.name, skin: skin?.url ?? null, slim: skin?.variant === 'SLIM', cape: cape?.url ?? null },
  };
}

// 인터넷 문제와 로그인 문제를 나눠서 알려 줘요.
const sort = (e) => { if (e instanceof AuthError) return e; if (e instanceof HttpError) return new AuthError('loginFail', e.message); return new AuthError('offline', e.message); };

export async function finish(clientId, { code, verifier, redirect }) {
  try { return await toMinecraft(await token({ client_id: clientId, grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier, scope: SCOPE })); }
  catch (e) { throw sort(e); }
}

export async function refresh(clientId, session) {
  // 소유 확인까지 마친 로그인만 하루 동안 그대로 쓰고, 그 뒤에는 처음부터 다시 확인해요.
  if (session.access && session.owned === true && session.until > Date.now()) return session;
  let ms;
  try { ms = await token({ client_id: clientId, grant_type: 'refresh_token', refresh_token: session.refresh, scope: SCOPE }); }
  catch (e) { if (e.body?.error === 'invalid_grant') throw new AuthError('expired'); throw sort(e); }
  try { return await toMinecraft({ refresh_token: session.refresh, ...ms }); } catch (e) { throw sort(e); }
}
