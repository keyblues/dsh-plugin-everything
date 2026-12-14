<p align="center">
  <img src="assets/hero.png" alt="dsh-plugin-everything" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/topics/dsh-plugin"><img alt="DSH Plugin" src="https://img.shields.io/badge/DSH%20Plugin-dsh--plugin-4D6BFE?style=flat-square"></a>
  <a href="https://github.com/deepseek-ai/deepseek-harness"><img alt="DeepSeek Harness" src="https://img.shields.io/badge/DeepSeek%20Harness-compatible-4D6BFE?style=flat-square"></a>
  <img alt="Platform" src="https://img.shields.io/badge/platform-Windows%20x64-0078D4?style=flat-square">
  <a href="https://www.npmjs.com/package/dsh-plugin-everything"><img alt="npm" src="https://img.shields.io/npm/v/dsh-plugin-everything?style=flat-square"></a>
  <a href="https://github.com/keyblues/dsh-plugin-everything/releases"><img alt="Release" src="https://img.shields.io/github/v/release/keyblues/dsh-plugin-everything?style=flat-square"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-green?style=flat-square"></a>
</p>

<p align="center">
  <strong>简体中文</strong> · <a href="README.en.md">English</a>
</p>

<p align="center">
  让 <a href="https://github.com/deepseek-ai/deepseek-harness">DeepSeek Harness</a> 智能体直接调用官方 <a href="https://www.voidtools.com/">voidtools Everything</a> SDK 毫秒级检索全盘文件索引。<br />
  不依赖 <code>es.exe</code>、不监听 HTTP 端口，提供深分页、对话内交互卡片与超时隔离自愈。
</p>

---

## 核心亮点

- **毫秒级全盘检索**：通过官方 `Everything64.dll` 与内置 `koffi` 直连本机 NTFS 索引，单次返回完整路径、文件大小与修改时间，告别慢速逐目录遍历。
- **深分页与 6 种排序**：支持 `offset` / `nextOffset` 连续翻页（单次最多 500 条），支持按文件名、路径、大小、创建时间、修改时间与最近变更排序，并真实反馈 SDK 实际排序。
- **对话内交互式卡片**：搜索结果与运行状态均以原生主题卡片呈现，支持快照内实时过滤、8 条分页、展开完整路径、点击打开侧栏预览、一键复制及 DSH 官方「查看」定位。
- **一键开关自动启动**：可在插件详情页实时切换「自动启动 Everything」（默认关闭），并发请求自动合并探测，无需手改配置文件。
- **隔离进程，超时自愈**：SDK 运行在独立隔离的常驻工作进程中；遇到慢查询超时会立即强杀工作进程并中止失控扫描，下一条请求自动拉起新进程恢复，绝不拖死宿主。
- **开箱即用**：内置 SDK DLL 与 Windows x64 预编译 `koffi`，无需本地编译环境。

---

## 快速开始

### 前置条件

