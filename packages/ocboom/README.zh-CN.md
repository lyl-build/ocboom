<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/lockup-zh-dark.svg">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/lockup-zh-light.svg" width="720" alt="ocboom — 少打字，写好词。OpenCode 终端对话补全、提示词库与 boom 草稿重写。">
  </picture>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@ocboom/opencode"><img src="https://img.shields.io/npm/v/@ocboom/opencode?style=flat-square&label=npm&labelColor=141923&color=B83B0A" alt="npm 版本"></a>
  <a href="https://www.npmjs.com/package/@ocboom/opencode"><img src="https://img.shields.io/npm/dm/@ocboom/opencode?style=flat-square&label=downloads&labelColor=141923&color=334155" alt="npm 下载量"></a>
  <a href="https://github.com/lyl-build/ocboom/actions/workflows/check.yml"><img src="https://img.shields.io/github/actions/workflow/status/lyl-build/ocboom/check.yml?branch=main&style=flat-square&label=check&labelColor=141923" alt="Check"></a>
  <img src="https://img.shields.io/badge/OpenCode-%E2%89%A5%202.3-2563EB?style=flat-square&labelColor=141923" alt="OpenCode 2.3 或更高版本">
  <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/LICENSE"><img src="https://img.shields.io/badge/license-MIT-475569?style=flat-square&labelColor=141923" alt="MIT 许可证"></a>
</p>

<p align="center"><a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/README.md">English</a> · <b>简体中文</b></p>

<p align="center">
  <a href="#末尾一个-boom四种重写风格"><code>boom</code> 风格</a> · <a href="#实录演示">实录演示</a> · <a href="#功能">功能</a> · <a href="#为什么选-ocboom">为什么选 ocboom</a> · <a href="#按键">按键</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/docs/usage.zh-CN.md">使用细节</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/CHANGELOG.md">更新日志</a>
</p>

**ocboom** 是 OpenCode 终端界面插件：敲几个字就能把对话里的路径、符号、代码行、表格或常用提示词补进输入框；草稿写得太散，在末尾加个 `boom`，直接用当前模型重写成四种风格。候选默认不选中，重写也必先预览——`Enter` 照常发送，绝不替你乱发消息。

```sh
opencode plugin add @ocboom/opencode
```

<p><sub>需要 <b>OpenCode 2.3.0+</b> · 直接复用当前选中模型 · 无需额外 API 密钥 · <a href="#兼容性">升级、卸载与离线安装</a></sub></p>

---

## 末尾一个 `boom`，四种重写风格

草稿怎么顺手怎么敲，末尾空一格（或换行）加上 `boom`，按 <kbd>↓</kbd> 选择风格；打开预览弹窗后，还能按 <kbd>Tab</kbd> 直接在四种风格之间来回切换对比（已生成结果弹窗内缓存，切回不重跑）：

<table width="100%">
  <thead>
    <tr>
      <th align="center" width="25%">
        <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-clarify.png" width="108" alt="Clarify &amp; structure 头像"><br>
        ✨ Clarify &amp; structure<br>
        <sub><code>ocboom</code></sub>
      </th>
      <th align="center" width="25%">
        <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-deeper.png" width="108" alt="Deeper, not bigger 头像"><br>
        🔬 Deeper, not bigger<br>
        <sub>灵感源自 <a href="https://x.com/felixrieseberg"><code>@felixrieseberg</code></a></sub>
      </th>
      <th align="center" width="25%">
        <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-delusional.png" width="108" alt="A little delusional 头像"><br>
        🚀 A little delusional<br>
        <sub>灵感源自 <b>土豆姐</b> <a href="https://x.com/poteto"><code>@poteto</code></a></sub>
      </th>
      <th align="center" width="25%">
        <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-swarm.png" width="108" alt="Swarm it! Zerg it! 头像"><br>
        🤬 Swarm it! Zerg it!<br>
        <sub>灵感源自 <a href="https://x.com/xQc"><code>@xQc</code></a> <em>（整活彩蛋）</em></sub>
      </th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td valign="top" align="left">
        <p><em>“忠实去噪，保持原意。”</em></p>
        <p>把零散的口语草稿理清结构、保留全部约束，不扩范围、不编造细节。</p>
      </td>
      <td valign="top" align="left">
        <p><em>“做深，不做大。”</em></p>
        <p>Anthropic 工程师框架：追原始源码、用真实本地工具诊断、拿独立外部证据验收。</p>
      </td>
      <td valign="top" align="left">
        <p><em>“提示词要带点妄想感。”</em></p>
        <p>土豆姐 Lauren Tan 范式：跳出小修小补，追求数量级跃迁、砍半冗余与不可作弊的机械验收。</p>
      </td>
      <td valign="top" align="left">
        <p><em>“别光开蜂群，直接虫群拉满，不许出错。”</em></p>
        <p>xQc 直播 AI-CEO 风格：禁反问说教、直接拉满子 Agent 虫群并行猛干，烂代码推倒重写、真机跑通再汇报。</p>
      </td>
    </tr>
  </tbody>
