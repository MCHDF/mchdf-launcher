import { access, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { endpoints } from './endpoints.js';
import { download, getJson, sizeOf } from './net.js';

const LIST = 'launcher/shaders.json';
const readList = (root) => readFile(join(root, LIST), 'utf8').then(JSON.parse).catch(() => ({}));

async function find({ project, file }, game, signal) {
  const all = await getJson(`${endpoints.modrinth}/project/${project}/version`, { signal });
  // 이 게임 버전용으로 올라온 것을 먼저 찾고, 없으면 가장 새 버전을 써요. 셰이더는 대개 버전이 달라도 돌아가요.
  for (const list of [all.filter((v) => v.game_versions.includes(game)), all]) for (const v of list) {
    const hit = file ? v.files.find((f) => f.filename.toLowerCase().includes(file)) : v.files.find((f) => f.primary) ?? v.files[0];
    if (hit) return hit;
  }
  throw new Error(`no shader file: ${project}`);
}

async function fetchShader(key, f, root, { signal, onProgress } = {}) {
  if (!/^[^\\/:*?"<>|]+\.zip$/i.test(f.filename)) throw new Error('unsafe shader file name');
  let got = 0;
  await download({ url: f.url, sha1: f.hashes.sha1, size: f.size }, join(root, 'shaderpacks', f.filename), { signal, onBytes: (n) => { got += n; onProgress?.(Math.floor(100 * got / f.size)); } });
  const list = await readList(root); list[key] = { name: f.filename, size: f.size, sha1: f.hashes.sha1 };
  await mkdir(join(root, 'launcher'), { recursive: true }); await writeFile(join(root, LIST), JSON.stringify(list));
  return f.filename;
}
const here = async (root, have) => !!have && await sizeOf(join(root, 'shaderpacks', have.name)) === have.size;

export async function getShader(key, pack, root, options = {}) {
  const have = (await readList(root))[key];
  return await here(root, have) ? have.name : fetchShader(key, await find(pack.shaders[key], pack.minecraft, options.signal), root, options);
}

// 받아 둔 셰이더마다 새 버전이나 바뀐 게임 버전용이 나왔는지 찾아서 바꿔요. 게임에서 고친 셰이더 설정은 새 파일로 옮겨요.
export async function updateShaders(pack, root, { signal } = {}) {
  const done = [];
  for (const [key, have] of Object.entries(await readList(root))) {
    if (!pack.shaders[key] || !(await here(root, have))) continue;
    try {
      const f = await find(pack.shaders[key], pack.minecraft, signal);
      if (f.hashes.sha1 === have.sha1) continue;
      const name = await fetchShader(key, f, root, { signal }), at = (n) => join(root, 'shaderpacks', n); done.push(key);
      if (name === have.name) continue;
      if (!(await access(at(name + '.txt')).then(() => true, () => false))) await rename(at(have.name + '.txt'), at(name + '.txt')).catch(() => {});
      await rm(at(have.name), { force: true });
    } catch (e) { if (signal?.aborted) throw e; console.error('shader update:', key, e.message); }
  }
  return done;
}

// Iris가 읽는 설정 파일. 셰이더와 켜짐 여부만 바꾸고 나머지 줄은 그대로 둬요.
export async function useShader(root, name) {
  const file = join(root, 'config/iris.properties'), old = await readFile(file, 'utf8').catch(() => '');
  const lines = old.split(/\r?\n/).filter((l) => l && !/^\s*(shaderPack|enableShaders)\s*=/.test(l));
  const escaped = name && name.replace(/[\\:=#!]/g, '\\$&').replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  if (name) lines.push(`shaderPack=${escaped}`);
  lines.push(`enableShaders=${!!name}`);
  await mkdir(join(root, 'config'), { recursive: true }); await writeFile(file, lines.join('\n') + '\n');
}
