import { spawn } from 'node:child_process';
import { closeSync, openSync } from 'node:fs';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { delimiter, join } from 'node:path';
import { allowed } from './install.js';

// 게임을 가진 계정인지 확인을 마친 로그인이 아니면 실행 명령을 만들지 않아요.
export function buildArgs(plan, root, { session, memory, server, clientId = '', version = '1.0.0' }) {
  if (session?.owned !== true || !session.access) throw new Error('ownership is not verified');
  const at = (p) => join(root, ...p.split('/')), l = plan.launch;
  const values = {
    auth_player_name: session.profile.name, auth_uuid: session.profile.id, auth_access_token: session.access, auth_xuid: '', clientid: clientId, user_type: 'msa',
    version_name: l.version, version_type: l.type, game_directory: root, assets_root: at('assets'), assets_index_name: l.assetIndex,
    natives_directory: at('launcher/natives'), launcher_name: 'mchdf-launcher', launcher_version: version, classpath: l.classpath.map(at).join(delimiter), classpath_separator: delimiter, library_directory: at('libraries'),
    quickPlayPath: at('launcher/quickplay.json'), quickPlayMultiplayer: server ? `${server.host}:${server.port}` : '',
  };
  const features = { is_quick_play_multiplayer: !!server };
  const fill = (list) => list.flatMap((a) => (typeof a === 'string' ? a : allowed(a.rules, { features }) ? a.value : [])).map((a) => a.replace(/\$\{(\w+)\}/g, (all, k) => values[k] ?? all));
  return [`-Xmx${memory}G`, ...fill(l.jvm), l.mainClass, ...fill(l.game)];
}

// 처음 켤 때 한국어로 시작하고, 전체 화면 설정은 켤 때마다 맞춰요. 나머지 게임 설정은 그대로 둬요.
export async function writeOptions(root, { full }) {
  const file = join(root, 'options.txt'), old = await readFile(file, 'utf8').catch(() => null);
  const line = `fullscreen:${full}`;
  const text = old === null ? `lang:ko_kr\n${line}\n` : /^fullscreen:.*$/m.test(old) ? old.replace(/^fullscreen:.*$/m, line) : `${old.replace(/\n?$/, '\n')}${line}\n`;
  if (text !== old) await writeFile(file, text);
}

// 멀티플레이 목록에 서버를 미리 넣어 둬요. 목록 파일이 이미 있으면 건드리지 않아요.
export async function writeServers(root, { name, host, port }) {
  const s = (t) => { const b = Buffer.from(t), n = Buffer.alloc(2); n.writeUInt16BE(b.length); return Buffer.concat([n, b]); };
  const field = (k, v) => Buffer.concat([Buffer.from([8]), s(k), s(v)]);
  const nbt = Buffer.concat([Buffer.from([10]), s(''), Buffer.from([9]), s('servers'), Buffer.from([10, 0, 0, 0, 1]), field('name', name), field('ip', port === 25565 ? host : `${host}:${port}`), Buffer.from([0, 0])]);
  await writeFile(join(root, 'servers.dat'), nbt, { flag: 'wx' }).catch((e) => { if (e.code !== 'EEXIST') throw e; });
}

export async function start(plan, root, options) {
  const args = buildArgs(plan, root, options);
  await mkdir(join(root, 'launcher/natives'), { recursive: true });
  await writeOptions(root, options); await writeServers(root, options.list);
  const file = join(root, 'launcher/game.log'), log = openSync(file, 'w');
  try {
    // 런처를 꺼도 게임은 계속되도록 따로 띄워요.
    const child = spawn(join(root, ...plan.java.split('/')), args, { cwd: root, detached: true, stdio: ['ignore', log, log], windowsHide: true });
    await new Promise((ok, no) => { child.once('spawn', ok); child.once('error', no); });
    child.unref();
    return { child, log: file, at: Date.now() };
  } finally { closeSync(log); }
}

// 게임 창이 뜰 때쯤 남는 기록을 기다려요. 못 찾아도 30초 뒤에는 뜬 것으로 봐요.
export async function waitForWindow({ child, log }, limit = 30_000) {
  const until = Date.now() + limit;
  while (Date.now() < until && child.exitCode === null && child.signalCode === null) {
    if (/Backend library|OpenGL|LWJGL version/i.test(await readFile(log, 'utf8').catch(() => ''))) break;
    await new Promise((r) => setTimeout(r, 400));
  }
}

export async function errorLog(root, since, secrets = []) {
  const dir = join(root, 'crash-reports'); let best = null;
  for (const f of await readdir(dir).catch(() => [])) { const t = (await stat(join(dir, f))).mtimeMs; if (t >= since && t > (best?.t ?? 0)) best = { t, path: join(dir, f) }; }
  let text = '';
  for (const p of [best?.path, join(root, 'logs/latest.log'), join(root, 'launcher/game.log')]) if (p && !text) text = await readFile(p, 'utf8').catch(() => '');
  for (const s of secrets) if (s) text = text.replaceAll(s, '(가림)');
  return text.slice(-100_000);
}