</table>

<sub>头像为结合公开形象与社区热梗创作的原创手绘编辑部插画，与相关作者无官方合作或背书关系。</sub>

### 同一句草稿，四种完全不同的写法

从一个典型的 vibecoding 真实需求出发（灵感源自 Pieter Levels 单人打造的 3D 网页多人飞行模拟 `fly.pieter.com`）：

```text
网页飞行模拟一到 30 架飞机混战就掉到 12 帧，导弹还不同步，修下渲染和联机同步，别把命中判定改坏 boom
```

<details>
<summary><b>展开对比四种模式的完整重写结果（2×2 并排对照）</b></summary>

<br>

<table width="100%">
  <tbody>
    <tr>
      <td valign="top" width="50%">
        <p><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-clarify.png" width="24" align="absmiddle" alt=""> <b>01 · ✨ Clarify &amp; structure</b> <sub><code>ocboom</code></sub></p>
        <p>修复网页飞行模拟器的两项问题，同时确保导弹命中判定不出现退化：</p>
        <ul>
          <li><strong>渲染性能：</strong>约 30 架飞机混战时帧率跌至 12 fps，定位并解决渲染循环瓶颈。</li>
          <li><strong>多人同步：</strong>混战中导弹在客户端间不同步，修复状态同步逻辑使轨迹保持一致。</li>
          <li><strong>硬性约束：</strong>现有导弹命中判定的准确性与规则必须完整保留。</li>
        </ul>
      </td>
      <td valign="top" width="50%">
        <p><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-deeper.png" width="24" align="absmiddle" alt=""> <b>02 · 🔬 Deeper, not bigger</b> <sub><code>@felixrieseberg</code></sub></p>
        <p>网页飞行模拟器在 30 架飞机混战时掉到 12 帧且导弹不同步。请在保留现有导弹命中判定的前提下，基于源码与实测数据定位并修复：</p>
        <ol>
          <li><strong>先读真实代码。</strong>定位本仓库中的渲染循环、飞机/网格生命周期、WebSocket tick 同步以及导弹命中判定代码，读取 <code>package.json</code> 确认已有依赖。若本地无法启动联机测试，先明确说明缺少什么，不要猜测。</li>
          <li><strong>先量化再动手。</strong>构造 30 架 AI 飞机的混战压测场景（临时脚本不提交），用 DevTools Performance 与 Memory 录制基线：记录 p95 帧耗时、每帧 draw call、每帧对象分配与 GC 停顿、WebSocket tick 抖动，并标注具体 <code>file:line</code>。</li>
          <li><strong>实施最小、有证据支撑的修复</strong>（如实例化合批、向量对象池、客户端插值与权威 tick 对齐）；若有竞选方案先做小原型实测决定，不做无关重构。</li>
          <li><strong>用独立证据验收。</strong>对比优化前后同场景 30 机 trace（稳定帧率与有界 draw call），并运行覆盖高速目标与延迟抖动的确定性命中回归测试。</li>
        </ol>
      </td>
    </tr>
    <tr>
      <td valign="top" width="50%">
        <p><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-delusional.png" width="24" align="absmiddle" alt=""> <b>03 · 🚀 A little delusional</b> <sub>土豆姐 <code>@poteto</code></sub></p>
        <p>把这个网页飞行模拟器从“30 架飞机掉到 12 帧”直接推到“单标签页 500 架飞机锁死 60fps 混战”，且导弹命中判定确定、零不同步。</p>
        <p>彻底干掉热循环里所有按飞机数线性增长的 draw call 与每帧堆分配，全面改走 GPU 实例化渲染，并让导弹轨迹严格对齐权威 tick，杜绝延迟造出幽灵命中或穿模。</p>
        <p>拿硬证据交差：跑 500 机混战压测，证明单帧全程低于 16ms 且零 GC 卡顿；补齐属性测试，验证在网络抖动下各客户端的导弹命中判定完全一致、零回退。</p>
      </td>
      <td valign="top" width="50%">
        <p><img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/avatar-swarm.png" width="24" align="absmiddle" alt=""> <b>04 · 🤬 Swarm it! Zerg it!</b> <sub><code>@xQc</code></sub></p>
        <p>30 架飞机混战掉到 12 帧、导弹还满天不同步？这根本没法玩。别瞎琢磨了直接开干——我的活是甩个烂提示词，你的活是给我做出来。别管 Token 消耗，别光开蜂群，直接给我拉满虫群淹过去！拉一堆子 Agent 同时多线程猛干，把渲染卡顿和联机同步都修好，导弹命中判定绝对不能改坏。</p>
        <p>现在代码要是一坨烂补丁直接推倒重写，跑通 30 架飞机真机混战再汇报，别拿“理论上修好了”糊弄我。都给我拉满猛干、零失误，趁我还没真发火之前赶紧回去干活！</p>
      </td>
    </tr>
  </tbody>
