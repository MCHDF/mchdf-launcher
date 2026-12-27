// 런처가 접속하는 주소. 테스트에서는 set()으로 가짜 서버를 가리키게 해요.
export const endpoints = {
  pack: 'https://raw.githubusercontent.com/MCHDF/mchdf-launcher/main/pack.json',
  msAuth: 'https://login.microsoftonline.com/consumers/oauth2/v2.0',
  xbl: 'https://user.auth.xboxlive.com/user/authenticate',
  xsts: 'https://xsts.auth.xboxlive.com/xsts/authorize',
  minecraft: 'https://api.minecraftservices.com',
  sessions: 'https://sessionserver.mojang.com',
  versions: 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json',
  java: 'https://piston-meta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json',
  assets: 'https://resources.download.minecraft.net',
  fabric: 'https://meta.fabricmc.net/v2',
  modrinth: 'https://api.modrinth.com/v2',
  release: 'https://api.github.com/repos/MCHDF/mchdf-launcher/releases/latest',
};
export const set = (other) => Object.assign(endpoints, other);
