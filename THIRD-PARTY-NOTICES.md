# 제3자 고지 (Third-party notices)

> NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.

MCHDF 런처의 소스 코드는 [Apache License 2.0](LICENSE)으로 공개해요. 아래에 적은 것은 만든 사람이 따로 있고, 각자의 라이선스를 따라요. 이 파일은 저장소와 설치 파일에 함께 들어 있어요.

The source code of MCHDF Launcher is released under the [Apache License 2.0](LICENSE). The items below were made by other people and keep their own licenses. This file is included in both the repository and the installer.

## Apache License 2.0에 들어가지 않는 것 / Not covered by the Apache License 2.0

다음은 Apache License 2.0으로 쓰도록 허락한 것이 아니에요.

- **마인크래프트 화면 사진** (`src/ui/assets/photos`, `src/ui/assets/shaders`, `docs`): MCHDF가 찍은 게임 화면과 런처 화면이에요. 사진에 나오는 마인크래프트의 내용은 Mojang의 것이에요.
- **MCHDF라는 이름과 아이콘** (`build/icon.png`, `build/icon.ico`)

The Apache License 2.0 does not cover the following.

- **Minecraft pictures** (`src/ui/assets/photos`, `src/ui/assets/shaders`, `docs`): screenshots of the game and of the launcher, taken by MCHDF. The Minecraft content they show belongs to Mojang.
- **The MCHDF name and icon** (`build/icon.png`, `build/icon.ico`)

## 함께 들어 있는 것 / Included

저장소에 들어 있는 것은 Galmuri11 Bold 하나이고, 고치지 않은 원본(2.40.3)이에요. 나머지는 설치 파일을 만들 때 npm에서 받아 넣어요.

Only Galmuri11 Bold is in the repository; it is the unmodified original (2.40.3). The rest comes from npm when the installer is built.

