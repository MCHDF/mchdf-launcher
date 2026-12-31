# 변경 기록 (Changelog)

> **NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.**
> 공식 MINECRAFT 제품이 아닙니다. MOJANG 또는 MICROSOFT에 의해 승인되지 않았거나 관련되지 않았습니다.

버전마다 달라진 점이에요. 날짜는 한국 시간이고, 한국어 다음에 같은 내용이 영어로 있어요.
What changed in each version. Dates are in Korean time (UTC+9). The English list follows the Korean one.

## 1.3.1 (2026-12-31)

- 왼쪽 아래에 물음표 버튼을 넣었어요. 누르면 런처 소개, 만든 곳과 문의 이메일, 라이선스, 공식 제품이 아니라는 안내가 나와요. 이용 약관, 개인정보 처리 방침, 오픈소스 고지, 소스 코드도 여기서 열 수 있어요.
- 공식 제품이 아니라는 안내를 모든 화면 아래에 두지 않고 이 팝업으로 옮겼어요. 로그인할 때 나오는 안내에도 공식 제품이 아니라는 말은 그대로 있어요. 설정 아래에는 런처 버전만 남겼어요.
- 아이콘을 M자 모양의 고양이 도트 그림으로 바꿨어요. 프로그램, 바로가기, 작업 표시줄, 설치 파일, 런처 정보 팝업에 모두 이 아이콘이 나와요.
- 팝업의 바깥을 누른 다음에는 Esc로 닫히지 않던 문제를 고쳤어요.
- 런처가 쓰지 않는 맞춤법 사전을 브라우저 엔진이 Google에서 받지 않게 했어요. 1.3.0까지는 런처를 처음 켤 때 받을 수 있었어요.
- 개인정보 처리 방침에 빠져 있던, 설치 파일을 받는 서버(`release-assets.githubusercontent.com`)를 적고, 이용 약관의 문장 몇 개를 더 분명하게 고쳤어요.
- 소스 코드의 라이선스를 MIT에서 Apache License 2.0으로 바꾸고, 이용 약관도 여기에 맞췄어요. 1.3.0으로 공개한 코드에는 MIT 라이선스가 그대로 적용돼요.

**English**

- Added a question mark button at the bottom left. It opens a popup with a description of the launcher, the publisher and contact email, the license and the notice that this is not an official product. The terms of use, privacy statement, third-party notices and source code can be opened from there.
- The notice moved from the bottom of every screen to this popup. The message shown at sign-in still says that this is not an official product. The bottom of the settings screen now shows only the launcher version.
- New icon: a pixel-art cat in the shape of the letter M. The program, shortcuts, taskbar, installer and popup all show it.
- Fixed a bug where Esc did not close a popup after a click outside it.
- The browser engine inside the launcher no longer downloads a spelling dictionary, which the launcher never used, from Google. Up to 1.3.0 this could happen the first time the launcher was started.
- The privacy statement now lists a server that was missing from it (`release-assets.githubusercontent.com`, where the installer is downloaded from), and a few sentences in the terms of use are clearer.
- The license of the source code changed from MIT to the Apache License 2.0, and the terms of use were updated to match. The code published as 1.3.0 stays available under MIT.

## 1.3.0 (2026-12-31)

- 앱에 남아 있던 테스트용 함수를 없앴어요. 1.2.0까지는 로그인 서버 주소를 가짜 서버로 바꾸는 함수가 설치 파일에도 들어 있었고, 이것을 쓰면 진짜 계정 없이도 로그인과 소유 확인을 통과할 수 있었어요. 설치한 런처의 화면이나 옵션으로는 쓸 수 없던 함수예요. 이제 함수가 없고 로그인 서버 주소는 고정이에요.
- 게임을 가진 계정으로 확인되지 않으면 게임 실행 명령을 만들지 않아요.
- 로그인하지 않으면 설치된 게임을 업데이트하거나 검사하지 않아요. 1.2.0까지는 게임이 이미 설치돼 있으면 로그아웃한 상태에서도 게임 파일을 다시 받을 수 있었어요.
- GitHub의 자동 검사가 계정 없이 진짜 게임 파일을 받지 않아요. 1.2.0까지는 파일이 온전한지 보려고 푸시할 때마다 받았어요. 이제 Mojang의 공개된 버전 목록만 읽고, 모드, 셰이더, Fabric 파일만 받아요.
- 로그인부터 게임 실행까지 가짜 서버와 가짜 게임 파일로 흉내 내던 자동 테스트를 없앴어요. 이제 앱 테스트는 로그인하지 않은 런처가 게임을 받거나 켜지 못하는지 확인해요.
- 모든 화면에 공식 제품이 아니라는 안내를 넣었어요. 설정에서 만든 곳, 문의 이메일, 이용 약관, 개인정보 처리 방침을 볼 수 있어요.
- 접속한 웹 서버의 쿠키를 저장하거나 보내지 않아요. 스킨 그림을 받을 때도 런처의 이름을 밝혀요.
- 접속자의 얼굴을 받지 못했을 때 보이는 그림을 회색 물음표로 바꿨어요. 전에는 게임의 기본 캐릭터를 닮은 얼굴이었어요.
- 저장소에 라이선스, 이용 약관, 개인정보 처리 방침, 포함된 글꼴과 라이브러리의 라이선스 고지, 보안 문제 신고 방법, 변경 기록을 넣었어요.

**English**

