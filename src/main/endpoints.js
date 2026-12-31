// 런처가 접속하는 주소. 로그인 서버를 다른 것으로 바꿀 수 없도록 고정해요.
export const endpoints = Object.freeze({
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
});
