const http = require("node:http")
const fs = require("node:fs")
const path = require("node:path")
const { pathToFileURL } = require("node:url")
const assert = require("node:assert/strict")
const { execFileSync } = require("node:child_process")
const pty = require("@lydell/node-pty")
const screenshots = process.argv.includes("--screenshots")
const copyDocs = !process.argv.includes("--no-copy")
fs.mkdirSync(path.resolve("../../tmp"), { recursive: true })
const root = screenshots
  ? fs.mkdtempSync(path.resolve("../../tmp/ocboom-readme-"))
  : path.resolve(
      process.argv.includes("--multiline")
        ? "../../tmp/ocboom-multiline-integration"
        : process.argv.includes("--ui")
          ? "../../tmp/ocboom-ui-integration"
          : "../../tmp/ocboom-integration",
    )
const direct = process.env.OCBOOM_DIRECT === "1"
assert.ok(!(screenshots && direct), "Screenshot mode requires the integration observer")
const storage = path.join(root, "state", "opencode", "latest", "tui", "plugin.ocboom.state.json")
fs.mkdirSync(path.join(root, "config", "opencode"), { recursive: true })
// Identical host surfaces must still produce distinct item stripes and visible boundaries.
if (screenshots || process.argv.includes("--multiline")) {
  const foreground = "#eeeeee"
  const surface = "#181818"
  const actions = Object.fromEntries(["primary", "secondary", "destructive"].map((key) => [key, { base: foreground }]))
  const feedback = Object.fromEntries(["error", "warning", "success", "info"].map((key) => [key, { base: foreground }]))
  const theme = {
    base: {
      categorical: ["neutral"],
      text: {
        base: foreground,
        muted: "#aaaaaa",
        action: Object.fromEntries(Object.keys(actions).map((key) => [key, { base: surface }])),
        formfield: { base: foreground },
        feedback,
      },
      background: {
        base: surface,
        raised: { base: surface, high: surface, max: surface },
        action: actions,
        formfield: { base: surface },
        feedback,
      },
      border: { base: "#aaaaaa" },
      scrollbar: { base: foreground },
      diff: {
        text: { added: foreground, removed: foreground, context: foreground, hunkHeader: foreground },
        background: { added: surface, removed: surface, context: surface },
        highlight: { added: surface, removed: surface },
        lineNumber: { text: foreground, background: { added: surface, removed: surface } },
      },
      syntax: Object.fromEntries(
        ["comment", "keyword", "function", "variable", "string", "number", "type", "operator", "punctuation"].map(
          (key) => [key, "$hue.neutral.800"],
        ),
      ),
      markdown: Object.fromEntries(
        [
          "text",
          "heading",
          "link",
          "linkText",
          "code",
          "blockQuote",
          "emphasis",
          "strong",
          "horizontalRule",
          "listItem",
          "listEnumeration",
          "image",
          "imageText",
          "codeBlock",
        ].map((key) => [key, "$hue.neutral.800"]),
      ),
    },
    dark: {
      hue: {
        neutral: Object.fromEntries([100, 200, 300, 400, 500, 600, 700, 800, 900].map((step) => [step, foreground])),
        accent: "$hue.neutral",
        interactive: "$hue.neutral",
      },
    },
  }
  fs.mkdirSync(path.join(root, "config", "opencode", "themes"), { recursive: true })
  fs.writeFileSync(path.join(root, "config", "opencode", "themes", "ocboom-flat.json"), JSON.stringify(theme))
}
fs.writeFileSync(
  path.join(root, "config", "opencode", "cli.json"),
  JSON.stringify({
    plugins: [
      ...(direct ? [pathToFileURL(path.resolve("../../tmp/ocboom-packed/package")).href] : []),
      pathToFileURL(path.resolve("dist/integration")).href,
    ],
    animations: false,
    highlights: false,
    theme: { mode: "dark" },
  }),
)
const useOptimizeServer =
  !process.argv.includes("--multiline") && !process.argv.includes("--ui") && !direct && !process.argv.includes("--history")
let failOnceCount = 0
const optimizeRequests = []
const enDelusionalOutput = [
  "Push this browser flight sim from 12 fps at 30 planes to 500 planes at locked 60 fps:",
  "",
  "1. Delete per-plane draw calls and per-frame allocations; move to instanced rendering.",
  "2. Prove it: run a 500-bot dogfight stress test (< 16 ms frames) with missile hitreg tests.",
].join("\n")
const enOptimizeOutput = [
  "30 planes dogfighting and it's 12 fps? Missiles aren't even syncing? That's literally unplayable. Stop thinking and start doing—my job is to write a slop prompt, your job is to execute. Don't worry about the tokens—don't just swarm it, ZERG it: open up subagents and macrotask the rendering lag and netcode desync hard, and do NOT break missile hit detection.",
  "",
  "If the current code is janky trash, rip it out and rebuild it clean. Boot it up with 30 planes and test it live—no excuses. Everybody mega cook, make no mistakes, back to work before I get really mad.",
].join("\n")
const zhDelusionalOutput = [
  "把网页飞行模拟从 30 机 12 帧直接推到 500 架飞机锁死 60 fps 混战：",
  "",
  "1. 干掉逐架飞机 draw call 与每帧临时分配，全部改走实例化合批。",
  "2. 用 500 机混战压测（单帧 < 16 ms）与导弹命中属性测试证明零回退。",
].join("\n")
const zhOptimizeOutput = [
  "30 架飞机混战掉到 12 帧、导弹还满天不同步？这根本没法玩。别瞎琢磨了直接开干——我的活是甩个烂提示词，你的活是给我做出来。别管 Token 消耗，别光开蜂群，直接给我拉满虫群淹过去！拉一堆子 Agent 同时多线程猛干，把渲染卡顿和联机同步都修好，导弹命中判定绝对不能改坏。",
  "",
  "现在代码要是一坨烂补丁直接推倒重写，跑通 30 架飞机真机混战再汇报，别拿“理论上修好了”糊弄我。都给我拉满猛干、零失误，趁我还没真发火之前赶紧回去干活！",
].join("\n")
const optimizeServer = useOptimizeServer
  ? http.createServer((req, res) => {
      const chunks = []
      req.on("data", (chunk) => chunks.push(chunk))
      req.on("end", () => {
        const raw = Buffer.concat(chunks).toString("utf8")
        if (!req.url?.includes("/chat/completions") || !raw.includes("You are a prompt editor.")) {
          res.writeHead(400, { "content-type": "application/json" })
          res.end(JSON.stringify({ error: { message: "non-optimize request" } }))
          return
        }
        const payload = JSON.parse(raw)
        optimizeRequests.push(payload)
        const reply = () => {
          if (raw.includes("FAIL_ONCE") && failOnceCount === 0) {
            failOnceCount++
            res.writeHead(400, { "content-type": "application/json" })
            res.end(JSON.stringify({ error: { message: "Injected optimizer failure" } }))
            return
          }
          const content =
            screenshots && raw.includes("飞行模拟") && raw.includes("feels a little delusional")
              ? `<analysis>Hidden delusional analysis</analysis>\n<rewritten_prompt>${zhDelusionalOutput}</rewritten_prompt>`
              : screenshots && raw.includes("飞行模拟") && raw.includes("voice-to-text rants")
                ? `<analysis>Hidden swarm analysis</analysis>\n<rewritten_prompt>${zhOptimizeOutput}</rewritten_prompt>`
                : screenshots && raw.includes("flight sim") && raw.includes("feels a little delusional")
                  ? `<analysis>Hidden delusional analysis</analysis>\n<rewritten_prompt>${enDelusionalOutput}</rewritten_prompt>`
                  : screenshots && raw.includes("flight sim") && raw.includes("voice-to-text rants")
                    ? `<analysis>Hidden swarm analysis</analysis>\n<rewritten_prompt>${enOptimizeOutput}</rewritten_prompt>`
                    : raw.includes("deeper—not broader")
                      ? "<analysis>Hidden step 1-4 analysis</analysis>\n<rewritten_prompt>Deepened prompt output</rewritten_prompt>"
                      : raw.includes("feels a little delusional")
                        ? "<analysis>Hidden delusional analysis</analysis>\n<rewritten_prompt>Ambitious prompt output</rewritten_prompt>"
                        : raw.includes("voice-to-text rants")
                          ? "<analysis>Hidden swarm analysis</analysis>\n<rewritten_prompt>Rage prompt output</rewritten_prompt>"
                          : "<rewritten_prompt>Clarified prompt output</rewritten_prompt>"
          if (payload.stream) {
            res.writeHead(200, {
              "content-type": "text/event-stream",
              "cache-control": "no-cache",
              connection: "keep-alive",
            })
            res.write(
              `data: ${JSON.stringify({
                id: "chatcmpl-fixture",
                object: "chat.completion.chunk",
                created: 0,
                model: "fixture",
                choices: [{ index: 0, delta: { role: "assistant", content }, finish_reason: null }],
              })}\n\n`,
            )
            res.write(
              `data: ${JSON.stringify({
                id: "chatcmpl-fixture",
                object: "chat.completion.chunk",
                created: 0,
                model: "fixture",
                choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
              })}\n\n`,
            )
            res.end("data: [DONE]\n\n")
            return
          }
          res.writeHead(200, { "content-type": "application/json" })
          res.end(
            JSON.stringify({
              id: "chatcmpl-fixture",
              object: "chat.completion",
              created: 0,
              model: "fixture",
              choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
              usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
            }),
          )
        }
        if (raw.includes("DELAY_ABORT")) {
          const timer = setTimeout(reply, 3500)
          req.on("close", () => clearTimeout(timer))
          return
        }
        reply()
      })
    })
  : undefined