- **Windows x64** 系统上运行的 DeepSeek Harness（Web 或 Desktop）。
- 本机已安装 [voidtools Everything](https://www.voidtools.com/) 并保持运行（推荐 1.4.1+，实测 `1.4.1.1032`）。
- **无需**开启 Everything Service、HTTP/ETP 服务器，也**无需** `es.exe`。

### 安装方式

**推荐（Desktop 图形界面）**：打开 **DSH 桌面端 → 插件 → 安装任务**，输入 `dsh-plugin-everything` 即可从 npm 安装并立即生效，无需重启宿主。

**CLI 安装**：使用 `dsh` 命令装入指定 profile（操作 `desktop` 前请先完全退出 Desktop）：

```powershell
# 装入桌面端 profile
dsh plugin --profile desktop add dsh-plugin-everything

# 或装入 Web profile 并启动
dsh plugin --profile web add dsh-plugin-everything
dsh web
```

更新至最新版只需重新执行一次 `add`；固定版本可写 `dsh-plugin-everything@1.2.1`。

<details>
<summary>其他安装方式、安装器输入对照与卸载方法</summary>

#### 桌面端安装器支持的输入格式

| 输入内容 | 说明 |
| --- | --- |
| `dsh-plugin-everything` | **npm 包名（推荐）**：从 npm registry 安装最新版 |
| `dsh-plugin-everything@1.2.1` | npm 包名 + 指定版本 |
| `C:\Downloads\dsh-plugin-everything-1.2.1.tgz` | 本地 Release 包 / `.tgz` 绝对路径（离线、固定版本） |
| `C:\path\to\dsh-plugin-everything` | 本地源码目录（开发调试，改完代码重装即生效） |
| `https://github.com/keyblues/dsh-plugin-everything` | GitHub 仓库地址（受限网络若报 `ECONNRESET` 可点界面「改用国内镜像」） |

#### 通过 Agent 工具安装 / 卸载

- **安装本地包或目录**：让智能体调用 `plugin_manager install_bundle target=<.tgz 或目录绝对路径>`。
- **卸载插件**：在 **Settings → Plugins** 中停用/移除，或让智能体调用 `plugin_manager remove_bundle target=dsh-plugin-everything`。

</details>

### 试试这样向 Agent 提问

> - “帮我查一下本机 Everything 状态，看看索引了多少文件。”
> - “找一下最近修改的 10 份 PDF 文档，然后继续给我看下一批。”
> - “全盘搜索 `node_modules` 以外名为 `config.yml` 且今天改过的文件。”

---

## 工具与查询语法

插件向模型注册两个工具：`everything_search`（检索索引）和 `everything_status`（检查客户端可用性、版本、索引加载状态、总条目数与 DLL 路径）。

### `everything_search` 参数

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `query` | `string` | 是 | Everything 搜索表达式；传入 `""` 匹配全部索引条目（禁止含 NUL 字符） |
| `max` | `integer` | 否 | 单次返回条数（1–500），默认读取插件配置 `maxResults`（`50`） |
| `offset` | `integer` | 否 | 跳过的匹配数（0–2147483647），默认 `0` |
| `sort` | `enum` | 否 | `name`（默认）/ `path` / `size` / `date-created` / `date-modified` / `recent` |
| `descending` | `boolean` | 否 | 是否倒序排列，默认 `false` |

> **分批翻页**：当返回 `truncated: true` 时，把响应里的 `nextOffset` 原样作为下一次请求的 `offset`（保持 `query`、`sort`、`descending` 不变）即可续查。`recent` 对应 Everything 的最近变更排序，按文件修改时间排序请使用 `date-modified`；若 SDK 实际采用了不同排序，结果会附带 `actualSort` 和 `actualDescending`。

### 常用查询速查

```text
notepad.exe                          # 文件名包含 notepad.exe
report 2024 ext:pdf                  # 2024 且为 PDF（空格 = AND）
file:*.md path:"C:\work"             # 限定目录下的 Markdown 文件
folder:node_modules                  # 仅匹配文件夹
C:\Windows\ notepad                  # 以反斜杠结尾 = 限定在该路径下
size:>10mb dm:today                  # 大于 10 MB 且今天修改
ext:log !$Recycle.Bin !WinSxS        # 排除回收站与系统 WinSxS 目录
中文文档                              # 原生支持中文及 Unicode 路径
```

> 完整语法请参阅 [Everything 官方搜索语法](https://www.voidtools.com/support/everything/searching/)。  
> **性能提示**：`content:` 等非索引属性在未开启内容索引时会触发逐文件磁盘读取，全盘扫描极易超出 `queryTimeoutMs`；务必先用 `path:`、`ext:`、`dm:` 等索引条件缩小范围后再使用。

---

## 对话卡片与配置

### 交互式工具卡片

- **搜索卡片**：收起时展示查询词与 `返回数/总命中数`；展开后每页展示 8 项（最多保存前 100 项快照用于界面浏览，模型仍能拿到最多 500 条完整数据）。支持路径片段即时过滤（`Esc` 清空）、翻页、点击目录展开完整路径、点击文件名在 DSH 侧栏打开，以及一键复制路径；回看历史会话不会重新查询磁盘。
- **状态卡片**：收起时展示就绪状态与总条目数；展开后展示版本号、自动启动偏好与连接详情（平台、SDK DLL 路径），并在出错时针对 `IPC`、`TIMEOUT`、`START_FAILED`、`SDK_LOAD_FAILED`、`INDEX_LOADING` 等错误码提供明确排查建议。
- **官方「查看」定位**：两张卡片均已接入 DSH 原生 `InspectButton`（展开后悬停或 Tab 聚焦显示「查看」，点击直达对应调用详情；旧版宿主自动回退为兼容按钮），接入细节见 [docs/inspect-button.md](docs/inspect-button.md)。

### 插件配置

可在 **插件 → Everything 文件搜索 → 自动启动 Everything** 直接切换 `autoStart`（即时生效，默认关闭）。如需自定义默认返回条数、超时或路径，可在 profile 的 `cordis.patch.yml` 中覆盖对应插件配置：

```yaml
- id: everything
  config:
    maxResults: 50          # 默认返回条数，范围 1–500
    queryTimeoutMs: 10000   # 单次 SDK 请求超时，范围 500–120000 毫秒
    autoStart: false        # IPC 不可用时是否自动拉起 Everything
    everythingPath: 'C:\Program Files\Everything\Everything.exe'
    sdkPath: ''             # 留空则使用插件自带的 native/Everything64.dll
```

当 `autoStart: true` 且检测到 IPC 不可用时，插件会合并并发调用、仅拉起一次客户端并按递增间隔探测就绪状态（总等待上限约 2.5 秒），就绪后自动重试原请求一次。

---

## 架构与稳定性

```text
index.js            向 DSH 注册 everything_search / everything_status 与配置 Schema
lib/search.js       参数校验、边界约束、排序映射与分页封装
lib/service.js      autoStart 生命周期、并发启动去重与错误码诊断
lib/bridge.js       SdkBridge 串行调度、宿主 AbortSignal 取消、隔离工作进程管理
sdk-worker.cjs      独立隔离的子进程入口，通过 koffi 调用 native/Everything64.dll
lib/presentation.js 生成模型文本响应与前端持久化的 presentationMeta 快照
client.js           注册 Web/Desktop 卡片视图、交互状态与插件配置开关
```

- **串行调度与独立进程隔离**：`Everything64.dll` 内部维护进程级全局搜索状态与临界区锁。`SdkBridge` 将所有请求按顺序派发至常驻的隔离工作进程 `sdk-worker.cjs`（在 DSH Electron 宿主中通过 `ELECTRON_RUN_AS_NODE=1` 无头运行），兼顾毫秒级复用与进程边界安全；空闲时自动 `unref`，宿主退出时清理子进程。
- **超时不卡死自愈**：当某条重查询到达 `queryTimeoutMs` 或宿主取消时，桥接会直接以 `SIGKILL` 结束当前工作进程（既解除阻塞的 Win32 IPC 等待，也让 Everything 立即中止对应扫描）并释放等待队列；下一次调用透明启动全新的工作进程，无需重启宿主或重装插件即可毫秒级恢复。

---

## 兼容性、验证与维护

### DSH 版本兼容

| 项目 | 说明 |
| --- | --- |
| 声明支持范围（`engines.dsh`） | `>=0.1.7-rc.1 <0.3.0-0 || 0.3.0-rc.1` |
| 最低端到端实测版本 | **`0.1.7-rc.1`**（Windows x64，npm Web 与 Desktop 宿主） |

自 DSH `0.2.1-rc.1` 起会在安装与启动时校验 `engines.dsh`。若需在未声明版本上强行试运行，可显式授予精确版本豁免：

```powershell
dsh plugin --profile desktop allow-version dsh-plugin-everything@1.2.1 --dsh-version <运行时版本> --accept-risk
```

### 本地验证

```powershell
npm test                              # 跨平台单元测试 + Host 投影测试 + Client 卡片交互冒烟测试（无需 Everything）
npm run test:sdk                      # Windows 实机 SDK 集成测试（状态、Unicode 路径、排序、并发与深分页）
node scripts/verify-live.mjs <WebURL> # 验证已运行 DSH 实例中的插件图与前端资源加载
```

<details>
<summary>维护者发版流程（npm Trusted Publishing / GitHub Actions）</summary>

仓库已通过 [`.github/workflows/publish.yml`](.github/workflows/publish.yml) 配置 **npm Trusted Publishing（OIDC）**，推送 `v*` tag 即自动执行测试、`npm pack`、`npm publish --access public` 并创建/更新 GitHub Release 上传 `.tgz`：

```powershell
# 1. 更新 package.json 版本号与 CHANGELOG.md 并提交
git commit -am "chore(release): vX.Y.Z"
git tag vX.Y.Z

# 2. 推送提交与 tag 触发自动发布
git push origin main --tags
```

</details>

---

## 许可协议

- 插件源码：[MIT](LICENSE)
- Everything SDK（`native/Everything64.dll`）：MIT，Copyright (C) 2016 David Carpenter / voidtools
- koffi / `@koromix/koffi-win32-x64`：MIT，Copyright (C) Niels Martignène
- 完整第三方许可与捆绑依赖说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
