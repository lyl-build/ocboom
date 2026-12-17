<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/lockup-dark.svg">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/brand/lockup-light.svg" width="700" alt="ocboom — Lazy typing. Lethal prompts. Chat autocomplete, prompt library &amp; boom rewrites for OpenCode.">
  </picture>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@ocboom/opencode"><img src="https://img.shields.io/npm/v/@ocboom/opencode?color=B83B0A&label=npm" alt="npm 版本"></a>
  <a href="https://www.npmjs.com/package/@ocboom/opencode"><img src="https://img.shields.io/npm/dm/@ocboom/opencode?color=0E1116&label=downloads" alt="npm 下载量"></a>
  <a href="https://github.com/lyl-build/ocboom/actions/workflows/check.yml"><img src="https://github.com/lyl-build/ocboom/actions/workflows/check.yml/badge.svg" alt="Check"></a>
  <img src="https://img.shields.io/badge/OpenCode-%E2%89%A5%202.3-0E1116" alt="OpenCode 2.3 或更高版本">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-525866" alt="MIT 许可证"></a>
</p>

<p align="center"><a href="README.md">English</a> · <b>简体中文</b></p>

<p align="center">
  <a href="#快速开始">快速开始</a> · <a href="#功能">功能</a> · <a href="#boom-效果示例"><code>boom</code> 效果示例</a> · <a href="#为什么选择-ocboom">为什么选 ocboom</a> · <a href="#按键">按键</a> · <a href="docs/usage.zh-CN.md">使用细节</a> · <a href="CHANGELOG.md">更新日志</a>
</p>

**ocboom** 是 OpenCode 终端界面插件：敲几个字就能把对话里的路径、表格、代码或常用提示词补进输入框；草稿写得太散，在末尾加个 `boom`，让当前模型先帮你重写成四种风格。候选默认不选中，重写也必先预览——`Enter` 照常发送，绝不替你乱发消息。

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/conversation-zh-framed.png">
    <img src="https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/demo-zh.png" alt="ocboom 演示动画：依次展示从历史对话表格中补全文件路径与行号、插入已保存的代码审查提示词、触发 boom 重写菜单，以及在预览弹窗中查看重写结果。">
  </picture>
</p>

## 快速开始

```sh
opencode plugin add @ocboom/opencode
```

重启 OpenCode 即可上手：

1. **补全：** 输入 3 个英文字母或 2 个汉字，按 <kbd>↓</kbd> 选中历史对话或提示词库中的结果，按 <kbd>Enter</kbd> 插入。
2. **`boom` 重写：** 写完草稿后空一格输入 `boom`，按 <kbd>↓</kbd> 与 <kbd>Enter</kbd> 选择模式，在预览弹窗里确认无误再替换。

需要 **OpenCode 2.3.0 或更高版本**。无需额外 API 密钥或配置，重写直接使用 OpenCode 当前选中的模型。

## 功能

### 💬 从当前对话补全

不用再往上翻半天拿鼠标框选 `src/payments/charge.ts:88`，也不怕手打路径漏字母。输入之前回复里的几个字符——文件路径、Markdown 表格单元格、句子或代码块——就能从命中处直接补全到片段末尾。随着历史记录分页加载，整个当前会话都能检索。[截图](https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/conversation-zh-framed.png)

### ⭐ 不用整理的提示词库

反复要用的代码审查清单、发版检查步骤、团队规范，存一次就行——不用起标题，也不用分文件夹。下次输入前两字就能整段插入；在建议菜单里选中任意一条按 <kbd>Ctrl</kbd>+<kbd>S</kbd>，也可以直接存进库里。[截图](https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/library-zh-framed.png)

### ✨ 用 `boom` 重写草稿

草稿怎么顺手怎么写，末尾空一格（或换行）加上 `boom`——或者从命令面板 → **ocboom** 触发——再用 <kbd>↓</kbd> 与 <kbd>Enter</kbd> 选择重写模式：

| 模式 | 灵感源自 | 重写效果 |
| --- | --- | --- |
| **✨ Clarify & structure** | — | 忠实去噪并整理结构，不改原意、不扩范围。 |
| **🔥 Deeper, not bigger** | `@felixrieseberg`<br>Felix Rieseberg（Anthropic Claude 团队、Electron 联合维护者），提出“deeper, not bigger”提示词框架。 | 从原始素材、真实工具与独立外部验证加深任务，而非把任务做大。 |
| **🚀 Unreal, yet provable** | `@poteto`<br>Lauren Tan（前 React Compiler 核心成员），提倡用“略显疯狂”的高目标驱动 Agent。 | 把小修小补推向 10x–100x 质变、激进精简、属性测试与形式化不变量证明。 |
| **🤬 Get back to work** *（整活彩蛋）* | `@xQc`<br>游戏主播，因直播疯狂催促 AI 写代码、催生“get back to work”热梗出圈。 | 暴躁老板体、废话归零、全员蜂群拉满，同时完整保留你的真实需求。 |

#### `boom` 效果示例

