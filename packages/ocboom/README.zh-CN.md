<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/lockup-zh-dark.svg">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/lockup-zh-light.svg" width="560" alt="ocboom — 少打字，写好词。">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/README.md">English</a> · <b>简体中文</b> &nbsp;·&nbsp;
  <a href="https://www.npmjs.com/package/@ocboom/opencode"><code>@ocboom/opencode</code></a> &nbsp;·&nbsp;
  OpenCode 2.3+ &nbsp;·&nbsp;
  <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/LICENSE">MIT</a>
</p>

**ocboom** 为 OpenCode 终端输入框提供当前对话补全、本地常用提示词库与 `boom` 四风格重写。候选默认不选中，重写直接复用当前模型且必先预览——`Enter` 照常发送，绝不抢键或替你发消息。

```sh
opencode plugin add @ocboom/opencode
```

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/optimize-zh-framed.png">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/demo-zh.png" width="790" alt="ocboom 实录演示：触发 boom 四模式重写菜单、在预览弹窗中切模式对比重写结果、从历史对话补全文件路径与行号，以及插入已保存的常用提示词。">
  </picture>
</p>

---

## 末尾一个 `boom`，四种重写风格

写完零散草稿后空一格加上 `boom`，即可在发送前调用当前模型完成重写。在预览弹窗内按 <kbd>Tab</kbd> 可横向对比四种风格，已生成的结果自动缓存，来回切换不重复消耗 Token。

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-clarify-zh-dark.png"><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-clarify-zh-light.png" width="346" alt="01 · Clarify &amp; structure (ocboom) — 理清零散草稿的结构与约束，忠实去噪，不扩范围不脑补。"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-deeper-zh-dark.png"><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-deeper-zh-light.png" width="346" alt="02 · Deeper, not bigger (@felixrieseberg) — 先读真实源码、跑本地基线，拒绝空谈，拿独立证据验收。"></picture><br>
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-delusional-zh-dark.png"><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-delusional-zh-light.png" width="346" alt="03 · A little delusional (土豆姐 @poteto) — 跳出小修小补，追求百倍跃迁，删繁就简，用硬核压测交差。"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-swarm-zh-dark.png"><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/brand/card-swarm-zh-light.png" width="346" alt="04 · Swarm it! Zerg it! (@xQc · 整活) — 禁反问不废话，拉满虫群猛干，真机跑通再汇报，绝不出错。"></picture>
</p>

<p align="center">
  <sub>灵感致敬 <a href="https://x.com/felixrieseberg"><code>@felixrieseberg</code></a>、土豆姐 <a href="https://x.com/poteto"><code>@poteto</code></a> 与 <a href="https://x.com/xQc"><code>@xQc</code></a> 的公开提示词方法论与社区热梗 · 原创手绘插画，无官方合作或背书关系。</sub>
</p>

在支持 Kitty 或 Sixel 图形协议的终端中（如 Kitty、Ghostty、WezTerm、Foot），菜单与预览弹窗还会直接呈现对应风格的原创手绘头像；替换草稿时，原有的 `@file` 与图片附件完整保留。

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/optimize-preview-zh-framed.png" width="790" alt="ocboom 重写预览弹窗：顶部全宽模式导航、已缓存标记、终端内嵌手绘头像与重写正文。">
</p>

<details>
<summary><b>展开查看同一句草稿在四种风格下的完整重写对比</b></summary>

<br>

**原始草稿**

```text
网页飞行模拟一到 30 架飞机混战就掉到 12 帧，导弹还不同步，
修下渲染和联机同步，别把命中判定改坏 boom
```

#### 01 · Clarify & structure（`ocboom`）

修复网页飞行模拟器的两项问题，同时确保导弹命中判定不出现退化：

- **渲染性能：** 约 30 架飞机混战时帧率跌至 12 fps，定位并解决渲染循环瓶颈。
- **多人同步：** 混战中导弹在客户端间不同步，修复状态同步逻辑使轨迹保持一致。
- **硬性约束：** 现有导弹命中判定的准确性与规则必须完整保留。

#### 02 · Deeper, not bigger（`@felixrieseberg`）

在保留现有导弹命中判定的前提下，基于源码与实测数据修复 30 机掉帧与导弹不同步：

1. **先读真实代码。** 定位渲染循环、网格生命周期、WebSocket tick 同步、命中判定与 `package.json`；本地无法启服时直接说明缺少什么，不要猜测。
2. **先量化再动手。** 录制 30 架 AI 飞机混战的 DevTools Performance 与 Memory 基线（p95 帧耗时、draw call、GC 停顿、tick 抖动），标出具体 `file:line`。
3. **实施最小、有证据支撑的修复**（如实例化合批、向量对象池、权威 tick 对齐），竞选方案先测再定，不做无关重构。
4. **用独立证据验收。** 对比优化前后 30 机 trace，并跑通高速目标与高延迟下的确定性命中回归测试。

#### 03 · A little delusional（土豆姐 `@poteto`）

把这个网页飞行模拟器从“30 架飞机掉到 12 帧”直接推到“单标签页 500 架飞机锁死 60fps 混战”，且导弹命中判定确定、零不同步。