| 이름 / Name | 쓰임 / Use | 저작권 / Copyright | 라이선스 / License |
| --- | --- | --- | --- |
| [Galmuri11 Bold](https://github.com/quiple/galmuri) | 제목 글꼴 / Heading font | © 2019–2025 Lee Minseo | SIL OFL 1.1 |
| [Gothic A1](https://fontsource.org/fonts/gothic-a1) | 본문 글꼴 / Body font | © HanYang I&C Co., Ltd. | SIL OFL 1.1 |
| [skinview3d](https://github.com/bs-community/skinview3d) | 캐릭터 그리기 / Player model | © 2014–2018 Kent Rasmussen, © 2017–2022 Haowei Wen, Sean Boult and contributors | MIT |
| [skinview-utils](https://github.com/bs-community/skinview-utils) | skinview3d 안 / Inside skinview3d | skinview3d와 같음 / Same as skinview3d | MIT |
| [three.js](https://github.com/mrdoob/three.js) r156 | skinview3d 안 / Inside skinview3d | © 2010–2023 three.js authors | MIT |
| NVIDIA FXAA 3.11 | three.js 안 / Inside three.js | © 2014–2015 NVIDIA CORPORATION | BSD 3-Clause |
| [Electron](https://github.com/electron/electron) | 앱의 바탕 / App framework | © Electron contributors, © 2013–2020 GitHub Inc. | MIT |
| Chromium | Electron 안 / Inside Electron | Chromium과 여러 라이브러리의 저작자 / Authors of Chromium and its libraries | 여러 가지 / Various |

Electron과 Chromium의 라이선스 전문은 런처를 설치한 폴더의 `LICENSE.electron.txt`와 `LICENSES.chromium.html`에 있어요. 나머지는 이 파일의 끝에 있어요.

The full licenses of Electron and Chromium are in `LICENSE.electron.txt` and `LICENSES.chromium.html` in the folder where the launcher is installed. The others are at the end of this file.

## 들어 있지 않은 것 / Not included

아래 파일은 저장소에도 설치 파일에도 없어요. 쓰는 사람의 컴퓨터가 원래 올라온 곳에서 직접 받고, MCHDF가 다시 올리거나 나눠 주지 않아요.

These files are in neither the repository nor the installer. Each player's computer downloads them from where they were originally published. MCHDF does not rehost or redistribute them.

| 이름 / Name | 받는 곳 / Source | 라이선스 / License |
| --- | --- | --- |
| Minecraft: Java Edition | Mojang | [Minecraft EULA](https://www.minecraft.net/eula) |
| Java | Mojang | [GPL-2.0 with Classpath Exception](https://openjdk.org/legal/gplv2+ce.html) |
| [Fabric Loader](https://github.com/FabricMC/fabric-loader) | Fabric | Apache-2.0 |
| [Mixin](https://github.com/FabricMC/Mixin) | Fabric | MIT |
| [ASM](https://asm.ow2.io/license.html) | Fabric | BSD 3-Clause |

모드와 셰이더는 Modrinth에서 받아요. 라이선스는 2026년 12월 31일에 Modrinth에 적혀 있던 것이고, 지금 쓰는 목록은 [`pack.json`](pack.json)에 있어요. 셰이더는 고른 것만 받아요.

Mods and shaders come from Modrinth. The licenses are those shown on Modrinth on December 31, 2026, and the current list is in [`pack.json`](pack.json). Only the shader a player picks is downloaded.

| 모드 / Mod | 라이선스 / License |
| --- | --- |
| [Fabric API](https://modrinth.com/mod/fabric-api) | Apache-2.0 |
| [Iris Shaders](https://modrinth.com/mod/iris) | LGPL-3.0-only |
| [Sodium](https://modrinth.com/mod/sodium) | [PolyForm Shield 1.0.0](https://github.com/CaffeineMC/sodium/blob/dev/LICENSE.md) |
| [Lithium](https://modrinth.com/mod/lithium) | LGPL-3.0-only |
| [FerriteCore](https://modrinth.com/mod/ferrite-core) | MIT |
| [ImmediatelyFast](https://modrinth.com/mod/immediatelyfast) | LGPL-3.0-or-later |
| [Dynamic FPS](https://modrinth.com/mod/dynamic-fps) | MIT |
| [Just Enough Items (JEI)](https://modrinth.com/mod/jei) | MIT |
| [MezzConfig](https://modrinth.com/mod/mezzconfig) (JEI에 필요 / required by JEI) | MIT |
| [AppleSkin](https://modrinth.com/mod/appleskin) | Unlicense |
| [Chat Heads](https://modrinth.com/mod/chat-heads) | MPL-2.0 |

| 셰이더 / Shader | 라이선스 / License |
| --- | --- |
| [Sildur's Vibrant Shaders](https://modrinth.com/shader/sildurs-vibrant-shaders) | All Rights Reserved |
| [BSL Shaders](https://modrinth.com/shader/bsl-shaders) | All Rights Reserved |
| [Complementary Shaders - Reimagined](https://modrinth.com/shader/complementary-reimagined) | [자체 라이선스 / Custom license](https://github.com/ComplementaryDevelopment/ComplementaryReimagined/blob/main/License.txt) |
| [Rethinking Voxels](https://modrinth.com/shader/rethinking-voxels) | [Complementary Agreement](https://github.com/gri573/rethinking-voxels/blob/main/License.txt) |

## 라이선스 전문 / Full license texts

### Galmuri11 Bold, Gothic A1

```text
Copyright © 2019–2025 Lee Minseo (quiple@quiple.dev)
(C) Copyright HanYang I&C Co.,Ltd. All rights reserved.

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```

### skinview3d, skinview-utils

```text
MIT License

Copyright (c) 2014-2018 Kent Rasmussen
Copyright (c) 2017-2022 Haowei Wen, Sean Boult and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### three.js

```text
The MIT License

Copyright © 2010-2023 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

### NVIDIA FXAA 3.11

```text
Copyright (c) 2014-2015, NVIDIA CORPORATION. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions
are met:
 * Redistributions of source code must retain the above copyright
   notice, this list of conditions and the following disclaimer.
 * Redistributions in binary form must reproduce the above copyright
   notice, this list of conditions and the following disclaimer in the
   documentation and/or other materials provided with the distribution.
 * Neither the name of NVIDIA CORPORATION nor the names of its
   contributors may be used to endorse or promote products derived
   from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS ''AS IS'' AND ANY
EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR
PURPOSE ARE DISCLAIMED.  IN NO EVENT SHALL THE COPYRIGHT OWNER OR
CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY
OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```
