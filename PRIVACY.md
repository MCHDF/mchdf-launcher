# MCHDF 런처 개인정보 처리 방침

[English version](#mchdf-launcher-privacy-statement)

> **NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.**
> 공식 MINECRAFT 제품이 아닙니다. MOJANG 또는 MICROSOFT에 의해 승인되지 않았거나 관련되지 않았습니다.

MCHDF 런처는 마인크래프트 서버 `play.mchdf.moe`를 운영하는 MCHDF가 만들고 배포해요. 이 문서는 2026년 12월 31일에 썼고, 런처 1.3.1부터 적용돼요. 궁금한 점은 [admin@mchdf.moe](mailto:admin@mchdf.moe)로 물어봐 주세요.

- 런처가 저장하는 정보는 모두 이 컴퓨터에만 있고, 계정 정보를 MCHDF에게 보내지 않아요.
- 로그인은 브라우저의 Microsoft 페이지에서 해서, 런처는 비밀번호를 볼 수 없어요.
- 이용 기록을 모으는 분석 도구, 광고, 런처 전용 서버가 없어요.

## 어떤 정보를 다루나요

로그인하면 Microsoft, Xbox, 마인크래프트에서 아래 정보를 받아요. 로그인, 게임 소유 확인, 캐릭터 표시, 게임 실행에만 써요.

- **로그인 토큰**: 비밀번호 대신 쓰는 열쇠예요. 로그인을 유지하는 Microsoft 토큰과 게임에 쓰는 마인크래프트 토큰만 저장하고, 로그인하는 중간에 받는 다른 토큰은 저장하지 않아요.
- **게임 소유 여부**: 계정에 있는 마인크래프트 제품의 이름을 보고, 확인을 마쳤다는 결과만 저장해요.
- **마인크래프트 프로필**: 닉네임, 고유 번호(UUID), 스킨과 망토예요.

Microsoft에 요청하는 권한은 Xbox 로그인(`XboxLive.signin`)과 로그인 유지(`offline_access`) 두 가지뿐이에요. 이메일 주소, 실제 이름, 친구 목록, 결제 정보는 요청하지 않아요.

로그인하지 않아도 서버 상태를 보여 주려고, 게임 서버에서 접속 인원과 접속자의 닉네임, UUID를 받아요. 접속자의 닉네임은 화면에만 보여 주고 저장하지 않아요.

## 어디에 저장하나요

런처의 정보는 `%APPDATA%\mchdf-launcher` 폴더에 있어요.

| 파일 | 들어 있는 것 | 지워지는 때 |
| --- | --- | --- |
| `account.bin` | 로그인 토큰, Xbox 사용자 확인값, 닉네임, UUID, 스킨과 망토 주소, 게임 소유 확인 결과. 암호화해서 저장해요 | 로그아웃할 때. 게임을 시작할 때 로그인이 만료됐거나 게임이 없는 계정으로 나와도 지워요 |
| `settings.json` | 메모리, 화면, 셰이더 설정과 게임 폴더의 위치 | 직접 지울 때 |
| `faces.json` | 접속자의 UUID, 스킨 주소, 얼굴 그림, 받은 때 | 30일이 지난 것은 다음에 새 얼굴을 받을 때 |
| `pack.json`, `server-version.json` | 공개된 서버 설정의 사본과 서버의 게임 버전. 개인정보는 없어요 | 직접 지울 때 |
| `update` 폴더 | 새 런처의 설치 파일 | 다음에 런처를 켤 때 |
| 나머지 파일과 폴더 | 런처 화면을 그리는 브라우저 엔진(Chromium)이 스스로 만드는 설정과 캐시 | 직접 지울 때 |

게임 폴더는 처음에 `%APPDATA%\.mchdf`이고, 설정에서 옮길 수 있어요. 여기에는 게임, Java, 모드, 셰이더와 함께 게임이 만드는 월드, 스크린샷, 설정, 기록이 들어 있어요. `logs`, `crash-reports` 폴더와 `launcher\game.log`의 기록에는 닉네임, 게임 채팅, 윈도우 사용자 이름이 든 폴더 경로가 있을 수 있어요.

## 어떻게 지키나요

- `account.bin`은 윈도우 계정으로 암호화해요(DPAPI). 이 컴퓨터를 쓰는 다른 윈도우 사용자는 풀 수 없어요. 다만 같은 윈도우 계정에서 실행되는 다른 프로그램까지 막아 주지는 못해요.
- 암호화할 수 없는 컴퓨터에서는 로그인 정보를 저장하지 않고, 런처를 켤 때마다 다시 로그인해요.
- 로그인을 마친 뒤의 코드는 이 컴퓨터 안에서만 열리는 주소로 받고, 런처가 시작한 로그인인지 확인해요.
- 웹 서버와는 HTTPS로 주고받아요.

## 어디에 무엇을 보내나요

런처가 접속하는 웹 서버는 이 컴퓨터의 IP 주소, 런처의 이름과 버전(`MCHDF/mchdf-launcher/<버전>`), 언어 설정을 볼 수 있어요. 쿠키는 저장하지도 보내지도 않아요.

| 어디 | 언제, 왜 | 보내는 것 |
| --- | --- | --- |
| `login.microsoftonline.com` | 로그인할 때. 확인한 지 하루쯤 지났으면 게임을 시작할 때 한 번 더 | 런처의 앱 ID, 로그인 코드나 저장해 둔 토큰 |
| `user.auth.xboxlive.com`, `xsts.auth.xboxlive.com` | 같은 때, Xbox 로그인 | 앞 단계에서 받은 토큰 |
| `api.minecraftservices.com` | 같은 때, 마인크래프트 로그인과 게임 소유, 프로필 확인 | 앞 단계에서 받은 토큰 |
| `sessionserver.mojang.com` | 서버 상태를 확인할 때, 하루 안에 찾아본 적이 없는 접속자의 스킨을 찾으려고 | 그 접속자의 UUID |
| `textures.minecraft.net` | 내 캐릭터와 접속자의 얼굴을 보여 줄 때 | 그림의 주소 |
| `piston-meta.mojang.com`, `piston-data.mojang.com`, `libraries.minecraft.net`, `resources.download.minecraft.net` | 로그인한 다음 게임과 Java를 받거나 업데이트할 때 | 받을 파일의 주소 |
| `meta.fabricmc.net`, `maven.fabricmc.net` | 같은 때, Fabric을 받으려고 | 게임 버전, 받을 파일의 주소 |
| `api.modrinth.com`, `cdn.modrinth.com` | 모드와 셰이더를 받거나 새 버전을 찾을 때 | 모드와 셰이더의 이름, 게임 버전 |
| `raw.githubusercontent.com`, `api.github.com` | 런처를 켤 때, 서버 설정과 새 런처가 있는지 확인하려고 | 받을 파일의 주소 |
| `github.com`, `release-assets.githubusercontent.com` | 런처 업데이트를 눌렀을 때, 설치 파일을 받으려고 | 받을 파일의 주소 |
| `play.mchdf.moe` (MCHDF 게임 서버) | 런처를 켤 때와 그 뒤 30초마다 서버 상태를 확인하려고. 창을 최소화하면 쉬고, 새로고침이나 게임 시작을 누르면 바로 확인해요 | 서버 주소와 포트. 닉네임이나 계정 정보는 없지만, 서버에는 IP 주소가 보여요 |

약관이나 구매 페이지 같은 링크는 누를 때만 브라우저로 열려요. 문의 메일을 보내면 MCHDF가 보낸 사람의 메일 주소와 내용을 받아요. 이 밖에 런처가 정보를 보내는 곳은 없어요.

받은 정보를 각 서비스가 어떻게 다루는지는 그 서비스의 방침에 나와 있어요: [Microsoft](https://www.microsoft.com/ko-kr/privacy/privacystatement), [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement), [Modrinth](https://modrinth.com/legal/privacy).

## 게임을 켠 다음

런처는 닉네임, UUID, 마인크래프트 토큰을 이 컴퓨터에서 실행되는 게임에 넘겨요. 게임으로 서버에 접속하면, 다른 마인크래프트 서버와 마찬가지로 서버가 닉네임, UUID, IP 주소를 알게 돼요.

이 문서는 런처만 다뤄요. 게임 서버가 남기는 기록과 마인크래프트, 모드, 셰이더가 스스로 하는 통신은 여기에 들어 있지 않아요.

## 내가 정할 수 있는 것

- **로그인하지 않기**: 로그인하지 않아도 서버 상태와 접속자를 보고 셰이더를 고를 수 있어요. 게임을 받거나 켜려면 로그인해야 해요.
- **로그아웃**: 왼쪽 위의 닉네임을 누르고 로그아웃을 고르면 `account.bin`을 지워요.
- **Microsoft 계정과의 연결 끊기**: 로그아웃해도 Microsoft 계정에 준 권한은 남아 있어요. [Microsoft 계정의 앱 권한 페이지](https://account.live.com/consent/Manage)에서 MCHDF Launcher의 권한을 지워 주세요.
- **저장된 정보 보기**: 탐색기의 주소창에 `%APPDATA%\mchdf-launcher`를 넣으면 폴더가 열려요. 이름이 `.json`으로 끝나는 파일은 메모장으로 볼 수 있어요.
- **모두 지우기**: 런처를 제거해도 두 폴더는 남아요. 런처를 끈 다음 `%APPDATA%\mchdf-launcher`와 게임 폴더를 지워 주세요. 게임 폴더에는 월드와 스크린샷도 있으니, 필요한 것은 먼저 다른 곳에 옮겨 두세요.
- **오류 기록**: 게임이 갑자기 꺼졌을 때 "오류 기록 복사"를 누르면 클립보드에 복사만 하고 어디에도 보내지 않아요. 로그인 토큰은 가려요. 닉네임이나 채팅은 남아 있을 수 있으니, 다른 사람에게 보내기 전에 한 번 읽어 보세요.

## 이 문서가 바뀌면

바뀐 내용은 [이 문서의 변경 기록](https://github.com/MCHDF/mchdf-launcher/commits/main/PRIVACY.md)에서 볼 수 있어요.

---

# MCHDF Launcher Privacy Statement

[한국어](#mchdf-런처-개인정보-처리-방침)

> **NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.**

MCHDF Launcher is made and published by MCHDF, which runs the Minecraft server `play.mchdf.moe`. This statement was written on December 31, 2026 and applies to version 1.3.1 and later. Questions: [admin@mchdf.moe](mailto:admin@mchdf.moe)

- Everything the launcher stores stays on the player's computer. It does not send account information to MCHDF.
- Players sign in on Microsoft's own page in their browser, so the launcher never sees a password.
- There are no analytics, no advertising and no server that belongs to the launcher.

## What information the launcher handles

When a player signs in, the launcher receives the information below from Microsoft, Xbox and Minecraft. It is used only to sign in, verify game ownership, show the player's character and start the game.

- **Sign-in tokens**, used in place of a password. The launcher stores only the Microsoft token that keeps the player signed in and the Minecraft token the game needs. Other tokens received during sign-in are not stored.
- **Game ownership**. The launcher checks the names of the Minecraft products on the account and stores only the fact that the check passed.
- **Minecraft profile**: player name, unique ID (UUID), skin and cape.

It asks Microsoft for only two permissions: signing in to Xbox (`XboxLive.signin`) and staying signed in (`offline_access`). It does not ask for an email address, real name, friends list or payment information.

To show the server status, with or without sign-in, the launcher receives the number of online players and their names and UUIDs from the game server. Those names are shown on screen and not stored.

## Where it is stored

The launcher's own data is in the folder `%APPDATA%\mchdf-launcher`.

| File | Contents | Deleted |
| --- | --- | --- |
| `account.bin` | Sign-in tokens, Xbox user hash, player name, UUID, skin and cape addresses, and the result of the ownership check. Encrypted | On sign-out. Also when the game is started and the sign-in has expired or the account turns out not to own the game |
| `settings.json` | Memory, display and shader settings, and the location of the game folder | When the player deletes it |
| `faces.json` | UUIDs of online players, the addresses of their skins, small face pictures and when they were fetched | Entries older than 30 days are removed the next time a new face is fetched |
| `pack.json`, `server-version.json` | A copy of the public server settings and the server's game version. No personal information | When the player deletes them |
| `update` folder | The installer of a new launcher version | The next time the launcher starts |
| Other files and folders | Settings and caches created by the built-in browser engine (Chromium) | When the player deletes them |

The game folder is `%APPDATA%\.mchdf` unless the player moves it in the settings. It holds the game, Java, mods and shaders, and the worlds, screenshots, settings and logs the game creates. The logs in `logs`, `crash-reports` and `launcher\game.log` can contain the player's name, in-game chat and folder paths that include the Windows user name.

## How it is protected

- `account.bin` is encrypted with the player's Windows account (DPAPI). Other Windows users of the same computer cannot decrypt it. This does not protect it from other programs running under the same Windows account.
- If encryption is not available, the launcher does not save the sign-in at all, and the player signs in again each time the launcher starts.
- The code that completes a sign-in is received on an address reachable only from the same computer, and the launcher checks that it belongs to a sign-in it started.
- Web servers are contacted over HTTPS.

## What is sent, and where

Every web server the launcher contacts can see the computer's IP address, the launcher's name and version (`MCHDF/mchdf-launcher/<version>`) and its language setting. The launcher neither stores nor sends cookies.

| Where | When and why | What is sent |
| --- | --- | --- |
| `login.microsoftonline.com` | At sign-in, and again when the game is started about a day or more after the last check | The launcher's application ID, and the sign-in code or the stored token |
| `user.auth.xboxlive.com`, `xsts.auth.xboxlive.com` | At the same time, to sign in to Xbox | The token from the previous step |
| `api.minecraftservices.com` | At the same time, to sign in to Minecraft and check ownership and profile | The token from the previous step |
| `sessionserver.mojang.com` | When the server status is checked, to look up the skins of online players not looked up within a day | Those players' UUIDs |
| `textures.minecraft.net` | To show the player's character and the faces of online players | The address of the image |
| `piston-meta.mojang.com`, `piston-data.mojang.com`, `libraries.minecraft.net`, `resources.download.minecraft.net` | After sign-in, to install or update the game and Java | The addresses of the files |
| `meta.fabricmc.net`, `maven.fabricmc.net` | At the same time, to install Fabric | The game version and the addresses of the files |
| `api.modrinth.com`, `cdn.modrinth.com` | To install mods and shaders or look for new versions | The names of the mods and shaders, and the game version |
| `raw.githubusercontent.com`, `api.github.com` | When the launcher starts, to read the server settings and look for a new launcher version | The address of the file |
| `github.com`, `release-assets.githubusercontent.com` | When the player chooses to update the launcher, to download the installer | The address of the file |
| `play.mchdf.moe` (the MCHDF game server) | When the launcher starts and every 30 seconds after that, to check the server status. It pauses while the window is minimized, and also runs when the player presses refresh or starts the game | The server's address and port. No player name or account information, but the server can see the IP address |

Links such as the terms of use or the page to buy the game open in the browser only when clicked. If a player writes to the contact address, MCHDF receives their email address and message. The launcher does not send information anywhere else.

How each service handles what it receives is described in its own policy: [Microsoft](https://www.microsoft.com/en-us/privacy/privacystatement), [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement), [Modrinth](https://modrinth.com/legal/privacy).

## Once the game is running

The launcher passes the player's name, UUID and Minecraft token to the game running on the same computer. When the game joins a server, that server learns the player's name, UUID and IP address, as every Minecraft server does.

This statement covers the launcher only. It does not cover records kept by the game server, or connections made by Minecraft itself, mods or shaders.

## Choices and controls

- **Not signing in**: the server status, the list of online players and the shader choice work without signing in. Downloading or starting the game requires it.
- **Signing out**: click the player name at the top left and choose 로그아웃 (Sign out). This deletes `account.bin`.
- **Removing the launcher from the Microsoft account**: signing out does not remove the permission given in the Microsoft account. Remove MCHDF Launcher on the [app permissions page of the Microsoft account](https://account.live.com/consent/Manage).
- **Seeing what is stored**: enter `%APPDATA%\mchdf-launcher` in the address bar of File Explorer. Files ending in `.json` open in Notepad.
- **Deleting everything**: uninstalling the launcher leaves both folders in place. Close the launcher, then delete `%APPDATA%\mchdf-launcher` and the game folder. The game folder also contains worlds and screenshots, so move anything worth keeping first.
- **Error logs**: when the game crashes, the button 오류 기록 복사 (Copy error log) only copies the log to the clipboard and sends nothing. Sign-in tokens are hidden. The player's name or chat may remain, so read the log before giving it to anyone.

## Changes to this statement

Changes are listed in the [history of this file](https://github.com/MCHDF/mchdf-launcher/commits/main/PRIVACY.md).
