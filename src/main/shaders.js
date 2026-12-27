import { mkdir, readFile, writeFile } from 'node:fs/promises';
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

export async function getShader(key, pack, root, { signal, onProgress } = {}) {
  const list = await readList(root), have = list[key];
  if (have && await sizeOf(join(root, 'shaderpacks', have.name)) === have.size) return have.name;
  const f = await find(pack.shaders[key], pack.minecraft, signal);
  if (!/^[^\\/:*?"<>|]+\.zip$/i.test(f.filename)) throw new Error('unsafe shader file name');
  let got = 0;
  await download({ url: f.url, sha1: f.hashes.sha1, size: f.size }, join(root, 'shaderpacks', f.filename), { signal, onBytes: (n) => { got += n; onProgress?.(Math.floor(100 * got / f.size)); } });
  list[key] = { name: f.filename, size: f.size };
  await mkdir(join(root, 'launcher'), { recursive: true }); await writeFile(join(root, LIST), JSON.stringify(list));
  return f.filename;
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