以同一句随手敲出的草稿为例（以下均为 `GLM-5.4` 实际生成的未改动结果）：

```text
日志列表一过几千行页面就卡死，优化下渲染和滚动，搜索高亮还要能用 boom
```

<table width="100%">
  <thead>
    <tr>
      <th align="left" width="420">🔥 Deeper, not bigger<br><em>（灵感源自 <code>@felixrieseberg</code>）</em></th>
      <th align="left" width="200">🚀 Unreal, yet provable<br><em>（灵感源自 <code>@poteto</code>）</em></th>
      <th align="left" width="280">🤬 Get back to work<br><em>（整活彩蛋，灵感源自 <code>@xQc</code>）</em></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td valign="top" width="420">
        <p>我们前端的日志列表在日志超过几千行后页面就卡死（滚动和输入搜索词时明显掉帧甚至无响应）。请完成渲染和滚动性能优化，硬性约束：搜索高亮功能必须完整保留，行为不能退化。</p>
        <p>请按以下顺序做，不要跳过诊断直接改代码：</p>
        <ol>
          <li>先读真实代码定位。在代码库中找到日志列表组件、其数据来源以及搜索/高亮的实现，读 package.json 确认框架和已有依赖。搞清楚当前渲染路径：是全量渲染 DOM，还是存在逐行重建高亮 HTML、每次按键触发全列表重渲染、列表无 key 等问题。</li>
          <li>用数据证实瓶颈，不要猜。加载 5000+ 行真实日志后，用 Chrome DevTools Performance 面板录制滚动和输入搜索词的 trace，记录：最长长任务耗时、Scripting/Rendering 时间占比、滚动期间掉帧情况、当前 DOM 节点数（document.querySelectorAll('*').length）。先列出诊断结论和关键数字，再动代码。</li>
          <li>基于证据选方案并先做快速原型。如果瓶颈确认为 DOM 规模/全量重渲染，走虚拟化（窗口化）方案：优先复用依赖里已有的虚拟滚动库，没有就选成熟轻量方案或自写最小 windowing。正式改代码前，用真实日志样本构造约 1 万行数据做原型，对比优化前后的滚动帧率和长任务时长。高亮必须保持低成本：只对可见行按需计算高亮，但搜索本身仍要作用于完整数据集；如果现有行为包含“跳到下一个匹配”之类的能力，必须仍能定位到屏幕外的匹配行。</li>
          <li>落地改动保持克制：除性能必需的改动外不改 UI 和交互，不新增搜索过滤、主题等未要求的功能，改动尽量局部化。</li>
          <li>
            验证要给出可复核的证据：
            <ul>
              <li>优化前后各一份 Performance trace，对比具体数字：最长任务时长、滚动 FPS、DOM 节点数（应收敛到可视区行数量级）。</li>
              <li>实测搜索高亮：匹配可见行的词、只匹配屏幕外行的词、含特殊字符的词各测一遍，确认高亮渲染正确且不引入新的卡顿。</li>
              <li>运行项目现有的测试（用项目实际的 test runner），确认无回归。</li>
            </ul>
          </li>
        </ol>
        <p>如果本地环境缺少复现条件（比如起不了 dev server、拿不到真实日志样本），明确说明缺什么，并用合成的等规模数据完成测量，不要凭感觉下结论。</p>
      </td>
      <td valign="top" width="200">
        <p>把这个日志列表的极限从“几千行就卡死”直接拉到“一百万行满帧滚动”：重做渲染与滚动管线，让滚轮、拖动滚动条、长距离快速翻页全程锁死 60fps,单帧开销压进 16ms;搜索高亮必须在全量日志上实时命中、照常跳转，不许靠砍功能或降级高亮换性能。交付时拿一百万行真实日志的实测帧率数据说话，现有搜索、高亮、滚动行为一律零回退。</p>
      </td>
      <td valign="top" width="280">
        <p>全员注意！日志列表一超过几千行，整个页面直接卡成幻灯片，用户滚轮都滚冒烟了还在卡！这是今天的最高优先级，不许开会、不许反问、不许“先对齐一下”，锁屏直冲，现在就给我修到丝滑！</p>
        <p>任务清单，一条都不许漏：</p>
        <ul>
          <li><strong>优化渲染</strong>：几千行日志不许再全量硬塞 DOM，该上虚拟滚动/虚拟列表就麻溜上，可视区之外的别白费劲渲染，滚动时增量更新，禁止动不动全量重绘。</li>
          <li><strong>优化滚动</strong>：几千行规模下滚动必须顺滑不掉帧，快速拖滚动条也不许把页面卡死。</li>
          <li><strong>搜索高亮必须原样存活</strong>：渲染优化做完之后，搜索高亮照常命中、照常高亮，滚到哪亮到哪，这个功能丢了我唯你是问。</li>
          <li>不许无限追问需求，自己看代码、自己拍板技术方案，直接开干。</li>
          <li>自己动手验证：造几千行测试日志实测一遍，滚动流畅、页面不卡、搜索高亮正常工作，全绿才算完。“理论上应该快了”这种半成品补丁给我拿回去重做。</li>
          <li>收工时把改了什么、为什么变快了，几句话汇报清楚，别写论文。</li>
        </ul>
        <p>速度就是生命，卡顿就是事故！我要看到一个几千行也丝般顺滑、搜索高亮还闪闪发亮的日志列表。都给我回去干活，别逼老板亲自上手写代码，那一天对谁都不好过！</p>
      </td>
    </tr>
  </tbody>