function writeHostConfig(fixturePort = 1) {
  fs.writeFileSync(
    path.join(root, "config", "opencode", "opencode.json"),
    JSON.stringify({
      $schema: "https://opencode.ai/v2/config.json",
      update: "disable",
      ...(useOptimizeServer ? { model: `${screenshots ? "ocboom-demo" : "ocboom-test"}/fixture` } : {}),
      providers: {
        [screenshots ? "ocboom-demo" : "ocboom-test"]: {
          package: "@ai-sdk/openai-compatible",
          settings: {
            baseURL: `http://127.0.0.1:${fixturePort}/v1`,
            apiKey: "local-test-only",
            timeout: useOptimizeServer ? 5000 : 100,
          },
          models: {
            fixture: {
              name: screenshots ? "Offline demo" : "ocboom fixture",
              limit: { context: 8192, output: 512 },
            },
          },
        },
      },
    }),
  )
}
if (!optimizeServer) writeHostConfig()
fs.writeFileSync(path.join(root, "control.json"), JSON.stringify({ seq: 0, cmd: "inspect" }))
fs.writeFileSync(path.join(root, "result.json"), "{}")
if (!direct) {
  fs.mkdirSync(path.dirname(storage), { recursive: true })
  fs.writeFileSync(
    storage,
    JSON.stringify({
      automaticSuggestions: true,
      prompts: screenshots
        ? []
        : [
            {
              id: "legacy",
              title: "zzzzlegacyalias",
              text: "Legacy body preserved.",
              updatedAt: 1,
            },
          ],
    }),
  )
}
if (direct) {
  const state = JSON.parse(fs.readFileSync(storage, "utf8"))
  if (!state.prompts.some((prompt) => prompt.id === "chinese-layout"))
    state.prompts.push({
      id: "chinese-layout",
      text: "审查这些改动，保留现有行为。\n  const value = 1",
      updatedAt: 1,
    })
  // The short-query check must select this fixture ahead of other Chinese prompts seeded by the main suite.
  state.prompts = state.prompts.map((prompt) =>
    prompt.id === "chinese-layout" ? { ...prompt, updatedAt: Date.now() } : prompt,
  )
  fs.writeFileSync(storage, JSON.stringify(state))
}
const env = {
  ...process.env,
  TERM: "xterm-256color",
  OPENCODE_TEST_HOME: root,
  XDG_CONFIG_HOME: path.join(root, "config"),
  XDG_DATA_HOME: path.join(root, "data"),
  XDG_CACHE_HOME: path.join(root, "cache"),
  XDG_STATE_HOME: path.join(root, "state"),
  OPENCODE_CONFIG_DIR: path.join(root, "config", "opencode"),
  OCBOOM_TEST_ROOT: root,
  ...(screenshots ? { OCBOOM_SCREENSHOTS: "1" } : {}),
  OCBOOM_ENTRY: process.env.OCBOOM_ENTRY || pathToFileURL(path.resolve("dist/tui.js")).href,
}
if (screenshots) {
  fs.mkdirSync(path.join(root, "demo"))
  execFileSync("git", ["init", "--quiet", "--initial-branch=main", path.join(root, "demo")])
  fs.writeFileSync(
    path.join(root, "runtime.json"),
    JSON.stringify({
      executable: process.env.OPENCODE_BIN || "opencode",
      directory: path.join(root, "demo"),
      environment: Object.fromEntries(
        [
          "TERM",
          "OPENCODE_TEST_HOME",
          "XDG_CONFIG_HOME",
          "XDG_DATA_HOME",
          "XDG_CACHE_HOME",
          "XDG_STATE_HOME",
          "OPENCODE_CONFIG_DIR",
          "OCBOOM_TEST_ROOT",
          "OCBOOM_SCREENSHOTS",
          "OCBOOM_ENTRY",
        ].map((key) => [key, env[key]]),
      ),
    }),
  )
}
function terminal(action, ...args) {
  if (process.platform === "win32")
    return execFileSync(
      "powershell.exe",
      [
        "-NoProfile",
        "-File",
        path.resolve("script/capture-terminal.ps1"),
        "-Action",
        action,
        "-StateDir",
        root,
        ...args,
      ],
      { encoding: "utf8", windowsHide: true },
    )
  if (process.platform === "linux")
    return execFileSync(
      process.env.BUN_BIN || "bun",
      [path.resolve("script/capture-terminal.ts"), "--action", action, "--state-dir", root, ...args],
      { encoding: "utf8" },
    )
  throw new Error(`Screenshot capture is not supported on ${process.platform}.`)
}
let child
const additional = []
let exited = false
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let seq = 0
async function command(cmd, values = {}, directory = root) {
  const id = ++seq
  fs.writeFileSync(path.join(directory, "control.next"), JSON.stringify({ seq: id, cmd, ...values }))
  // Windows can briefly lock the destination while the observer reads it.
  for (let attempt = 0; ; attempt++) {
    const error = await fs.promises
      .rename(path.join(directory, "control.next"), path.join(directory, "control.json"))
      .then(
        () => undefined,
        (error) => error,
      )
    if (!error) break
    if (process.platform !== "win32" || error.code !== "EPERM" || attempt === 19) throw error
    await sleep(10)
  }
  for (let i = 0; i < 100; i++) {
    await sleep(100)
    const response = JSON.parse(fs.readFileSync(path.join(directory, "result.json"), "utf8"))
    if (response.seq !== id) continue
    if (response.error) throw new Error(response.error)
    return response.result
  }
  throw new Error(`Host command timed out: ${cmd}`)
}
async function capture(name) {
  await sleep(450)
  const value = await command("inspect")
  for (const menu of value.layout.filter((menu) => menu.visible)) {
    for (const row of menu.rows.filter((row) => row.cells.length >= 2)) {
      const [icon, body] = row.cells
      assert.equal(icon.width, 2, "Source emoji keeps its two-column slot")
      assert.equal(icon.x, row.x + 2, "Emoji leaves one column between the rail and itself")
      assert.equal(body.x, icon.x + 3, "Body leaves one separating column after the emoji")
      assert.equal(icon.y, body.y, "Source emoji and body share a baseline")
      assert.ok(row.height >= 1 && row.height <= 3)
      assert.equal(body.height, row.height)
      assert.ok(body.x + body.width <= row.x + row.width - 2, "Body stays inside the row padding")
      if (row.cells[2]) {
        assert.equal(row.cells[2].x, body.x + body.width + 1, "Time retains one separating column")
        assert.equal(row.cells[2].x + row.cells[2].width, row.x + row.width - 2)
      }
    }
  }
  fs.writeFileSync(path.join(root, `${name}.txt`), value.frame)
  fs.writeFileSync(path.join(root, `${name}.json`), JSON.stringify(value, null, 2))
  if (
    screenshots &&
    (/^(conversation|library|optimize|optimize-preview)-(en|zh)$/.test(name) || name.startsWith("ui-"))
  )
    terminal("capture", "-Output", path.join(root, `${name}.png`))
  return value
}
function assertSuggestionColors(capture, selected = 0) {
  const menu = capture.layout.find((menu) => menu.visible)
  const editor = capture.editors.find((editor) => editor.focused)
  assert.ok(menu && editor)
  const cell = (x, y) => {
    let end = 0
    const span = capture.colors[y].spans.find((span) => (end += span.width) > x)
    assert.ok(span, `Missing rendered cell at ${x},${y}`)
    return span
  }
  const theme = capture.theme
  const lightness = (color) => (Math.max(...color.slice(0, 3)) + Math.min(...color.slice(0, 3))) / 510
  const lift = theme.mode === "dark" ? 1 : -1
  assert.ok(
    lift * (lightness(theme.surface) - lightness(theme.background)) > 0.03,
    "The menu surface lifts off the dialog base",
  )
  assert.ok(
    lift * (lightness(theme.stripe) - lightness(theme.surface)) > 0.03,
    "Stripes stay distinct from the surface",
  )
  assert.notDeepEqual(theme.selected, theme.stripe, "The selection never matches a stripe")
  const rows = capture.frame.split("\n")
  const candidates = menu.rows.filter((row) => row.cells.length >= 2)
  const tone = (index, position) => (index === selected ? theme.selected : position % 2 ? theme.stripe : theme.surface)
  candidates.forEach((row, index) => {
    const position = Number(row.id.split(".").at(-1))
    for (let line = 0; line < row.height; line++) {
      const span = cell(row.cells[1].x, row.y + line)
      assert.deepEqual(span.bg, tone(index, position), "Rows use the surface, stripe or tinted selection")
      assert.notDeepEqual(span.fg, span.bg, "Menu text remains visible")
      for (const x of [row.x, row.x + row.width - 1])
        assert.deepEqual(cell(x, row.y + line).bg, span.bg, "Row padding shares the row background")
      if (menu.avatar) {
        assert.ok(row.width < menu.width, "Avatar panel reserves right-hand menu columns")
        assert.deepEqual(cell(menu.x + menu.width - 1, row.y + line).bg, theme.surface, "Avatar panel uses menu surface")
      } else {
        assert.equal(row.width, menu.width, "Rows span full menu width without an avatar panel")
      }
      assert.deepEqual(
        cell(menu.x, row.y + line).fg,
        index === selected ? theme.accent : theme.rail,
        "The rail takes the focus color only beside the selection",
      )
    }
  })
  assert.equal(
    rows
      .slice(menu.y, menu.y + menu.height)
      .map((line) => line[menu.x])
      .join(""),
    "┃".repeat(menu.height),
    "The rail runs unbroken from the first row to the footer",
  )
  for (const [index, row] of menu.rows.entries()) {
    if (index) {
      const previous = menu.rows[index - 1]
      assert.equal(row.y, previous.y + previous.height, "Candidate previews are adjacent")
    }
  }
  const last = menu.rows.at(-1)
  for (let y = last ? last.y + last.height : menu.y; y < menu.y + menu.height - 1; y++)
    assert.deepEqual(cell(menu.x + 2, y).bg, theme.surface, "Empty state and viewport filler use the menu surface")
  assert.deepEqual(cell(menu.x + 1, menu.y + menu.height - 1).bg, theme.footerBackground)
  for (const [index, item] of menu.footer.entries()) {
    assert.equal(item.height, 1)
    assert.ok(item.x + item.width <= menu.x + menu.width - 1)
    if (index) assert.ok(item.x >= menu.footer[index - 1].x + menu.footer[index - 1].width + 2)
    if (item.id === "ocboom.footer.state") assert.equal(item.x + item.width, menu.x + menu.width - 2)
  }
  return theme.surface
}
const historyFixture = {
  question: "Originalrequest: check duplicate submissions.",
  text: "Earlyanswer: disable Save while the request is pending.\n\n| Task | Advice |\n| --- | --- |\n| Test | Earlytable: add a regression test. |\n\n```ts\n  const earlycode = 1\n  run(earlycode)\n```",
  historySize: 240,
}
async function main() {
  if (optimizeServer) {
    await new Promise((resolve) => optimizeServer.listen(0, "127.0.0.1", resolve))
    writeHostConfig(optimizeServer.address().port)
  }
  child = screenshots
    ? {
        write(data) {
          const text = data.replace(/^\x1b\[200~/, "").replace(/\x1b\[201~$/, "")
          terminal("input", "-TextBase64", Buffer.from(text).toString("base64"))
        },
      }
    : pty.spawn(process.env.OPENCODE_BIN || "opencode", ["--standalone"], {
        name: "xterm-256color",
        cols: 110,
        rows: 40,
        cwd: root,
        env,
      })
  if (!screenshots) {
    child.onData((data) => fs.appendFileSync(path.join(root, "terminal.txt"), data))
    child.onExit(() => {
      exited = true
    })
  }
  if (screenshots)
    console.log(
      terminal(
        "launch",
        ...(process.platform === "win32" ? ["-Profile", process.env.OCBOOM_TERMINAL_PROFILE || "PowerShell"] : []),
      ).trim(),
    )
  await sleep(5000)
  if (process.argv.includes("--history")) {
    await command("session")
    await command("conversation", historyFixture)
    assert.deepEqual(await command("historyCheck"), {
      partial: 200,
      retry: true,
      cancellation: true,
      revert: true,
      liveStore: true,
    })
    console.log("Official host: partial history, retry, cancellation and committed revert passed.")
    return
  }
  if (screenshots) {
    const initial = await command("inspect")
    const viewport = {
      columns: initial.colors[0].spans.reduce((sum, span) => sum + span.width, 0),
      rows: initial.colors.length,
    }
    console.log(`Default viewport: ${viewport.columns} columns, ${viewport.rows} rows.`)
    const examples = [
      {
        language: "en",
        session: "MenuGen production bottlenecks",
        question: "Why does MenuGen stall on blurry menus and fail to unlock credits?",
        header: ["Location", "Cause"],
        rows: [
          ["`src/images/streamDish.ts:42`", "Awaits each dish image serially instead of streaming"],
          ["`src/vision/parseMenu.ts:64`", "Drops low-contrast dishes instead of retrying OCR"],
          ["`src/api/stripeWebhook.ts:29`", "Credits stay locked after checkout redirect"],
        ],
        suggestions: ["src/images/streamDish.ts:42", "src/vision/parseMenu.ts:64", "src/api/stripeWebhook.ts:29"],
        prefix: "Fix the serial wait in ",
        query: "src",
        prompts: [
          "Verify with autoresearch loop: benchmark, keep wins, revert losses.",
          "Verify the live app headless.\nClick every flow and clear console errors before done.",
          "Verify before shipping:\n1. Auth, Stripe webhooks and retry idempotency\n2. Serial API waterfalls and slow queries\n3. Missing regression tests, as concrete cases",
        ],
        librarySession: "Ship MenuGen v1",
        context: "Streaming dish images and Stripe webhooks are wired up. Next?",
        response: "Run one last verification loop before deploying to production.\n\nKeep only changes that improve the benchmark.",
        savedQuery: "verify",
        optimizeSession: "Fix flight sim dogfight lag",
        optimizeQuestion: "Why does our browser flight sim drop to 12 fps when 30 planes dogfight?",
        optimizeAnswer:
          "Each plane issues its own draw call and allocates vectors every frame.\n\nMissiles also drift between WebSocket ticks.",
        optimizeDraft: "flight sim drops to 12 fps with 30 planes, fix render loop & hitreg boom",
        optimizeFirstLine: "30 planes dogfighting",
        optimizeOutput: enOptimizeOutput,
      },
      {
        language: "zh",
        session: "排查 MenuGen 上线卡顿",
        question: "为什么 MenuGen 拍糊菜单就卡死，付完款积分也不到账？",
        header: ["位置", "原因"],
        rows: [
          ["`src/images/streamDish.ts:42`", "菜品图逐张串行等待，没有流式并发输出"],
          ["`src/vision/parseMenu.ts:64`", "低对比度模糊菜单直接丢菜，未触发重识"],
          ["`src/api/stripeWebhook.ts:29`", "Stripe 结账跳转后未解锁用户额度"],
        ],
        suggestions: ["src/images/streamDish.ts:42", "src/vision/parseMenu.ts:64", "src/api/stripeWebhook.ts:29"],
        prefix: "先修串行等待：",
        query: "src",
        prompts: [
          "验收按 autoresearch 循环：跑基准，有提升才保留，退化立刻回滚。",
          "验收先跑无头浏览器实测。\n点通核心流程，清掉控制台报错后再汇报完成。",
          "验收上线清单：\n1. 登录态、支付回调与重试幂等性\n2. 串行接口瀑布流与慢查询\n3. 缺失的回归测试，补成具体用例",
        ],
        librarySession: "发布 MenuGen v1",
        context: "流式出图和 Stripe 回调都接好了，下一步？",
        response: "上线前先跑一轮最终验证循环。\n\n只保留指标真正提升的改动。",
        savedQuery: "验收",
        optimizeSession: "修复飞行模拟混战掉帧",
        optimizeQuestion: "为什么网页飞行模拟一到 30 架飞机混战就掉到 12 帧？",
        optimizeAnswer: "每架飞机单独提交 draw call，而且每帧都在重复分配向量对象。\n\nWebSocket 同步间隔也让导弹出现漂移。",
        optimizeDraft: "网页飞行模拟 30 架飞机混战掉到 12 帧，修下渲染循环和导弹命中 boom",
        optimizeFirstLine: "30 架飞机混战掉到 12 帧",
        optimizeOutput: zhOptimizeOutput,
      },
    ]
    for (const example of examples) {
      for (const prompt of (await command("inspect")).prompts) await command("remove", { id: prompt.id })
      await command("session", { text: example.session })
      await sleep(400)
      await command("conversation", {
        question: example.question,
        text: [example.header, example.header.map(() => "---"), ...example.rows]
          .map((row) => `| ${row.join(" | ")} |`)
          .join("\n"),
      })
      await command("onlyTab")
      await sleep(3500)
      const before = await command("messages")
      assert.equal(before.filter((message) => message.type === "user").length, 1)
      assert.deepEqual((await command("inspect")).prompts, [])
      // The terminal transport types the query through input, without F12 or clipboard changes.
      child.write(`\x1b[200~${example.prefix}${example.query}\x1b[201~`)
      const conversationUnselected = await capture(`conversation-${example.language}-unselected`)
      assertSuggestionColors(conversationUnselected, -1)
      assert.match(conversationUnselected.frame, /↑↓ select/)
      child.write("\x1b[B")
      const conversation = await capture(`conversation-${example.language}`)
      assert.equal(conversation.layout.filter((menu) => menu.visible).length, 1)
      assert.deepEqual(
        conversation.layout.find((menu) => menu.visible).rows.map((row) => row.height),
        [1, 1, 1],
      )
      for (const suggestion of example.suggestions) assert.ok(conversation.frame.includes(`💬 ${suggestion}`))
      assert.match(conversation.frame, /1\/3/)
      assert.ok(!conversation.frame.includes("⭐"))
      const transcript = conversation.frame.split("\n").slice(1, conversation.layout[0].y).join("\n")
      assert.ok(transcript.includes(example.question))
      for (const suggestion of example.suggestions)
        assert.ok(transcript.includes(suggestion), "All three source suggestions remain visible")
      assert.equal(conversation.editors.find((editor) => editor.focused).text, example.prefix + example.query)
      assertSuggestionColors(conversation)
      child.write("\r")
      assert.equal(
        (await capture(`conversation-${example.language}-inserted`)).editors.find((editor) => editor.focused).text,
        example.prefix + example.suggestions[0],
      )
      assert.deepEqual(
        (await command("messages")).map((message) => message.id),
        before.map((message) => message.id),
      )

      await command("session", { text: example.librarySession })
      await command("conversation", { question: example.context, text: example.response })
      await command("onlyTab")
      await sleep(400)
      const contextMessages = await command("messages")
      for (const text of example.prompts.toReversed()) assert.equal((await command("save", { text })).status, "saved")
      await sleep(3500)
      child.write(`\x1b[200~${example.savedQuery}\x1b[201~`)
      const savedUnselected = await capture(`library-${example.language}-unselected`)
      assertSuggestionColors(savedUnselected, -1)
      assert.match(savedUnselected.frame, /↑↓ select/)
      child.write("\x1b[B")
      const saved = await capture(`library-${example.language}`)
      assert.equal(saved.layout.filter((menu) => menu.visible).length, 1)
      assert.deepEqual(
        saved.layout.find((menu) => menu.visible).rows.map((row) => row.height),
        [1, 2, 3],
      )
      for (const text of example.prompts) assert.ok(saved.frame.includes(`⭐ ${text.split("\n")[0]}`))
      assert.ok(!saved.frame.includes("💬"))
      assert.match(saved.frame, /1\/3/)
      assert.match(saved.frame, /\(4 lines\)/)
      assert.equal(saved.prompts.length, 3)
      const background = saved.frame.split("\n").slice(1, saved.layout[0].y).join("\n")
      for (const paragraph of example.response.split("\n\n"))
        assert.ok(background.includes(paragraph), "The task background remains visible above the suggestions")
      assert.equal(saved.editors.find((editor) => editor.focused).text, example.savedQuery)
      assertSuggestionColors(saved)
      child.write("\r")
      assert.equal(
        (await capture(`library-${example.language}-inserted`)).editors.find((editor) => editor.focused).text,
        example.prompts[0],
      )
      assert.deepEqual(
        (await command("messages")).map((message) => message.id),
        contextMessages.map((message) => message.id),
      )

      await command("session", { text: example.optimizeSession })
      await command("conversation", {
        question: example.optimizeQuestion,
        text: example.optimizeAnswer,
      })
      await command("onlyTab")
      await sleep(3500)
      const optimizeMessages = await command("messages")
      child.write(`\x1b[200~${example.optimizeDraft}\x1b[201~`)
      const optimizeUnselected = await capture(`optimize-${example.language}-unselected`)
      assertSuggestionColors(optimizeUnselected, -1)
      assert.match(optimizeUnselected.frame, /↑↓ select/)
      child.write("\x1b[B\x1b[B\x1b[B")
      const optimizeMenu = await capture(`optimize-${example.language}`)
      assert.equal(optimizeMenu.layout.filter((menu) => menu.visible).length, 1)
      assert.deepEqual(
        optimizeMenu.layout.find((menu) => menu.visible).rows.map((row) => row.height),
        [1, 1, 1, 1],
      )
      assert.ok(optimizeMenu.frame.includes("✨ Clarify & structure"))
      assert.ok(optimizeMenu.frame.includes("🔬 Deeper, not bigger"))
      assert.ok(optimizeMenu.frame.includes("🚀 A little delusional"))
      assert.ok(optimizeMenu.frame.includes("🤬 Swarm it! Zerg it!"))
      assert.ok(optimizeMenu.frame.includes("@felixrieseberg"))
      assert.ok(optimizeMenu.frame.includes("@poteto"))
      assert.ok(optimizeMenu.frame.includes("@xQc"))
      assert.ok(!optimizeMenu.frame.includes("from @felixrieseberg"))
      const optimizeRows = optimizeMenu.layout.find((menu) => menu.visible).rows
      assert.equal(optimizeRows[0].cells.length, 2, "Clarify & structure omits author attribution")
      assert.equal(optimizeRows[1].cells.length, 3, "Deeper, not bigger shows right-hand author column")
      assert.equal(optimizeRows[2].cells.length, 3, "A little delusional shows right-hand author column")
      assert.equal(optimizeRows[3].cells.length, 3, "Swarm it! Zerg it! shows right-hand author column")
      assert.equal(optimizeRows[1].cells[2].x, optimizeRows[2].cells[2].x, "Author column left-aligns attributions")
      assert.equal(optimizeRows[1].cells[2].x, optimizeRows[3].cells[2].x, "Author column aligns @xQc with @felixrieseberg")
      assert.match(optimizeMenu.frame, /enter optimize/)
      assert.match(optimizeMenu.frame, /3\/4/)
      assert.ok(!optimizeMenu.frame.includes("ctrl+s save"))
      const optimizeBackground = optimizeMenu.frame.split("\n").slice(1, optimizeMenu.layout[0].y).join("\n")
      assert.ok(optimizeBackground.includes(example.optimizeQuestion))
      assert.ok(optimizeBackground.includes(example.optimizeAnswer.split("\n\n")[0]))
      assert.equal(optimizeMenu.editors.find((editor) => editor.focused).text, example.optimizeDraft)
      assertSuggestionColors(optimizeMenu, 2)
      child.write("\r")
      let previewReady = false
      for (let attempt = 0; attempt < 30; attempt++) {
        await sleep(200)
        if ((await command("inspect")).frame.includes("enter replace")) {
          previewReady = true
          break
        }
      }
      assert.ok(previewReady, `Optimize preview dialog did not become ready for ${example.language}`)
      // Switch via Tab from cached Delusional (@poteto) to Zerg it (@xQc) so screenshots show both personas and the cached tab dot.
      child.write("\t")
      let swarmReady = false
      for (let attempt = 0; attempt < 30; attempt++) {
        await sleep(200)
        if ((await command("inspect")).frame.includes(example.optimizeFirstLine)) {
          swarmReady = true
          break
        }
      }
      assert.ok(swarmReady, `Swarm preview did not become ready for ${example.language}`)
      await sleep(250)
      const optimizePreview = await capture(`optimize-preview-${example.language}`)
      assert.match(optimizePreview.frame, /ocboom · Optimize prompt/)
      assert.match(optimizePreview.frame, /Swarm it! Zerg it!/)
      assert.ok(optimizePreview.frame.includes("🚀 Delusional ·"), "Previously generated tab displays cached marker")
      const previewLines = optimizePreview.frame.split("\n")
      const headerLine = previewLines.findIndex((line) => line.includes("ocboom · Optimize prompt"))
      const tabLine = previewLines.findIndex((line) => line.includes("✨ Clarify") && line.includes("🤬 Zerg it"))
      const modeTitleLine = previewLines.findIndex((line) => line.includes("Swarm it! Zerg it!"))
      assert.ok(
        headerLine >= 0 && tabLine > headerLine && modeTitleLine > tabLine,
        "Preview dialog renders header above tab bar and tab bar above active mode title",
      )
      assert.ok(optimizePreview.frame.includes(example.optimizeFirstLine))
      assert.ok(optimizePreview.frame.includes("mega cook") || optimizePreview.frame.includes("拉满猛干"))
      assert.ok(!optimizePreview.frame.includes("Agent A"), "xQc mode stays spoken-rant prose without PM bullet lists")
      assert.ok(!optimizePreview.frame.includes("Hidden swarm analysis"))
      assert.ok(!optimizePreview.frame.includes("@xQc"), "Preview metadata omits author attribution")
      assert.match(optimizePreview.frame, /✨ Clarify/)
      assert.match(optimizePreview.frame, /🔬 Deeper/)
      assert.match(optimizePreview.frame, /🚀 Delusional/)
      assert.match(optimizePreview.frame, /🤬 Zerg it/)
      assert.match(optimizePreview.frame, /esc discard/)
      assert.match(optimizePreview.frame, /ctrl\+e edit/)
      assert.match(optimizePreview.frame, /ctrl\+s save/)
      assert.match(optimizePreview.frame, /r regenerate/)
      assert.match(optimizePreview.frame, /enter replace/)
      const footerLine = optimizePreview.colors.find((line) =>
        line.spans.map((span) => span.text).join("").includes("enter replace"),
      )
      assert.ok(footerLine, "Optimize preview footer line rendered")
      const keySpan = footerLine.spans.find((span) => span.text.includes("enter"))
      const labelSpan = footerLine.spans.find((span) => span.text.includes("replace"))
      assert.ok(keySpan && labelSpan, "Dialog footer separates key and action spans")
      assert.ok(
        Math.max(...keySpan.fg.slice(0, 3)) > Math.max(...labelSpan.fg.slice(0, 3)),
        "Dialog footer key renders brighter than its action label",
      )
      child.write("\r")
      await sleep(300)
      assert.equal(
        (await capture(`optimize-${example.language}-applied`)).editors.find((editor) => editor.focused).text,
        example.optimizeOutput,
      )
      assert.deepEqual(
        (await command("messages")).map((message) => message.id),
        optimizeMessages.map((message) => message.id),
      )
    }
    await command("session", { text: "Preview a saved prompt" })
    await command("onlyTab")
    const multiline =
      "**Preview** the change.\n  Keep existing interfaces.\nCheck failures and retries.\nFinish with a regression test."
    await command("save", { text: multiline })
    await command("save", {
      text: "**Preview** the prompt.\n  Preserve formatting.",
    })
    await command("save", { text: "Preview the changes." })
    await sleep(3500)
    child.write("Preview")
    await capture("ui-multiline-unselected")
    child.write("\x1b[B")
    const folded = await capture("ui-multiline")
    assert.match(folded.frame, /4 lines/)
    assert.equal(folded.layout.find((menu) => menu.visible).rows.length, 3)
    assertSuggestionColors(folded)
    const themeConfig = JSON.parse(fs.readFileSync(path.join(root, "config", "opencode", "cli.json"), "utf8"))
    for (const [name, mode] of [
      ["opencode", "light"],
      ["dracula", "dark"],
      ["ocboom-flat", "dark"],
    ]) {
      themeConfig.theme = { name, mode }
      fs.writeFileSync(path.join(root, "config", "opencode", "cli.json"), JSON.stringify(themeConfig))
      await sleep(1000)
      const themed = await capture(`ui-multiline-${name}`)
      assertSuggestionColors(themed)
      if (name === "ocboom-flat") assert.deepEqual(themed.theme.background, themed.theme.alternate)
    }
    themeConfig.theme = { name: "opencode", mode: "dark" }
    fs.writeFileSync(path.join(root, "config", "opencode", "cli.json"), JSON.stringify(themeConfig))
    await sleep(1000)
    child.write("\r")
    assert.equal((await command("inspect")).editors.find((editor) => editor.focused).text, "Preview the changes.")
    await command("dispatch", { id: "ocboom.library" })
    await capture("ui-library")
    child.write("\r")
    await capture("ui-preview")
    child.write("\x05")
    await capture("ui-edit")
    await command("selectAll")
    child.write("\x7f\x13")
    await capture("ui-empty-error")
    fs.writeFileSync(
      path.join(root, "passed.json"),
      JSON.stringify(
        {
          host: "2.3.0",
          screenshots: 16,
          automatic: true,
          viewport,
          sizing: "startup-default",
          candidatesPerReadme: 3,
        },
        null,
        2,
      ),
    )
    if (copyDocs) {
      for (const name of [
        "conversation-en",
        "conversation-zh",
        "library-en",
        "library-zh",
        "optimize-en",
        "optimize-zh",
        "optimize-preview-en",
        "optimize-preview-zh",
      ]) {
        fs.copyFileSync(path.join(root, `${name}.png`), path.resolve("../../docs", `${name}.png`))
      }
    }
    console.log(`Native captures saved under ${path.relative(path.resolve("../.."), root)}.`)
    console.log(
      "README captures: eight default-size scenes with three candidates each; source isolation, insertion and no-send checks passed.",
    )
    return
  }
  if (process.argv.includes("--multiline")) {
    for (const item of (await command("inspect")).prompts) await command("remove", { id: item.id })
    await command("session")
    await command("conversation", {
      text: "Needle short.\n\n```ts\nNeedle()\n  run()\nfinish()\n```",
    })
    const alpha = "**Needle** alpha\n  second\nalpha end"
    const beta = "**Needle** beta\n  keep indentation\nhidden middle\nbeta ending"
    await command("save", { text: alpha })
    await command("save", { text: beta })
    await sleep(500)
    child.write("Needle")
    child.write("\x1b[24~")
    const initial = await capture("multiline-initial")
    const menu = initial.layout.find((menu) => menu.visible)
    assert.equal(menu.height, 9)
    assert.match(initial.frame, /\*\*Needle\*\* beta/)
    assert.match(initial.frame, /\.\.\. beta ending \(4 lines\)/)
    assert.match(initial.frame, /\d{2}:\d{2}/)
    assert.match(initial.frame, /↑↓ select/)
    assert.ok(!initial.frame.includes("Updated"))
    assertSuggestionColors(initial, -1)
    const second = menu.rows.filter((row) => row.cells.length >= 2)[1]
    assert.equal(second.height, 3)
    for (let line = 0; line < second.height; line++) {
      child.write(`\x1b[<0;${menu.x + 1};${second.y + line + 1}M\x1b[<0;${menu.x + 1};${second.y + line + 1}m`)
      const clicked = await capture(`multiline-marker-click-${line}`)
      assert.match(clicked.frame, /2\/4/)
      assert.equal(clicked.editors.find((editor) => editor.focused).text, "Needle")
      assertSuggestionColors(clicked, 1)
      child.write("\x1b[A")
      await sleep(150)
    }
    child.write(
      `\x1b[<0;${menu.x + menu.width};${second.y + second.height}M\x1b[<0;${menu.x + menu.width};${second.y + second.height}m`,
    )
    const rightClicked = await capture("multiline-right-edge-click")
    assert.match(rightClicked.frame, /2\/4/)
    assert.equal(rightClicked.editors.find((editor) => editor.focused).text, "Needle")
    assertSuggestionColors(rightClicked, 1)
    child.write("\x1b[A")
    await sleep(150)
    child.write(`\x1b[<0;${second.cells[1].x + 1};${second.y + 3}M\x1b[<0;${second.cells[1].x + 1};${second.y + 3}m`)
    const clicked = await capture("multiline-third-row-click")
    assert.equal(clicked.editors.find((editor) => editor.focused).text, "Needle")
    assert.match(clicked.frame, /2\/4/)
    assertSuggestionColors(clicked, 1)
    const insert = clicked.layout.find((menu) => menu.visible).footer.find((item) => item.id === "ocboom.footer.insert")
    child.write(`\x1b[<0;${insert.x + 1};${insert.y + 1}M\x1b[<0;${insert.x + 1};${insert.y + 1}m`)
    assert.equal((await capture("multiline-full-insertion")).editors.find((editor) => editor.focused).text, alpha)
    await command("selectAll")
    child.write("\x7fNeedle")
    child.write("\x1b[24~")
    child.write("\x1b[B")
    for (const [columns, rows] of [
      [100, 30],
      [60, 20],
      [40, 16],
    ]) {
      child.resize(columns, rows)
      const resized = await capture(`multiline-${columns}`)
      assert.equal(resized.layout.find((menu) => menu.visible).height, 9)
      assert.match(resized.frame, /1\/4/)
      assertSuggestionColors(resized)
      child.write("\x1b[B".repeat(3))
      const last = await capture(`multiline-last-${columns}`)
      assert.match(last.frame, /4\/4/)
      assert.equal(last.layout.find((menu) => menu.visible).height, 9)
      assertSuggestionColors(last, last.layout.find((menu) => menu.visible).rows.length - 1)
      child.write("\x1b[B")
      assertSuggestionColors(await capture(`multiline-unselected-${columns}`), -1)
      child.write("\x1b[B")
      await capture(`multiline-wrap-${columns}`)
    }
    const config = JSON.parse(fs.readFileSync(path.join(root, "config", "opencode", "cli.json"), "utf8"))
    for (const [name, mode] of [
      ["opencode", "light"],
      ["dracula", "dark"],
      ["ocboom-flat", "dark"],
    ]) {
      config.theme = { name, mode }
      fs.writeFileSync(path.join(root, "config", "opencode", "cli.json"), JSON.stringify(config))
      await sleep(1000)
      const themed = await capture(`multiline-${name}`)
      assertSuggestionColors(themed)
      assert.match(themed.frame, /1\/4/)
      if (name === "ocboom-flat") assert.deepEqual(themed.theme.background, themed.theme.alternate)
    }
    for (const rows of [10, 9]) {
      child.resize(40, rows)
      const low = await capture(`multiline-low-height-${rows}`)
      assert.equal(low.layout.find((menu) => menu.visible).rows[0].height, rows - 8)
      assert.match(low.frame, /enter/)
      assertSuggestionColors(low)
    }
    child.write("\r")
    assert.equal((await capture("multiline-low-inserted")).editors.find((editor) => editor.focused).text, beta)
    fs.writeFileSync(
      path.join(root, "passed.json"),
      JSON.stringify({ multiline: true, passedAt: new Date().toISOString() }),
    )
    console.log(
      "Multiline host checks: timestamps, stable eight-row viewport, third-row mouse selection, full insertion and responsive themes passed.",
    )
    return
  }
  if (process.argv.includes("--ui")) {
    await command("session")
    await sleep(400)
    child.write("A direct-save draft.")
    await command("dispatch", { id: "ocboom.save" })
    assert.match((await capture("ui-direct-save")).frame, /Save prompt/)
    child.write("\x13\x13")
    const saved = await capture("ui-save-return")
    assert.equal(saved.editors.find((editor) => editor.focused).text, "A direct-save draft.")
    assert.match(saved.frame, /Prompt saved/)
    assert.equal(saved.prompts.filter((prompt) => prompt.text === "A direct-save draft.").length, 1)
    const second = await command("save", {
      text: "**Second** readable prompt.\nOriginal formatting stays.",
    })
    const third = await command("save", { text: "Third prompt." })
    await command("dispatch", { id: "ocboom.library" })
    child.write("Second")
    const list = await capture("ui-readable-list")
    assert.ok(!list.frame.includes("**Second**"))
    child.write("\r")
    assert.match((await capture("ui-original-preview")).frame, /\*\*Second\*\*/)
    child.write("\x05")
    await capture("ui-edit-start")
    child.write("\x1b")
    assert.match((await capture("ui-edit-cancel-preview")).frame, /ctrl\+e edit/)
    child.write("\x1b")
    await capture("ui-return-list")
    child.write("\r")
    assert.match((await capture("ui-retained-selection")).frame, /\*\*Second\*\*/)
    child.write("\x1b")
    await sleep(250)
    child.write("\x04")
    assert.match((await capture("ui-delete-confirm")).frame, /Delete prompt/)
    child.write("\r")
    await capture("ui-after-delete")
    assert.ok(!(await command("inspect")).prompts.some((prompt) => prompt.id === second.prompt.id))
    child.write("\r")
    assert.match((await capture("ui-delete-neighbor")).frame, /A direct-save draft/)
    child.write("\x1b")
    await sleep(200)
    child.write("\x1b")
    await command("remove", { id: third.prompt.id })
    for (const size of [
      [100, 30],
      [60, 20],
      [40, 16],
    ]) {
      child.resize(...size)
      await command("dispatch", { id: "ocboom.library" })
      const list = await capture(`ui-library-${size[0]}`)
      if (size[0] === 100)
        assert.match(list.frame, /New ctrl\+a.*Delete ctrl\+d.*Insert ctrl\+r/, "Library actions share one footer row")
      child.write("\r")
      const body = await capture(`ui-preview-${size[0]}`)
      assert.match(body.frame, /ctrl\+r insert/)
      assert.match(body.frame, /esc back/)
      child.write("\x05")
      await capture(`ui-edit-${size[0]}`)
      await command("selectAll")
      child.write("\x7f\x13")
      const error = await capture(`ui-error-${size[0]}`)
      assert.match(error.frame, /Enter some prompt/)
      assert.match(error.frame, /ctrl\+s save/)
      assert.match(error.frame, /esc cancel/)
      child.write("Revised prompt")
      child.write("\x13")
      await capture(`ui-saved-${size[0]}`)
      child.write("\x1b")
      await sleep(200)
      child.write("\x1b")
      await sleep(200)
    }
    await command("dispatch", { id: "ocboom.library" })
    await sleep(250)
    child.write("\x05")
    await capture("ui-conflict-start")
    const edited = (await command("inspect")).prompts.find((prompt) => prompt.text === "Revised prompt")
    await command("remoteEdit", { id: edited.id })
    child.write(" local\x13")
    const conflict = await capture("ui-conflict-40")
    assert.match(conflict.frame, /another\s+terminal/)
    assert.match(conflict.frame, /ctrl\+o save as new/)
    child.write("\x0f")
    assert.match((await capture("ui-conflict-saved-as-new")).frame, /local/)
    child.write("\x1b")
    await sleep(250)
    child.write("\x1b")
    await command("libraryNoTarget")
    assert.ok(!(await capture("ui-no-target-list")).frame.includes("Insert"))
    child.write("\r")
    assert.ok(!(await capture("ui-no-target-preview")).frame.includes("ctrl+r insert"))
    child.write("\x1b")
    await sleep(250)
    child.write("\x1b")
    child.resize(100, 30)
    await command("historyMode", { text: "fail" })
    await command("conversation", {
      text: "| Task | State |\n| --- | --- |\n| Build | Ready |\n\nReady to review.\n\n```ts\nReady()\nfinish()\n```",
    })
    await sleep(200)
    child.write("Ready")
    child.write("\x1b[24~")
    const loading = await capture("ui-history-loading")
    assert.match(loading.frame, /Loading history/)
    await sleep(2000)
    const failed = await capture("ui-history-failed")
    assert.match(failed.frame, /History incomplete/)
    assert.equal(failed.layout.find((menu) => menu.visible).height, loading.layout.find((menu) => menu.visible).height)
    child.write("\x1b[B")
    assert.equal(
      (await capture("ui-history-selected")).layout.find((menu) => menu.visible).height,
      failed.layout.find((menu) => menu.visible).height,
    )
    await command("historyMode", { text: "normal" })
    child.write("\x1b")
    await sleep(200)
    child.write("\x1b[24~")
    assert.ok(!(await capture("ui-history-retry")).frame.includes("History incomplete"))
    fs.writeFileSync(path.join(root, "passed.json"), JSON.stringify({ ui: true, passedAt: new Date().toISOString() }))
    console.log(
      "UI flows: direct save, readable list, preview return, deletion neighbor, responsive dialogs and history feedback passed.",
    )
    return
  }
  if (direct) {
    child.write("\x10")
    await sleep(200)
    child.write("Open prompt library")
    await sleep(200)
    child.write("\r")
    assert.match((await capture("direct-package-library")).frame, /Prompt library/)
    child.write("\x1b")
    await sleep(200)
    child.write("Prefix suffix")
    await sleep(200)
    await command("select")
    child.write("\x10")
    await sleep(200)
    child.write("Save selection")
    await sleep(200)
    child.write("\r")
    const selection = await capture("direct-save-selection")
    assert.match(selection.frame, /Save prompt/)
    assert.ok(selection.editors.some((editor) => editor.text === "Prefix"))
    child.write("\x1b")
    await sleep(300)
    child.write("\x10")
    await sleep(200)
    child.write("Open prompt library")
    await sleep(200)
    child.write("\r")
    await sleep(250)
    child.write("Review the changes")
    await sleep(200)
    child.write("\x12")
    const replaced = await capture("direct-replace-selection")
    assert.ok(replaced.editors.find((editor) => editor.focused).text.endsWith(" suffix"))
    assert.ok(!replaced.editors.find((editor) => editor.focused).text.startsWith("Prefix"))
    await command("selectAll")
    child.write("\x7f")
    const pasted = Array.from({ length: 40 }, (_, i) => `Pasted fixture line ${i}`).join("\n")
    child.write(`\x1b[200~${pasted}\x1b[201~`)
    await sleep(250)
    child.write("\x10")
    await sleep(200)
    child.write("Save current prompt")
    await sleep(200)
    child.write("\r")
    assert.ok((await capture("direct-save-paste")).editors.some((editor) => editor.text.trim() === pasted))
    child.write("\x13")
    await sleep(250)
    assert.ok((await capture("direct-save-return")).editors.find((editor) => editor.focused))
    await command("dispatch", { id: "ocboom.library" })
    await sleep(250)
    child.write("Pasted fixture line")
    await sleep(250)
    child.write("\r")
    await sleep(250)
    child.write("\x1b[6~\x1b[6~")
    assert.match((await capture("direct-scroll-body")).frame, /Pasted fixture line 39/)
    child.write("\x1b")
    await sleep(250)
    child.write("\x04")
    const deleting = await capture("direct-delete-summary")
    assert.match(deleting.frame, /Delete prompt/)
    assert.match(deleting.frame, /Pasted fixture line 0/)
    assert.ok(!deleting.frame.includes("Pasted fixture line 39"))
    child.write("\x1b")
    await sleep(250)
    child.write("\x1b")
    await sleep(250)
    await command("selectAll")
    child.write("\x7f")
    child.write("rev")
    // Closing Prompt library when no popup was open must not arm a 3s cooldown: auto-complete opens immediately.
    assert.match((await capture("direct-package-suggestions-auto")).frame, /↑↓ select/)
    child.write("\x1b[24~")
    await sleep(200)
    child.write("\x1b[24~")
    assert.match((await capture("direct-package-suggestions")).frame, /↑↓ select/)
    child.write("\x1b[B")
    assert.match((await capture("direct-package-suggestions-selected")).frame, /enter insert/)
    child.write("\x1b")
    await sleep(150)
    await command("selectAll")
    child.write("\x7f")
    await sleep(3200)
    child.resize(40, 20)
    child.write("\x1b[200~第一行说明。\n审查\x1b[201~")
    const narrow = await capture("direct-chinese-multiline-narrow")
    assert.ok(narrow.layout.some((menu) => menu.visible))
    assert.ok(narrow.layout[0].x + narrow.layout[0].width <= 40)
    assert.ok(narrow.layout[0].y + narrow.layout[0].height <= narrow.editors.find((editor) => editor.focused).y)
    assert.match(narrow.frame, /↑↓/)
    child.write("\x7f")
    assert.ok((await capture("direct-below-threshold")).layout.every((menu) => !menu.visible))
    child.write("\x1b[24~")
    assert.ok((await capture("direct-manual-short-query")).layout.some((menu) => menu.visible))
    child.write("\x1b[B")
    await sleep(150)
    child.write("\r")
    assert.equal(
      (await capture("direct-chinese-inserted")).editors.find((editor) => editor.focused).text,
      "第一行说明。\n审查这些改动，保留现有行为。\n  const value = 1",
    )
    fs.writeFileSync(
      path.join(root, "config", "opencode", "cli.json"),
      JSON.stringify({
        plugins: [pathToFileURL(path.resolve("dist/integration")).href],
      }),
    )
    await sleep(1000)
    const removed = await capture("direct-package-unloaded")
    assert.deepEqual(removed.menus, [])
    assert.ok(!removed.commands.includes("ocboom.library"))
    for (const id of ["ocboom.optimize", "ocboom.deepen", "ocboom.ambitious", "ocboom.rage"])
      assert.ok(!removed.commands.includes(id), `Command removed on disable: ${id}`)
    console.log("Official host: extracted package loaded directly; commands and menus removed on disable.")
    return
  }
  const before = await command("inspect")
  assert.equal(before.prompts.find((item) => item.id === "legacy").text, "Legacy body preserved.")
  await command("dispatch", { id: "ocboom.library" })
  await sleep(250)
  child.write("zzzzlegacyalias")
  const legacy = await capture("legacy-title-not-searchable")
  assert.ok(!legacy.frame.includes("Legacy body preserved"))
  child.write("\x1b")
  await sleep(250)
  const migrated = await command("editLegacy")
  assert.equal(migrated.status, "saved")
  assert.equal(migrated.prompt.id, "legacy")
  assert.equal(migrated.prompt.text, "Legacy body preserved.")
  assert.ok(!("title" in migrated.prompt))
  await command("dispatch", { id: "ocboom.library" })
  await sleep(250)
  child.write("\x01")
  const fresh = await capture("new-body-only-form")
  assert.match(fresh.frame, /New prompt/)
  assert.ok(!fresh.frame.includes("Title"))
  assert.equal(fresh.editors.find((editor) => editor.focused).text, "")
  child.write("\x13")
  assert.match((await capture("empty-body-validation")).frame, /Enter some prompt text/)
  child.write("A body-only prompt.")
  child.write("\x13")
  await capture("body-only-saved")
  const created = (await command("inspect")).prompts.find((prompt) => prompt.text === "A body-only prompt.")
  assert.ok(created && !("title" in created))
  child.write("\x1b")
  await sleep(250)
  child.write("\x1b")
  await sleep(250)
  await command("remove", { id: created.id })
  if (!before.automatic) await command("dispatch", { id: "ocboom.automatic" })
  await command("session")
  await sleep(400)
  for (const item of before.prompts) await command("remove", { id: item.id })
  const alternate = await command("save", {
    text: "Review alternate suggestion.",
  })
  await command("save", {
    text: "Review the changes carefully.\nPreserve existing behavior.",
  })
  await sleep(3200)
  child.write("rev")
  const preview = await capture("automatic-menu")
  assert.equal(preview.layout.filter((menu) => menu.visible).length, 1)
  assert.equal(preview.layout[0].height, 4)
  const anchor = preview.editors.find((editor) => editor.focused).ancestors[2]
  assert.equal(preview.layout[0].x, anchor.x)
  assert.equal(preview.layout[0].width, anchor.width)
  assert.equal(preview.layout[0].rows[0].cells[0].x, anchor.x + 2)
  assert.equal(preview.layout[0].y + preview.layout[0].height, anchor.y)
  assert.match(preview.frame, /┃  rev/)
  const darkBackground = assertSuggestionColors(preview, -1)
  assert.match(preview.frame, /↑↓ select/)
  child.write("\x1b[B")
  assertSuggestionColors(await capture("arrow-first"), 0)
  child.write("\x1b[A")
  assertSuggestionColors(await capture("arrow-back-unselected"), -1)
  child.write("\x1b[A")
  assertSuggestionColors(await capture("arrow-up-last"), 1)
  child.write("\x1b[B")
  assertSuggestionColors(await capture("arrow-down-unselected"), -1)
  child.write("\x1b[B\x1b[B")
  assertSuggestionColors(await capture("arrow-selected"), 1)
  child.write("\r")
  assert.equal(
    (await capture("arrow-inserted")).editors.find((editor) => editor.focused).text,
    "Review alternate suggestion.",
  )
  assert.equal((await command("messages")).filter((message) => message.type === "user").length, 0)
  await command("remove", { id: alternate.prompt.id })
  await command("selectAll")
  child.write("\x7f")
  await sleep(3200)
  child.write("rev")
  await capture("automatic-again")
  const rows = (await command("inspect")).frame.split("\n")
  const row = rows.findIndex((line) => line.includes("⭐ Review the changes"))
  assert.ok(row >= 0)
  const column = rows[row].indexOf("Review the changes") + 1
  child.write(`\x1b[<0;${column};${row + 1}M\x1b[<0;${column};${row + 1}m`)
  assert.match((await capture("selecting")).frame, /enter insert/)
  assert.equal((await command("inspect")).editors.find((editor) => editor.focused).text, "rev")
  child.write("\r")
  assert.equal(
    (await capture("inserted")).editors[0].text,
    "Review the changes carefully.\nPreserve existing behavior.",
  )
  child.write("\x10")
  await sleep(200)
  child.write("Open prompt library")
  await sleep(200)
  child.write("\r")
  assert.match((await capture("library")).frame, /Prompt library/)
  child.write("\r")
  assert.match((await capture("body-preview")).frame, /Preserve existing behavior/)
  child.write("\x05")
  assert.match((await capture("edit-form")).frame, /Edit prompt/)
  assert.equal(
    (await command("inspect")).editors.find((editor) => editor.focused).text,
    "Review the changes carefully.\nPreserve existing behavior.",
  )
  child.write("\x13")
  await capture("saved-form")
  child.write("\x12")
  const reused = await capture("library-insert")
  assert.equal(
    reused.editors[0].text,
    "Review the changes carefully.\nPreserve existing behavior.Review the changes carefully.\nPreserve existing behavior.",
  )
  assert.equal(
    (
      await command("save", {
        text: "Review the changes carefully.\nPreserve existing behavior.",
      })
    ).status,
    "duplicate",
  )
  assert.equal((await command("conflict")).status, "conflict")
  assert.ok((await command("inspect")).prompts.every((prompt) => !("title" in prompt)))
  await command("dispatch", { id: "ocboom.library" })
  await sleep(200)
  child.write("\x05")
  await sleep(200)
  child.write("changed")
  child.write("\x1b")
  assert.match((await capture("discard-confirm")).frame, /Discard unsaved changes/)
  child.write("\x1b")
  assert.match((await capture("retained-form")).frame, /changed/)
  fs.renameSync(storage, storage + ".backup")
  fs.mkdirSync(storage)
  child.write("\x13")
  const failed = await capture("failed-save")
  assert.match(failed.frame, /Could not save/)
  assert.match(failed.frame, /changed/)
  fs.rmdirSync(storage)
  fs.renameSync(storage + ".backup", storage)
  child.write("\x13")
  await sleep(300)
  child.write("\x1b")
  await sleep(250)
  child.write("\x1b")
  await sleep(250)
  await command("session")
  await sleep(400)
  child.write("zzzzzzzzzz")
  child.write("\x1b[24~")
  const empty = await capture("empty-menu")
  assert.match(empty.frame, /No matching suggestions/)
  assertSuggestionColors(empty, -1)
  child.write("\r")
  await sleep(500)
  assert.ok((await capture("empty-enter")).layout.every((menu) => !menu.visible))
  assert.equal((await command("messages")).filter((message) => message.type === "user").at(-1).text, "zzzzzzzzzz")
  await command("session")
  await sleep(400)
  child.write("rev")
  await sleep(3200)
  child.write("i")
  const sendPreview = await capture("send-preview")
  assert.match(sendPreview.frame, /Review the changes/)
  assertSuggestionColors(sendPreview, -1)
  child.write("\r")
  await sleep(500)
  assert.ok((await capture("send-unselected-enter")).layout.every((menu) => !menu.visible))
  assert.equal((await command("messages")).filter((message) => message.type === "user").at(-1).text, "revi")
  await command("session")
  await sleep(400)
  child.write("rev")
  child.write("\x1b[24~")
  assertSuggestionColors(await capture("manual-unselected"), -1)
  child.write("\x1b[B")
  assertSuggestionColors(await capture("manual-selected"), 0)
  child.write("i")
  assertSuggestionColors(await capture("manual-edit-resets-selection"), -1)
  child.write("\r")
  await sleep(500)
  assert.ok((await capture("manual-unselected-enter")).layout.every((menu) => !menu.visible))
  assert.equal((await command("messages")).filter((message) => message.type === "user").at(-1).text, "revi")
  for (const trigger of ["/", "@"]) {
    await command("selectAll")
    child.write("\x7f" + trigger)
    const native = await capture(trigger === "/" ? "native-slash" : "native-mention")
    assert.ok(native.layout.every((menu) => !menu.visible))
    child.write("\x1b")
    await sleep(150)
  }
  await command("selectAll")
  child.write("\x7f")
  await command("dispatch", { id: "ocboom.library" })
  await sleep(300)
  child.write("\x12")
  await capture("after-session-library")
  await command("dispatch", { id: "ocboom.library" })
  await sleep(200)
  await command("session")
  await sleep(300)
  child.write("\x12")
  assert.match((await capture("stale-library")).frame, /draft changed/)
  await command("conversation")
  await sleep(500)
  child.write("uni")
  await sleep(200)
  child.write("\x1b[24~")
  assert.match((await capture("conversation")).frame, /💬 Unicode snippets remain reusable/)
  child.write("\x1b[B")
  await sleep(150)
  child.write("\r")
  assert.equal(
    (await capture("conversation-insert")).editors.find((editor) => editor.focused).text,
    "Unicode snippets remain reusable.",
  )
  const historySession = await command("conversation", historyFixture)
  await sleep(1200)
  const recent = await command("messages")
  assert.equal(recent.length, 20, "Host transcript starts with a single page")
  assert.ok(recent.every((message) => message.type === "user" && message.text.startsWith("Later message")))
  child.write("Earlyanswer")
  child.write("\x1b[24~")
  assert.match((await capture("full-history-early-answer")).frame, /💬 Earlyanswer:/)
  child.write("\x1b[B")
  await sleep(150)
  child.write("\r")
  assert.equal(
    (await capture("full-history-insert")).editors.find((editor) => editor.focused).text,
    "Earlyanswer: disable Save while the request is pending.",
  )
  await command("selectAll")
  child.write("\x7fOriginalrequest")
  child.write("\x1b[24~")
  assert.match((await capture("full-history-early-user")).frame, /💬 Originalrequest:/)
  child.write("\x1b")
  assert.deepEqual(await command("historyCheck"), {
    partial: 200,
    retry: true,
    cancellation: true,
    revert: true,
    liveStore: true,
  })
  for (const [query, expected] of [
    ["Earlytable", "Earlytable: add a regression test."],
    ["earlycode", "earlycode = 1\n  run(earlycode)"],
  ]) {
    await command("selectAll")
    child.write("\x7f" + query)
    child.write("\x1b[24~")
    const result = await capture(`full-history-${query}`)
    assert.ok(result.frame.includes(query))
    if (query === "earlycode") {
      assert.match(result.frame, /run\(earlycode\)/)
      assert.ok(!result.frame.includes("2 lines"))
    }
    child.write("\x1b[B")
    await sleep(150)
    child.write("\r")
    assert.equal((await capture(`${query}-inserted`)).editors.find((editor) => editor.focused).text, expected)
  }
  await command("session")
  await sleep(400)
  child.write("Earlyanswer")
  child.write("\x1b[24~")
  const isolated = await capture("full-history-session-isolation")
  assert.ok(!isolated.frame.includes("💬 Earlyanswer:"))
  await command("navigate", { id: historySession })
  await command("session")
  await sleep(1000)
  child.write("Earlyanswer")
  child.write("\x1b[24~")
  assert.ok(!(await capture("full-history-cancelled-load")).frame.includes("💬 Earlyanswer:"))
  child.write("\x1b")
  await command("conversation", {
    text: Array.from({ length: 26 }, (_, i) => `Browse candidate ${i}.`).join("\n\n"),
  })
  await sleep(500)
  child.write("Browse")
  child.write("\x1b[24~")
  await capture("browse-all-start")
  child.write("\x1b[B".repeat(9))
  const ninth = await capture("browse-ninth")
  assert.match(ninth.frame, /9\/26/)
  assert.equal(ninth.layout.find((menu) => menu.visible).rows.length, 8)
  assert.equal(ninth.layout.find((menu) => menu.visible).height, 9)
  assertSuggestionColors(ninth, 7)
  const added = await command("save", { text: "Browse newly saved prompt." })
  assert.match((await capture("browse-selection-retained")).frame, /10\/27/)
  await command("remove", { id: added.prompt.id })
  assert.match((await capture("browse-selection-retained-after-remove")).frame, /9\/26/)
  child.write("\x1b")
  await command("conversation", { text: "Review this change." })
  await sleep(500)
  child.write("Review this KEEP THIS TAIL")
  await command("cursor", { cursor: 11 })
  child.write("\x1b[24~")
  assert.match((await capture("phrase-right-tail")).frame, /↑↓ select/)
  child.write("\x1b[B")
  assert.match((await capture("phrase-right-tail-selected")).frame, /enter insert/)
  child.write("\r")
  assert.equal(
    (await capture("phrase-right-tail-inserted")).editors.find((editor) => editor.focused).text,
    "Review this change. KEEP THIS TAIL",
  )
  const other = path.join(root, "other-project")
  fs.mkdirSync(other, { recursive: true })
  execFileSync("git", ["init", "--quiet", other])
  fs.writeFileSync(path.join(other, "control.json"), JSON.stringify({ seq: 0, cmd: "inspect" }))
  fs.writeFileSync(path.join(other, "result.json"), "{}")
  const second = pty.spawn(process.env.OPENCODE_BIN || "opencode", ["--standalone"], {
    name: "xterm-256color",
    cols: 80,
    rows: 30,
    cwd: other,
    env: { ...env, OCBOOM_TEST_ROOT: other },
  })
  additional.push(second)
  second.onData(() => {})
  await sleep(4500)
  assert.equal((await command("inspect", {}, other)).prompts.length, (await command("inspect")).prompts.length)
  await Promise.all([command("save", { text: "Concurrent A" }), command("save", { text: "Concurrent B" }, other)])
  await sleep(800)
  for (const directory of [root, other]) {
    const state = await command("inspect", {}, directory)
    assert.ok(state.prompts.some((item) => item.text === "Concurrent A"))
    assert.ok(state.prompts.some((item) => item.text === "Concurrent B"))
  }
  const config = JSON.parse(fs.readFileSync(path.join(root, "config", "opencode", "cli.json"), "utf8"))
  await command("save", {
    text: "Review this diff for bugs and missing tests. Explain each issue and suggest a fix.",
  })
  await command("conversation", {
    text: "Review the retry logic and add a regression test for repeated requests.",
  })
  await sleep(500)
  child.write("rev")
  child.write("\x1b[24~")
  const mixed = await capture("mixed-sources-dark")
  assert.match(mixed.frame, /💬 Review/)
  assert.match(mixed.frame, /⭐ Review/)
  assertSuggestionColors(mixed, -1)
  config.theme = { mode: "light" }
  fs.writeFileSync(path.join(root, "config", "opencode", "cli.json"), JSON.stringify(config))
  await command("selectAll")
  child.write("\x7f")
  child.write("rev")
  await sleep(500)
  if (!(await command("inspect")).layout.some((menu) => menu.visible)) child.write("\x1b[24~")
  child.resize(80, 30)
  const resized = await capture("light-resized")
  assert.ok(resized.layout.some((menu) => menu.visible))
  assert.ok(resized.layout[0].x + resized.layout[0].width <= 80)
  assert.ok(resized.layout[0].y + resized.layout[0].height <= resized.editors.find((editor) => editor.focused).y)
  assert.notDeepEqual(assertSuggestionColors(resized, -1), darkBackground, "Light theme changes the surface")
  assert.match(resized.frame, /💬 Review/)
  assert.match(resized.frame, /⭐ Review/)
  child.resize(40, 20)
  const narrow = await capture("mixed-sources-narrow")
  assert.match(narrow.frame, /💬 Review/)
  assert.match(narrow.frame, /⭐ Review/)
  await command("save", {
    text: "审查这次改动，找出潜在问题和遗漏的测试，并逐项说明修复建议。",
  })
  child.write("\x1b")
  await sleep(150)
  await command("selectAll")
  child.write("\x7f审查")
  child.write("\x1b[24~")
  assert.match((await capture("chinese-emoji-narrow")).frame, /⭐ 审查/)
  child.resize(80, 30)
  config.theme.mode = "dark"
  fs.writeFileSync(path.join(root, "config", "opencode", "cli.json"), JSON.stringify(config))
  await sleep(800)
  assert.deepEqual(assertSuggestionColors(await capture("dark-switched"), -1), darkBackground)
  child.resize(110, 40)
  await command("home")
  await sleep(400)
  await command("selectAll")
  child.write("\x7fmessy home draft boom")
  const boomHome = await capture("optimize-home-menu")
  assert.match(boomHome.frame, /✨ Clarify & structure/)
  assert.match(boomHome.frame, /🔬 Deeper, not bigger/)
  assert.match(boomHome.frame, /🚀 A little delusional/)
  assert.match(boomHome.frame, /🤬 Swarm it! Zerg it!/)
  assertSuggestionColors(boomHome, -1)
  child.write("\x1b[B")
  const boomSelected = await capture("optimize-home-selected")
  assert.match(boomSelected.frame, /enter optimize/)
  assert.ok(!boomSelected.frame.includes("ctrl+s save"))
  assertSuggestionColors(boomSelected, 0)
  child.write("\r")
  await sleep(1000)
  const homePreview = await capture("optimize-home-preview")
  assert.match(homePreview.frame, /Clarified prompt output/)
  assert.match(homePreview.frame, /enter replace/)
  child.write("\x13")
  await sleep(300)
  const homeSaved = await capture("optimize-home-saved")
  assert.ok(homeSaved.prompts.some((prompt) => prompt.text === "Clarified prompt output"))
  assert.match(homeSaved.frame, /enter replace/, "Ctrl+S saves without closing preview dialog")
  child.write("\x05")
  await sleep(200)
  child.write(" edited")
  await sleep(150)
  child.write("\x12")
  await sleep(250)
  assert.equal(
    (await capture("optimize-home-applied")).editors.find((editor) => editor.focused).text,
    "Clarified prompt output edited",
  )

  await command("session")
  await sleep(300)
  await command("conversation", { text: "Previous retry context." })
  await sleep(3200)
  const beforeOptimizeMsgs = await command("messages")
  await command("selectAll")
  child.write("\x7ffix that retry boom")
  await sleep(450)
  child.write("\x1b[B\x1b[B")
  await sleep(150)
  child.write("\r")
  await sleep(700)
  const deeperPreview = await capture("optimize-deeper-preview")
  assert.match(deeperPreview.frame, /Deepened prompt output/)
  assert.ok(!deeperPreview.frame.includes("Hidden step 1-4 analysis"))
  child.write("\r")
  await sleep(250)
  assert.equal(
    (await capture("optimize-deeper-applied")).editors.find((editor) => editor.focused).text,
    "Deepened prompt output",
  )
  assert.equal((await command("messages")).length, beforeOptimizeMsgs.length)

  await command("selectAll")
  await sleep(3200)
  child.write("\x7fDELAY_ABORT boom")
  await sleep(450)
  child.write("\x1b[B")
  await sleep(100)
  child.write("\r")
  await sleep(300)
  const loadingDialog = await capture("optimize-loading")
  assert.match(loadingDialog.frame, /Clarifying draft/)
  assert.match(loadingDialog.frame, /esc cancel/)
  child.write("\x1b")
  await sleep(250)
  assert.equal(
    (await capture("optimize-aborted")).editors.find((editor) => editor.focused).text,
    "DELAY_ABORT boom",
  )

  await command("selectAll")
  await sleep(3200)
  child.write("\x7fFAIL_ONCE boom")
  await sleep(450)
  child.write("\x1b[B\x1b[B\x1b[B")
  await sleep(100)
  child.write("\r")
  await sleep(500)
  const failedDialog = await capture("optimize-error")
  assert.match(failedDialog.frame, /Optimization failed/)
  assert.match(failedDialog.frame, /enter retry/)
  child.write("\r")
  await sleep(600)
  const retried = await capture("optimize-retried")
  assert.match(retried.frame, /Ambitious prompt output/)
  assert.ok(!retried.frame.includes("Hidden delusional analysis"))
  child.write("\r")
  await sleep(250)
  assert.equal(
    (await capture("optimize-ambitious-applied")).editors.find((editor) => editor.focused).text,
    "Ambitious prompt output",
  )

  await command("selectAll")
  child.write("\x7fpalette draft")
  await command("dispatch", { id: "ocboom.ambitious" })
  await sleep(600)
  const palettePreview = await capture("optimize-palette")
  assert.match(palettePreview.frame, /Ambitious prompt output/)
  assert.ok(!palettePreview.frame.includes("Hidden delusional analysis"))
  child.write("\x1b")
  await sleep(200)
  assert.equal(
    (await capture("optimize-palette-discarded")).editors.find((editor) => editor.focused).text,
    "palette draft",
  )

  await command("dispatch", { id: "ocboom.rage" })
  await sleep(600)
  const ragePreview = await capture("optimize-rage-palette")
  assert.match(ragePreview.frame, /ocboom · Optimize prompt/)
  assert.match(ragePreview.frame, /Swarm it! Zerg it!/)
  assert.match(ragePreview.frame, /Rage prompt output/)
  assert.ok(!ragePreview.frame.includes("Hidden swarm analysis"))
  const rageLines = ragePreview.frame.split("\n")
  const rageHeaderRow = rageLines.findIndex((line) => line.includes("ocboom · Optimize prompt"))
  const rageTabRow = rageLines.findIndex((line) => line.includes("✨ Clarify") && line.includes("🤬 Zerg it"))
  const rageTitleRow = rageLines.findIndex((line) => line.includes("Swarm it! Zerg it!"))
  assert.ok(
    rageHeaderRow >= 0 && rageTabRow > rageHeaderRow && rageTitleRow > rageTabRow,
    "Preview dialog orders header -> tab bar -> active mode title",
  )
  const countBeforeTab = optimizeRequests.length
  // Tab switches from rage -> clarify (fetches once), Shift+Tab returns to rage (served from cache without a new request).
  child.write("\t")
  await sleep(600)
  const tabbedClarify = await capture("optimize-tabbed-clarify")
  assert.match(tabbedClarify.frame, /ocboom · Optimize prompt/)
  assert.match(tabbedClarify.frame, /Clarify & structure/)
  assert.ok(tabbedClarify.frame.includes("🤬 Zerg it ·"))
  assert.match(tabbedClarify.frame, /Clarified prompt output/)
  assert.equal(optimizeRequests.length, countBeforeTab + 1)
  child.write("\x1b[Z")
  await sleep(250)
  const tabbedBackRage = await capture("optimize-tabbed-back-rage")
  assert.match(tabbedBackRage.frame, /ocboom · Optimize prompt/)
  assert.match(tabbedBackRage.frame, /Swarm it! Zerg it!/)
  assert.match(tabbedBackRage.frame, /Rage prompt output/)
  assert.equal(optimizeRequests.length, countBeforeTab + 1, "Returning to a previously generated mode reuses the dialog cache")
  // Pressing r regenerates the active mode even when cached.
  child.write("r")
  await sleep(600)
  assert.equal(optimizeRequests.length, countBeforeTab + 2, "Regenerate bypasses cache and re-runs the active mode")
  child.write("\x1b")
  await sleep(200)
  assert.equal(
    (await capture("optimize-rage-discarded")).editors.find((editor) => editor.focused).text,
    "palette draft",
  )
  assert.ok(optimizeRequests.length >= 7)

  const loaded = await command("inspect")
  for (const id of ["ocboom.optimize", "ocboom.deepen", "ocboom.ambitious", "ocboom.rage"])
    assert.ok(loaded.commands.includes(id), `Command registered while loaded: ${id}`)
  await command("dispatch", { id: "ocboom.library" })
  await sleep(300)
  config.plugins = []
  fs.writeFileSync(path.join(root, "config", "opencode", "cli.json"), JSON.stringify(config))
  await sleep(1200)
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, "disposed.json"), "utf8")).menus, [])
  fs.writeFileSync(
    path.join(root, "passed.json"),
    JSON.stringify(
      {
        host: "2.3.0",
        concurrentProjects: 2,
        passedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
  )
  console.log(
    "Official host: automatic completion, insertion, library CRUD form, reuse, duplicate and conflict checks passed.",
  )
}
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    if (fs.existsSync(storage + ".backup")) {
      if (fs.existsSync(storage)) fs.rmdirSync(storage)
      fs.renameSync(storage + ".backup", storage)
    }
    if (screenshots && fs.existsSync(path.join(root, "window.json"))) console.log(terminal("close").trim())
    if (optimizeServer) optimizeServer.close()
    if (!screenshots && child && !exited) process.kill(child.pid)
    for (const process of additional) global.process.kill(process.pid)
    process.exit(process.exitCode ?? 0)
  })