</table>

</details>

所有重写结果都会先打开**预览弹窗，绝不自动发送**：按 <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd> 切换风格对比，按 <kbd>R</kbd> 重新生成，按 <kbd>Enter</kbd> 替换草稿，按 <kbd>Ctrl</kbd>+<kbd>E</kbd> 弹窗内微调（<kbd>Ctrl</kbd>+<kbd>R</kbd> 替换），<kbd>Ctrl</kbd>+<kbd>S</kbd> 存库且不关闭弹窗，或按 <kbd>Esc</kbd> 放弃。

---

## 实录演示

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/optimize-zh-framed.png">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/demo-zh.png" width="790" alt="ocboom 演示动画：依次展示触发 boom 四模式重写菜单、在预览弹窗中切模式查看重写结果、从历史对话表格中补全文件路径与行号，以及插入已保存的常用提示词。">
  </picture>
</p>

安装并重启 OpenCode 后，立刻就能试这两种用法：

1. **`boom` 重写：** 写完草稿后空一格输入 `boom`，按 <kbd>↓</kbd> 与 <kbd>Enter</kbd> 选择模式；在预览弹窗里按 <kbd>Tab</kbd> 对比四种风格或按 <kbd>R</kbd> 重抽，满意后按 <kbd>Enter</kbd> 替换。
2. **补全与收藏：** 输入 3 个英文字母、2 个汉字或路径/符号前缀（如 `src/images/st`、`streamDish`），按 <kbd>↓</kbd> 选中后按 <kbd>Enter</kbd> 插入，或按 <kbd>Ctrl</kbd>+<kbd>S</kbd> 直接存进提示词库。

---

## 功能

### ✨ 用 `boom` 重写并在弹窗内横向对比

草稿末尾加 `boom`——或从命令面板 → **ocboom** 触发——即可在预览弹窗中查看重写结果。在支持 Kitty / Sixel 真像素图形协议的终端中（如 Kitty、Ghostty、WezTerm、Foot），菜单右侧与预览弹窗模式区还会直接呈现对应风格的原创手绘头像；按顶部导航条的 <kbd>Tab</kbd> 即可横向切换对比，已生成结果自动缓存不重跑。

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/optimize-zh-framed.png" width="790" alt="ocboom boom 重写菜单：在飞行模拟掉帧草稿上展示四种模式与右侧土豆姐 @poteto 手绘头像"><br>
  <sub>四模式 <code>boom</code> 菜单：三列对齐署名，在 Kitty / Sixel 终端右侧随选中项实时切换手绘头像。</sub>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/optimize-preview-zh-framed.png" width="790" alt="ocboom 重写预览弹窗：顶部全宽模式 Tab 栏、已缓存 Delusional 标记、@xQc 抬手头像与直播口语连珠炮重写结果"><br>
  <sub>重写预览弹窗：顶部全宽模式导航、已缓存标记（<code>·</code>）、当前模式手绘头像与按 <code>R</code> 重新生成。</sub>
</p>

### 💬 从当前对话补全路径、符号与片段

排查上线卡点时（比如 Karpathy `MenuGen` 这类菜单识图 + Stripe 支付应用的 OCR、流式出图与回调排查），不用往上翻半天拿鼠标框选 `src/images/streamDish.ts:42`。插件把行内 `` `code` `` 片段、长代码块有效单行与表格单元格独立提炼为精准原子候选——输入 `src/images/st` 或 `parseMenu.` 直接干净补出路径或调用，不拖带整句正文；同时支持**无空格中文句中直接补全**，且采纳一条后可紧接着继续补全下一个路径，不再被 3 秒冷却打断。

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/conversation-zh-framed.png" width="790" alt="ocboom 从历史对话的 MenuGen 排查表格中直接补全文件路径与行号">
</p>

### ⭐ 收藏常用提示词，输入前几个字就能复用

把每次做项目都要反复派发的高频指令——比如 Karpathy `autoresearch` 式的“跑基准 → 保留提升 → 退化回滚”循环、无头浏览器自检或上线验收清单——直接存进本地词库，不用起标题，也不用打标签或建文件夹。下次敲出任意关键词即可整段插入；在建议菜单里选中任意一条按 <kbd>Ctrl</kbd>+<kbd>S</kbd>，也能一键收藏。