</table>

所有重写结果都会先打开**预览弹窗，绝不自动发送**：按 <kbd>Enter</kbd> 替换草稿（失败时重试），<kbd>Ctrl</kbd>+<kbd>E</kbd> 在弹窗内编辑（<kbd>Ctrl</kbd>+<kbd>R</kbd> 替换），<kbd>Ctrl</kbd>+<kbd>S</kbd> 存库且不关闭弹窗，或按 <kbd>Esc</kbd> 放弃。[菜单截图](https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/optimize-zh-framed.png) · [预览截图](https://raw.githubusercontent.com/lyl-build/ocboom/v0.4.1/docs/optimize-preview-zh-framed.png)

## 为什么选择 ocboom

- **`Enter` 照常发送。** 按 <kbd>↑</kbd>/<kbd>↓</kbd> 之前不会选中任何建议；`boom` 重写结果也必先进入预览弹窗，绝不自动发送。
- **看到哪里，补到哪里。** 匹配当前会话所有历史页中的正文、表格单元格和代码块。
- **零额外配置，不污染对话。** 重写调用 OpenCode 原生 `session.generate`；在尚未进入会话的首页，则使用当前选中模型的文本生成接口。无需额外密钥，也不会把重写过程写进对话历史。
- **保留原生附件标记。** 替换草稿时完整保留 `@file` 与图片等附件绑定，折叠粘贴块也会自动展开并可原生撤销。
- **随时撤销。** 插入只需一步原生撤销，替换需要两步。
- **数据去向清楚。** 已保存的提示词只存在本地 OpenCode 配置中，无需标题或文件夹；`boom` 会把草稿和会话上下文发送给当前模型，与发送普通消息一致。

## 按键

输入**三个英文字母**或**两个汉字**即可触发建议，或在草稿末尾加空格输入 `boom` 触发重写。
💬 从命中处补全对话片段 · ⭐ 插入完整的已保存提示词 · ✨ / 🔥 / 🚀 / 🤬 打开重写预览弹窗。

| 操作 | 方式 |
| --- | --- |
| 选择并插入 / 执行 | <kbd>↑</kbd>/<kbd>↓</kbd>，然后 <kbd>Enter</kbd> |
| 保存选中的建议 | <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| 关闭建议 | <kbd>Esc</kbd> |
| 手动开关菜单 | <kbd>F12</kbd> |
| 重写意识流草稿 | 末尾输入 `boom`（或命令面板 → **ocboom**），然后 <kbd>↑</kbd>/<kbd>↓</kbd> 与 <kbd>Enter</kbd> |
| 应用 / 重试 / 放弃重写 | <kbd>Enter</kbd> 替换草稿（失败时重试）；<kbd>Esc</kbd> 中止或放弃 |
| 预览中编辑或保存 | <kbd>Ctrl</kbd>+<kbd>E</kbd> 编辑（<kbd>Ctrl</kbd>+<kbd>R</kbd> 替换）；<kbd>Ctrl</kbd>+<kbd>S</kbd> 存库且不关闭弹窗 |
| 保存当前草稿 | 命令面板 → **ocboom** → **Save current prompt**，再按 <kbd>Ctrl</kbd>+<kbd>S</kbd> |
| 插入已保存的提示词 | 命令面板 → **ocboom** → **Open prompt library**，再按 <kbd>Ctrl</kbd>+<kbd>R</kbd> |

候选区最多占八行，每条预览最多三行。对话建议检索当前会话中所有已完成的用户消息和助手回复，历史每加载一页就提供对应结果。

## 兼容性

| | 支持范围 |
| --- | --- |
| OpenCode | 2.3.0 及以上、3 以下（仅 TUI） |
| OpenTUI | 0.8.4 及以上、1 以下 |
| 已测试 | Windows x64（Windows Terminal）与 Ubuntu 24.04 x64（X11） |

macOS 预计可用，但尚未验证。测试覆盖与已知限制见 [VALIDATION.md](VALIDATION.md)。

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
  <a href="docs/usage.zh-CN.md">使用细节</a> · <a href="CHANGELOG.md">更新日志</a> · <a href="CONTRIBUTING.md">参与贡献</a> · <a href="VALIDATION.md">测试与限制</a><br>
  <a href="https://github.com/lyl-build/ocboom/blob/v0.4.1/docs/brand/README.md#ocboom-品牌素材">品牌素材</a> · <a href="LICENSE">MIT 许可证</a> · <a href="THIRD_PARTY_NOTICES.md">第三方声明</a>
</p>
