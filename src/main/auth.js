import { createHash, randomBytes } from 'node:crypto';
import { endpoints } from './endpoints.js';
import { HttpError, postJson, request } from './net.js';

export const REDIRECT = 'http://localhost';
const SCOPE = 'XboxLive.signin offline_access';

// kind는 화면에 띄울 팝업의 이름이에요.
export class AuthError extends Error { constructor(kind, message = kind) { super(message); this.kind = kind; } }

const b64 = (b) => b.toString('base64url');
export function begin(clientId) {
  const verifier = b64(randomBytes(48)), state = b64(randomBytes(16));
  const q = new URLSearchParams({ client_id: clientId, response_type: 'code', redirect_uri: REDIRECT, response_mode: 'query', scope: SCOPE, state, prompt: 'select_account', code_challenge_method: 'S256', code_challenge: b64(createHash('sha256').update(verifier).digest()) });
  return { url: `${endpoints.msAuth}/authorize?${q}`, verifier, state };
}

const isRedirect = (url) => { const u = URL.parse(url); return u?.protocol === 'http:' && u.hostname === 'localhost' && u.pathname === '/'; };
// 로그인을 마치고 돌아온 주소면 코드를, 아직이면 null을 돌려줘요.
export function answer(url, state) {
  if (!isRedirect(url)) return null;
  const q = new URL(url).searchParams;
  if (q.get('error') === 'access_denied') throw new AuthError('closed');
  if (q.get('error') || q.get('state') !== state || !q.get('code')) throw new AuthError('loginFail', q.get('error') ?? 'bad redirect');
  return q.get('code');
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
  const p = await request(`${endpoints.minecraft}/minecraft/profile`, { headers: { Authorization: `Bearer ${mc.access_token}` } }).catch((e) => {
    if (e.status === 404) throw new AuthError('noGame', 'no Minecraft profile');
    throw e;
  });
  const on = (list) => list?.find((x) => x.state === 'ACTIVE');
  const skin = on(p.skins), cape = on(p.capes);
  return {
    refresh: ms.refresh_token, access: mc.access_token, until: Date.now() + (mc.expires_in - 300) * 1000, uhs,
    profile: { id: p.id, name: p.name, skin: skin?.url ?? null, slim: skin?.variant === 'SLIM', cape: cape?.url ?? null },
  };
}

// 인터넷 문제와 로그인 문제를 나눠서 알려 줘요.
const sort = (e) => { if (e instanceof AuthError) return e; if (e instanceof HttpError) return new AuthError('loginFail', e.message); return new AuthError('offline', e.message); };

export async function finish(clientId, code, verifier) {
  try { return await toMinecraft(await token({ client_id: clientId, grant_type: 'authorization_code', code, redirect_uri: REDIRECT, code_verifier: verifier, scope: SCOPE })); }
  catch (e) { throw sort(e); }
}

export async function refresh(clientId, session) {
  if (session.access && session.until > Date.now()) return session;
  let ms;
  try { ms = await token({ client_id: clientId, grant_type: 'refresh_token', refresh_token: session.refresh, scope: SCOPE }); }
  catch (e) { if (e.body?.error === 'invalid_grant') throw new AuthError('expired'); throw sort(e); }
  try { return await toMinecraft({ refresh_token: session.refresh, ...ms }); } catch (e) { throw sort(e); }
}