<p align="center">
  <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/library-zh-framed.png" width="790" alt="ocboom 提示词库展示 autoresearch 与上线验收清单多行候选及折叠预览效果">
</p>

---

## 为什么选 ocboom

- **`Enter` 照常发送。** 按 <kbd>↑</kbd>/<kbd>↓</kbd> 之前不会选中任何建议；`boom` 重写结果也必先进入预览弹窗，绝不自动发送。
- **贴合真实编码对话。** 行内代码原子、带 `/` `.` `:` 的路径与成员调用（`src/images/st`、`parseMenu.`）、长代码块单行、表格以及无空格中文句中都能精准命中，并自动过滤零变化自补全。
- **零额外配置，不污染对话。** 重写调用 OpenCode 原生 `session.generate`（首页降级为当前选中模型的文本生成接口），无需额外密钥，不写入对话历史。
- **保留原生附件与撤销栈。** 替换草稿时完整保留 `@file` 与图片等原生绑定，折叠粘贴块自动展开；插入一步撤销、替换两步撤销。
- **数据去向清楚。** 已保存的提示词只存在本地 OpenCode 配置中；`boom` 会把草稿和会话上下文发送给当前模型，与发送普通消息一致。

## 按键

输入 **3 个英文字母**、**2 个汉字**或**路径/符号前缀**即可触发建议，或在草稿末尾加空格输入 `boom` 触发重写。
💬 对话片段 · ⭐ 完整已保存提示词 · ✨ / 🔬 / 🚀 / 🤬 打开重写预览弹窗。

| 场景 | 操作 | 快捷键 |
| --- | --- | --- |
| **菜单** | 选择并插入 / 执行 | <kbd>↑</kbd>/<kbd>↓</kbd>，然后 <kbd>Enter</kbd> |
| **菜单** | 收藏选中的建议 | <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| **菜单** | 关闭建议（暂停 3 秒）/ 手动开关 | <kbd>Esc</kbd> / <kbd>F12</kbd> |
| **`boom`** | 重写草稿 | 末尾输入 `boom`（或命令面板 → **ocboom**） |
| **预览** | 切换风格 / 重新生成 | <kbd>Tab</kbd> / <kbd>Shift</kbd>+<kbd>Tab</kbd>（<kbd>←</kbd>/<kbd>→</kbd>）· <kbd>R</kbd> |
| **预览** | 替换草稿（失败时重试）/ 放弃 | <kbd>Enter</kbd> / <kbd>Esc</kbd> |
| **预览** | 弹窗内编辑 / 存库不关窗 | <kbd>Ctrl</kbd>+<kbd>E</kbd>（<kbd>Ctrl</kbd>+<kbd>R</kbd> 替换）· <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| **词库** | 保存当前草稿 | 命令面板 → **ocboom** → **Save current prompt**，再按 <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| **词库** | 浏览并插入已保存提示词 | 命令面板 → **ocboom** → **Open prompt library**，再按 <kbd>Ctrl</kbd>+<kbd>R</kbd> |

候选区最多占八行，每条预览最多三行。对话建议检索当前会话中所有已完成的用户消息和助手回复，历史每加载一页就提供对应结果。

## 兼容性

| | 支持范围 |
| --- | --- |
| OpenCode | 2.3.0 及以上（仅 TUI） |
| OpenTUI | 0.8.4 及以上 |
| 已测试 | Windows x64（Windows Terminal）与 Ubuntu 24.04 x64（X11） |

macOS 预计可用，但尚未验证。测试覆盖与已知限制见 [VALIDATION.md](https://github.com/lyl-build/ocboom/blob/v0.4.1/VALIDATION.md)。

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

也可以用 `npm pack @ocboom/opencode` 生成 `ocboom-opencode-0.4.1.tgz`，插件内容相同，解压后跳过构建。

在插件目录（`packages/ocboom`、`node_modules/@ocboom/opencode` 或解压后的 `package`）生成配置：

```sh
bun -e "console.log(JSON.stringify({plugins:[require('node:url').pathToFileURL(process.cwd()).href]},null,2))"
```

将文件 URL 加入当前 OpenCode 配置环境的 `cli.json` 中的 `plugins` 数组，保留已有条目。路径应指向**包目录**，不是 `dist/tui.js`。重启 OpenCode 即可加载，删除该条目即可禁用。

</details>

---

<p align="center">
  <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/docs/usage.zh-CN.md">使用细节</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/CHANGELOG.md">更新日志</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/CONTRIBUTING.md">参与贡献</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/VALIDATION.md">测试与限制</a><br>
  <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/docs/brand/README.md#ocboom-品牌素材">品牌素材</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/LICENSE">MIT 许可证</a> · <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/THIRD_PARTY_NOTICES.md">第三方声明</a>
</p>
