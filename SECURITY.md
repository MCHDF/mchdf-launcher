# 보안 문제 신고 (Security policy)

[English](#english)

MCHDF 런처에서 보안 문제를 찾았다면 공개 이슈에 올리지 말고 [admin@mchdf.moe](mailto:admin@mchdf.moe)로 알려 주세요.

[가장 최근에 배포한 버전](https://github.com/MCHDF/mchdf-launcher/releases/latest)만 지원해요. 예전 버전에서 찾았다면 업데이트한 다음에도 같은 문제가 있는지 먼저 확인해 주세요.

**비밀번호, 로그인 토큰, `account.bin` 파일은 보내지 마세요.** 문제를 확인하는 데 필요하지 않아요.

**이런 문제를 알려 주세요**

- 로그인: 다른 사람이 로그인을 가로채거나 대신 끝낼 수 있는 문제
- 소유 확인: 마인크래프트 자바 에디션이 없는 계정이나 로그인하지 않은 사람이 게임을 받거나 켤 수 있는 문제
- 로그인 정보 저장: 저장한 로그인 정보나 오류 기록에서 토큰이 새는 문제
- 받기와 업데이트: 바뀐 파일을 걸러 내지 못하거나, 게임 폴더 밖에 파일을 쓰는 문제

**함께 적어 주세요**

- 런처 버전(설정 화면 아래에 있어요)과 윈도우 버전
- 문제가 생기는 순서
- 그 문제로 무엇을 할 수 있는지

MCHDF 런처는 Mojang이나 Microsoft의 공식 제품이 아니에요. 마인크래프트 게임이나 Microsoft, Xbox 서비스의 문제는 [Microsoft의 신고 페이지](https://msrc.microsoft.com/report/vulnerability)에 알려 주세요.

## English

If you find a security problem in MCHDF Launcher, email [admin@mchdf.moe](mailto:admin@mchdf.moe). Please do not open a public issue for it.

Only the [latest release](https://github.com/MCHDF/mchdf-launcher/releases/latest) is supported. If you found the problem in an older version, check first whether it is still there after updating.

**Never send passwords, sign-in tokens or the `account.bin` file.** They are not needed to look into a problem.

**What to report**

- Sign-in: someone else can intercept a sign-in or complete it for the player
- Ownership check: an account without Minecraft: Java Edition, or someone who is not signed in, can download or start the game
- Stored sign-in data: tokens leak from the saved sign-in data or from the error log
- Downloads and updates: a changed file is not rejected, or files are written outside the game folder

**What to include**

- The launcher version (at the bottom of the settings screen) and the Windows version
- The steps that cause the problem
- What the problem makes possible

MCHDF Launcher is not an official Mojang or Microsoft product. Report problems in Minecraft itself or in Microsoft and Xbox services on [Microsoft's reporting page](https://msrc.microsoft.com/report/vulnerability).
