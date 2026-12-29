# Changelog

## v1.2.4 (2026-12-29)

- 修复 `lib/bridge.js` 生命周期与引用计数问题：`SdkBridge` 在 `dispose()` 后不再允许后续请求拉起僵尸工作进程；`acquireBridge().release()` 改为幂等，避免重复释放误销毁其他使用方的共享桥接；关闭子进程期间保留错误监听。
- 修复 `lib/search.js` / `lib/presentation.js` / `index.js` 边界与排序问题：支持解码全部 13 种官方 Everything SDK 排序（避免扩展排序触发意外报错），`searchCardMeta` 与前端卡片同步保留并翻译这些排序名；修正 `formatBytes()` 在 `1023.5` 边界进位为 `1024 KB` 的问题；加固 `presentCall` 与 `presentationMeta` 对空/负数输入的容错。
- 加固 `lib/service.js` 与 `sdk-worker.cjs` 错误与信号处理：`launch()` 清理多余事件监听，`waitForStart()` 立即响应已取消信号，`search()` 补齐错误与提示间标点，`status()` 规范化非 `Error` 抛出与非字符串错误码以满足输出 schema。
- 修复 `client.js` 卡片与设置页交互问题：缺少 `configForms` 表单时安全返回空并防止开关双击并发提交；`SearchHit` 管理复制提示定时器避免竞态与泄漏、收起路径重置手动复制提示、盘符根目录不重复追加 `/`；修正无 `inspect` 错误卡无法展开、空内容卡片渲染空 `.dpe-io` 边框、空快照误报筛选未命中、页码钳位、重复路径 key 冲突及 `CardBoundary` 跨调用复位。
- 补充全套回归测试并在本机 Everything `1.4.1.1032` 上复验通过；README（中/英）中的固定版本示例同步更新到 1.2.4。

## v1.2.3 (2026-12-27)

- 适配 DSH 0.4.0-rc.1：`engines.dsh` 上限由 `<0.4.0-0` 放宽到 `<0.5.0-0`。核对 0.4.0-rc.1 变更后确认本插件未受破坏性改动影响——工具注册、`output.presentationMeta`、`Config` 实时配置 schema、`tool.call.toolview` 卡片槽位、`InspectButton` 与新版插件详情页 `plugins.bundle.config` 槽位均兼容，插件代码未改动。
- 在 0.4.0-rc.1 实际构建与 Everything `1.4.1.1032` 上复验通过：`npm test`（单元测试、Host 投影、卡片渲染与 koffi 解析回归）、`scripts/verify-sdk.mjs`（manifest 校验、工具注册、schema 校验、Unicode 路径、排序、并发与分页）、`isNativeConfigSchema(Config)` 与 `cosmokit` volatile 互操作；客户端 `client.js` 可在内置 React `19.3.1` 下正常注册 `everything_search`、`everything_status` 与 `plugins.bundle.config` 三个槽位并生成有效元素（自动化环境，未做界面目测）。
- README（中/英）的声明范围与固定版本示例同步更新到 1.2.3。

## v1.2.2 (2026-12-14)

- 修复 `engines.dsh` 兼容范围：恢复为 `>=0.1.7-rc.1 <0.4.0-0`。v1.2.1 的
  `>=0.1.7-rc.1 <0.3.0-0 || 0.3.0-rc.1` 会排除 DSH 0.3.0 正式版及后续版本；
  v1.2.1 已从 npm 与 GitHub Release 撤回，请使用 v1.2.2。
- 修复：Everything SDK 在 DSH 默认的 `nodeLinker: hoisted` profile 下加载失败，报
  `Mismatched native Koffi modules`。宿主根目录的 `@koromix/koffi-win32-x64@3.1.1` 会先被
  `loadStatic()` 的裸包名解析命中，与插件自带的 koffi 3.3.4 版本不匹配；改为先走
  `loadDynamic()`（显式指向 `vendor/@koromix/koffi-<platform>-<arch>`），找不到再回退
  `loadStatic()`。
- 新增 `scripts/koffi-resolution-smoke.mjs` 回归测试：用 `NODE_PATH` 注入一个版本不符的同名包，
  断言加载到的仍是自带的 3.3.4；非 win32-x64 平台跳过。已并入 `npm test`。