- Removed a test-only function that was still in the app. Up to 1.2.0 the installer contained a function that replaced the sign-in server addresses with a mock server, which made it possible to pass sign-in and the ownership check without a real account. No screen or option of the installed launcher could reach it. The function is gone and the sign-in addresses are fixed.
- The launcher does not build a launch command unless the account has been verified to own the game.
- Without a signed-in account, the launcher does not update or check an installed game. Up to 1.2.0 it could download game files again while signed out if the game was already installed.
- The automated checks on GitHub no longer download the real game files without an account. Up to 1.2.0 they did so on every push to check that the files were intact. They now read only Mojang's public version lists and download only mods, shaders and Fabric files.
- Removed the automated test that imitated everything from sign-in to starting the game with a mock server and a fake game file. The app test now checks that a launcher without a signed-in account cannot download or start the game.
- Every screen shows that this is not an official product. The settings show the publisher, a contact email address, the terms of use and the privacy statement.
- The launcher no longer stores or sends cookies of the web servers it contacts. It also identifies itself by name when it downloads skin images.
- The picture shown when an online player's face is not available is now a grey question mark. It used to be a face that resembled the game's default character.
- The repository now has a license, terms of use, a privacy statement, license notices for the bundled fonts and libraries, a security policy and this changelog.

## 1.2.0 (2026-12-30)

- Microsoft 로그인을 사람이 쓰는 브라우저에서 해요. 1.1.0까지는 런처가 띄운 창 안에서 로그인했어요. 이제 런처에는 로그인 화면이 없어서 비밀번호를 볼 수 없어요.
- 마인크래프트 자바 에디션을 가진 계정인지 마인크래프트 서비스의 라이선스 정보로 확인해요. 1.1.0까지는 게임 프로필이 있는지만 봤어요. 확인하지 못하면 로그인되지 않아요.
- 로그인 없이 진짜 게임을 켜던 개발용 검사를 없앴어요. 1.1.0까지는 GitHub의 자동 검사가 푸시할 때마다 지어낸 로컬 프로필(`Smoke`)로 진짜 게임을 첫 화면까지 켰어요. 이 검사는 설치 파일에는 들어 있지 않았어요.
- 소스 코드로 실행할 때 환경 변수 `MCHDF_TEST`로 로그인 서버 주소를 바꿀 수 있던 기능을 없앴어요. 설치한 런처에서는 동작하지 않던 기능이에요. 주소를 바꾸는 함수 자체는 1.3.0에서 없앴어요.
- 다른 서버에 접속할 때 `minecraft-launcher/1.0` 대신 이 런처의 이름(`MCHDF/mchdf-launcher`)을 밝혀요.
- 공식 제품이 아니라는 안내를 README 맨 위, 런처의 설정, 로그인 안내에 넣었어요. 1.1.0까지는 README 맨 아래에만 있었어요. README에 영어 설명도 넣었어요.

**English**

- Microsoft sign-in happens in the player's own browser. Up to 1.1.0 it happened in a window opened by the launcher. The launcher no longer has a sign-in screen and cannot see the password.
- The launcher checks the license information of Minecraft services to verify that the account owns Minecraft: Java Edition. Up to 1.1.0 it only checked that a game profile existed. If ownership cannot be verified, sign-in fails.
- Removed the development check that started the real game without signing in. Up to 1.1.0 the automated checks on GitHub started the real game up to its first screen on every push, with a made-up local profile (`Smoke`). This check was never part of the installer.
- Removed the `MCHDF_TEST` environment variable, which could replace the sign-in server addresses when running from source. It did not work in the installed launcher. The function that replaces the addresses was removed in 1.3.0.
- The launcher identifies itself to other servers by its own name (`MCHDF/mchdf-launcher`) instead of `minecraft-launcher/1.0`.
- The notice that this is not an official product is at the top of the README, in the settings and in the sign-in message. Up to 1.1.0 it was only at the bottom of the README. The README also has an English description.

## 1.1.0 (2026-12-27)

- 접속 인원을 누르면 접속한 사람의 얼굴과 닉네임을 볼 수 있어요. 얼굴은 Mojang에서 받은 스킨으로 그리고, 한 번 받으면 하루 동안 다시 묻지 않아요.
- 접속 인원을 바로 새로고침하는 버튼을 넣었어요.
- 로그인하기 전에는 물음표가 그려진 회색 캐릭터를 보여 줘요.

**English**

- Clicking the player count shows the faces and names of the players online. Faces are drawn from skins downloaded from Mojang, and a downloaded face is not requested again for a day.
- Added a button that refreshes the player count right away.
- Before sign-in, the launcher shows a grey character with a question mark.

## 1.0.0 (2026-12-27)

- 첫 버전이에요. 게임, Java, Fabric, 모드를 받아서 MCHDF 서버에 바로 접속해요.
- 런처가 띄운 창에서 Microsoft 계정으로 로그인해요.
- 서버 상태와 접속 인원을 보여 주고, 셰이더를 골라 쓸 수 있어요.
- 런처를 켤 때 서버의 게임 버전, 모드, 셰이더, 런처에 새 버전이 있는지 확인해요.

**English**

- First version. It downloads the game, Java, Fabric and mods, and joins the MCHDF server.
- Players sign in with a Microsoft account in a window opened by the launcher.
- It shows the server status and player count, and lets the player choose a shader pack.
- On start it checks for a new game version on the server and for new versions of the mods, shaders and the launcher.