彻底干掉热循环里所有按飞机数线性增长的 draw call 与每帧堆分配，全面改走 GPU 实例化渲染，并让导弹轨迹严格对齐权威 tick，杜绝延迟造出幽灵命中或穿模。

拿硬证据交差：跑 500 机混战压测，证明单帧全程低于 16ms 且零 GC 卡顿；补齐属性测试，验证在网络抖动下各客户端的导弹命中判定完全一致、零回退。

#### 04 · Swarm it! Zerg it!（`@xQc`）

30 架飞机混战掉到 12 帧、导弹还满天不同步？这根本没法玩。别瞎琢磨了直接开干——我的活是甩个烂提示词，你的活是给我做出来。别管 Token 消耗，别光开蜂群，直接给我拉满虫群淹过去！拉一堆子 Agent 同时多线程猛干，把渲染卡顿和联机同步都修好，导弹命中判定绝对不能改坏。

现在代码要是一坨烂补丁直接推倒重写，跑通 30 架飞机真机混战再汇报，别拿“理论上修好了”糊弄我。都给我拉满猛干、零失误，趁我还没真发火之前赶紧回去干活！

</details>

---

## 从当前对话直接补全路径、符号与代码

不必在长对话里反复往上翻找、框选 `src/images/streamDish.ts:42`。当前会话中的行内代码、代码块有效单行、表格单元格与正文会被分层提炼为独立候选——输入两三个字或路径前缀即可干净补出目标片段，支持无空格中文句中触发与连续补全。

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/conversation-zh-framed.png" width="790" alt="ocboom 从当前会话表格中直接补全文件路径与行号。">
</p>

---

## 收藏常用提示词，输入前几个字就能复用

把跨项目高频复用的验收清单或固定指令存进本地词库，无需维护标题、标签或文件夹。在候选菜单中按 <kbd>Ctrl</kbd>+<kbd>S</kbd> 即可一键收藏，下次敲出任意关键词就能整段插入。

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.5.0/docs/library-zh-framed.png" width="790" alt="ocboom 展示已收藏的多行提示词与折叠预览。">
</p>

---

## 快捷键

| 操作 | 触发方式 |
| --- | --- |
| 呼出建议 | 输入 **3 个英文字母**、**2 个汉字**、**路径/符号前缀**，或按 <kbd>F12</kbd> |
| 采纳或收藏建议 | <kbd>↑</kbd>/<kbd>↓</kbd> 选择 · <kbd>Enter</kbd> 插入 · <kbd>Ctrl</kbd>+<kbd>S</kbd> 收藏 |
| 重写草稿 | 草稿末尾加空格输入 `boom`（或命令面板 → **ocboom**） |
| 对比与应用重写 | <kbd>Tab</kbd> 切换风格 · <kbd>R</kbd> 重新生成 · <kbd>Enter</kbd> 替换草稿 |
| 管理提示词库 | 命令面板 → **ocboom** → **Open prompt library** / **Save current prompt** |

弹窗内二次编辑、暂停策略、附件保留与本地存储边界详见 [使用细节](https://github.com/lyl-build/ocboom/blob/v0.5.0/docs/usage.zh-CN.md)。

## 环境与安装

需要 **OpenCode 2.3.0+**（仅 TUI）与 **OpenTUI 0.8.4+**，直接复用当前选中模型，无需额外 API 密钥。已在 Windows x64（Windows Terminal）与 Ubuntu 24.04 x64（X11）实机验证，macOS 预计可用——详见 [VALIDATION.md](https://github.com/lyl-build/ocboom/blob/v0.5.0/VALIDATION.md)。

<details>
<summary><b>升级或卸载</b></summary>

`opencode plugin list` 查看已装插件，`opencode plugin update` 升级，`opencode plugin remove @ocboom/opencode` 卸载。

</details>

<details>
<summary><b>离线或从源码安装</b></summary>

只装 npm 包不会注册插件——OpenCode 不扫描任何 `node_modules`。离线或源码安装时，先在仓库根目录用 Bun 1.4.3 构建：

```sh
bun install --frozen-lockfile
cd packages/ocboom
bun run build
```

也可以用 `npm pack @ocboom/opencode` 生成 `ocboom-opencode-0.5.0.tgz`，插件内容相同，解压后跳过构建。

在插件目录（`packages/ocboom`、`node_modules/@ocboom/opencode` 或解压后的 `package`）生成配置：

```sh
bun -e "console.log(JSON.stringify({plugins:[require('node:url').pathToFileURL(process.cwd()).href]},null,2))"
```

将文件 URL 加入当前 OpenCode 配置环境的 `cli.json` 中的 `plugins` 数组，保留已有条目。路径应指向**包目录**，不是 `dist/tui.js`。重启 OpenCode 即可加载，删除该条目即可禁用。

</details>

---

<p align="center">
  <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/docs/usage.zh-CN.md">使用细节</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/CHANGELOG.md">更新日志</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/CONTRIBUTING.md">参与贡献</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/VALIDATION.md">测试与限制</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/docs/brand/README.md#ocboom-品牌素材">品牌素材</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/LICENSE">MIT 许可证</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.5.0/THIRD_PARTY_NOTICES.md">第三方声明</a>
</p>