- README（中/英）中的固定版本示例同步更新到 1.2.2。

## v1.2.0 (2026-12-14)

- **隔离 SDK 工作进程与超时自愈**：将 `sdk-worker.cjs` 从 `worker_threads` 迁移为独立隔离的 `child_process.fork` 子进程（`ELECTRON_RUN_AS_NODE=1`），并在 `lib/bridge.js` 中对超时请求直接 `SIGKILL` 终止卡住的原生工作进程、设置 `retireTimeoutMs` 回收上限、释放引用时立即驱逐旧桥接。彻底解决慢查询超时后因 `Everything64.dll` 进程级临界区锁死与 `worker.terminate()` 无法打断阻塞调用导致的桥接永久卡死问题，同时中止 Everything 侧的失控扫描，后续查询毫秒级自动恢复。
- **分页、排序与查询诊断**：`everything_search` 新增 `offset` 和 `nextOffset` 深分页支持，区分无匹配、已达末页与索引加载中，上报 SDK 实际使用的 `actualSort` / `actualDescending`，并修正 `recent` 排序语义；支持宿主 `AbortSignal` 取消、串行派发请求与并发自动启动合并。
- **Web / Desktop 工具卡片升级**：搜索卡片支持对当前快照实时筛选、每页 8 项翻页、点击目录展开完整路径、点击文件在侧栏打开及一键复制路径；状态卡精简展示索引状态、条目数与按错误码区分的排查提示，兼容历史会话；两张卡片接入 DSH 官方 `InspectButton` 与 `inspect` 回调（展开后悬停或键盘聚焦显示「查看 / Inspect」，兼容缺少该组件的旧宿主），新增[接入指南](docs/inspect-button.md)。
- **插件页实时开关**：插件详情页支持即时切换 `autoStart`（默认关闭，保留已有配置）。
- **兼容性、文档与测试**：`engines.dsh` 支持 `>=0.1.7-rc.1 <0.3.0-0 || 0.3.0-rc.1`；重写中英文 README 并新增首图 `assets/hero.png`；补充调度、超时强杀恢复、卡片交互回归测试以及 Windows 实机 SDK 验证脚本 `scripts/verify-sdk.mjs`。

## v1.1.2 (2026-12-12)

- 适配 DSH 0.3.0-rc.1：`engines.dsh` 上限由 `<0.3.0-0` 放宽到 `<0.4.0-0`。该版本没有影响本插件的
  破坏性变更——工具注册、`tool.call.toolview` 槽位与 DSH 内置的 React 19 均兼容，插件代码未改动。
  在 0.3.0-rc.1 的实际构建上复验了工具注册与 `everything_status` 查询；两张工具卡片在该版本内置的
  React 19 下可正常挂载渲染（自动化环境，未做界面目测）。
- README（中/英）的声明范围与版本号同步更新到 1.1.2。

## v1.1.1 (2026-11-28)

- 将 `engines.dsh` 下限降至 `0.1.7-rc.1`。实测 npm Web 与 Windows Desktop 宿主均可执行
  Everything 搜索和状态查询，并显示完整的工具卡片结果。
- 描述改为差异化定位：官方 Everything SDK 在进程内调用（N-API FFI），不启动 `es.exe`、
  不监听 HTTP 端口，毫秒级返回结果；同步更新 README 中英版、`package.json` 描述、
  插件 locale 描述与 GitHub 仓库描述。

## v1.1.0 (2026-11-02)

- **新增 Web 界面工具卡片（Client 半 `client.js`）**：通过 `dsh.client` 声明接入 Web 端，
  向 keyed 槽位 `tool.call.toolview` 注册 `everything_search` / `everything_status` 两张卡片，
  不再回退到通用工具行。
  - **Everything 搜索**：收起行与官方工具行同构（`图标 标题 · 搜索词 返回/命中`，整行只有一个
    分隔点）；展开后是一个细边框代码块观感的输出区：统计行（命中/显示/排序/截断）+ 最多 8 行
    命中（文件/文件夹图标、文件名、所在目录、大小、修改时间，点击文件名可在侧边栏打开），
    超出 8 行用一行说明折起，不再出现滚动条。
  - **Everything 状态**：收起行 `状态词 索引条目数`；展开后是左对齐的
    `状态/版本/索引条目/索引状态/平台/SDK DLL` 行，不可用时附错误原文与 `autoStart` 提示。
  - 卡片数据来自 Host 侧新增的 `output.presentationMeta` 结构化投影（不是解析结果文本）：
    最多 100 行结果，含 `query/total/returned/truncated/sort` 等字段；模型可见的结果文本不变。
  - 样式只用 `--dsw-alias-*` 主题 token 与 `--dsh-content-*` 字号变量，浅色/深色自动适配；
    行高、字号跟随界面正文字号设置；中英文案通过 Client locale 字典注册。
  - 渲染包在崩溃边界内：卡片异常时退化为一行纯文本，不会留空白行。
  - 新增 `scripts/host-meta-smoke.mjs` 与 `scripts/render-smoke.mjs` 两个无头冒烟测试
    （Host 投影 + Client 渲染树），`npm test` 可跑。
