# 来源与致谢 / Sources and acknowledgments

## 中文

[MIT-NA](LICENSE) 仅适用于 OMSociety 的原创内容及其有权许可的修改。第三方内容保留各自的版权和许可。

鱼排的快速渲染内核源自 [ye4wzp 的 MoPai 墨排](https://github.com/ye4wzp/mopai-markdown/tree/c91487abfc5848f5b78e9fcec3b62d58033c61dc)。沿用的代码及 `plugin/vendor/themes.js` 中的主题数据适用下列 MIT 许可。上游主题文件的 Git 对象为 `dfa0ea47287fb16969aabe75163f9049c10c82e8`。

- `plugin/vendor/markdown-it.min.js`：markdown-it 14.1.0（MIT），© 2014 Vitaly Puzrin、Alex Kocharin。
- `plugin/vendor/highlight.min.js`：highlight.js 11.9.0（BSD-3-Clause），© 2006 Ivan Sagalaev。`plugin/vendor/hljs-map.json` 是本项目整理的计算样式表（MIT）。
- 主题与控件图标的几何数据来自 `@deepseek-ai/dsh-client-ui-primitives` 0.2.0-rc.2（MIT），© 2026 DeepSeek。

感谢所有为本项目作出贡献的人。

## English

[MIT-NA](LICENSE) applies only to OMSociety’s original work and the modifications it has the right to license. Third-party materials retain their respective copyrights and licenses.

FishPai’s Quick renderer derives from [MoPai by ye4wzp](https://github.com/ye4wzp/mopai-markdown/tree/c91487abfc5848f5b78e9fcec3b62d58033c61dc). The retained code and theme data in `plugin/vendor/themes.js` are covered by the MIT license below. The upstream theme file’s Git object ID is `dfa0ea47287fb16969aabe75163f9049c10c82e8`.

- `plugin/vendor/markdown-it.min.js`: markdown-it 14.1.0 (MIT), © 2014 Vitaly Puzrin and Alex Kocharin.
- `plugin/vendor/highlight.min.js`: highlight.js 11.9.0 (BSD-3-Clause), © 2006 Ivan Sagalaev. The project compiled the computed style map in `plugin/vendor/hljs-map.json` (MIT).
- The theme and control icon geometry comes from `@deepseek-ai/dsh-client-ui-primitives` 0.2.0-rc.2 (MIT), © 2026 DeepSeek.

Thank you to everyone who has contributed to this project.

## MoPai — MIT

```text
MIT License

Copyright (c) 2026 ye4wzp (MoPai 墨排 / mopai-markdown — the rendering core this project derives from)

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

## 图标与内嵌组件 / Icons and bundled components

DeepSeek 图标和计算样式表适用下方 markdown-it 的 MIT 许可条款。

The MIT terms reproduced below for markdown-it also apply to the DeepSeek icons and the computed style map.

```
MIT License

Copyright (c) 2026 DeepSeek
```

```
/*! markdown-it 14.1.0 https://github.com/markdown-it/markdown-it @license MIT */
```

```
/*!
  Highlight.js v11.9.0 (git: f47103d4f1)
  (c) 2006-2023 undefined and other contributors
  License: BSD-3-Clause
 */
```

### markdown-it 14.1.0 — MIT

```
Copyright (c) 2014 Vitaly Puzrin, Alex Kocharin.

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without
restriction, including without limitation the rights to use,
copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.
```

### highlight.js 11.9.0 — BSD-3-Clause

```
BSD 3-Clause License

Copyright (c) 2006, Ivan Sagalaev.
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this
  list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice,
  this list of conditions and the following disclaimer in the documentation
  and/or other materials provided with the distribution.

* Neither the name of the copyright holder nor the names of its
  contributors may be used to endorse or promote products derived from
  this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```