- README（中/英）新增「工具卡片」章节，版本号更新到 1.1.0。

## v1.0.3 (2026-10-27)

- 精简模型可见的工具描述（`everything_search` / `everything_status` 及参数说明）：
  说明文字压缩约 37%，把参数规则并入参数本身，降低每次请求的上下文占用；工具行为与参数不变。
- README：重写安装方式，以 **npm 包名**为首选（DSH 桌面端安装框直接填
  `dsh-plugin-everything`，或 CLI `dsh plugin --profile desktop add dsh-plugin-everything`）；
  本地 `.tgz` 与源码目录作为离线/开发备选，并补充桌面端安装器输入对照表、更新方式与发版说明。

## v1.0.2 (2026-10-25)

- 配置 **npm Trusted Publishing**：npm 包 `dsh-plugin-everything` 信任
  `.github/workflows/publish.yml`（GitHub Actions OIDC，无需长期 token）。
  以后推送 `v*` tag 或在 Actions 手动 Run workflow，会自动 `npm publish` 并更新
  GitHub Release + 上传 `.tgz`。
- README 增加 npm 徽章与"已发布到 npm"的安装说明（DSH 桌面端安装器可直接填包名）。
- 功能与 v1.0.1 一致。

## v1.0.1 (2026-10-25)

- 已发布到 npm registry：`dsh-plugin-everything@1.0.1`（shasum `cda09297ca6813678fcd1d5591e0dd8ea59e684a`），
  DSH 桌面端安装器可直接填包名 `dsh-plugin-everything` 安装。
- 新增 `engines.dsh: ">=0.2.1-rc.2 <0.3.0-0"`：显式声明支持的 DSH 版本范围。
  DSH 会在安装与启动时据此检查——不兼容的 DSH（例如 0.2.0、0.3.0）会拒绝安装或在
  启动时跳过本插件，而不是静默加载后出错；确需运行时可用 `dsh plugin allow-version`
  或插件管理器按「精确插件版本@精确 DSH 版本」授予豁免。
- README（中/英）新增「DSH 版本支持」章节：实测版本、契约一致性依据、升级注意事项。
- 兼容性依据：`@deepseek-ai/dsh-app-boot`、`@deepseek-ai/dsh-tools`、
  `@deepseek-ai/dsh-plugin-manager`、`@deepseek-ai/dsh-package-manifest` 在
  0.2.1-rc.2 与 0.2.1-rc.3 的发布产物逐字节一致；插件在 0.2.1-rc.3（Desktop）上实测通过。

## v1.0.0 (2026-10-25)

首个公开版本。

- 新增 `everything_search`：通过本机 voidtools Everything 索引全盘搜索文件/文件夹，
  返回完整路径、大小、修改时间与命中总数；支持 `max` / `sort` / `descending`。
- 新增 `everything_status`：检查 Everything 可达性、客户端版本、索引条目数与 SDK DLL 路径。
- 通过官方 Everything SDK（`Everything64.dll`）+ N-API FFI（koffi）在 worker 线程中调用，
  查询超时可终止并重建 worker，避免阻塞 Harness Host。
- 自包含 bundle：内置 SDK DLL 与 koffi win32-x64 预编译二进制，安装无需联网/编译。
- 插件显示资源：中英文 locale 标题/描述、原创 SVG 图标。
- 支持配置：`maxResults`、`queryTimeoutMs`、`autoStart`、`everythingPath`、`sdkPath`。
