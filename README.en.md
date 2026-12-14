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
  <a href="README.md">简体中文</a> · <strong>English</strong>
</p>

<p align="center">
  Give <a href="https://github.com/deepseek-ai/deepseek-harness">DeepSeek Harness</a> whole-disk file search powered by the official <a href="https://www.voidtools.com/">voidtools Everything</a> SDK.<br />
  No <code>es.exe</code>, no HTTP server — with deep pagination, interactive chat cards, and self-healing worker isolation.
</p>

---

## Highlights

- **Millisecond NTFS Index Search**: Queries the local Everything index directly via `Everything64.dll` and bundled `koffi`, returning full paths, sizes, and modified timestamps instead of slow directory walks.
- **Deep Pagination & 6 Sort Modes**: Supports `offset` / `nextOffset` paging (up to 500 matches per call) across `name`, `path`, `size`, `date-created`, `date-modified`, and `recent`, reporting `actualSort` / `actualDescending` whenever the SDK falls back.
- **Interactive Chat Cards**: Renders dedicated search and status cards with instant snapshot filtering, 8-row paging, full-path reveal, click-to-open in the DSH sidebar, one-click path copying, and DSH's native **Inspect** button.
- **Live Auto-Start Toggle**: Flip **Start Everything automatically** right on the plugin settings page (off by default) with deduplicated concurrent startup probes.
- **Isolated & Self-Healing**: Runs the SDK inside a persistent isolated worker process (`sdk-worker.cjs`); timeouts hard-kill only that worker and cancel runaway Everything scans so the next call recovers in milliseconds without restarting DSH.
- **Zero-Compilation Bundle**: Ships `Everything64.dll` and prebuilt Windows x64 `koffi` binaries ready to use offline.

---

## Quick Start

### Requirements

- DeepSeek Harness (Web or Desktop) on **Windows x64**.
- [voidtools Everything](https://www.voidtools.com/) installed **and running** (1.4.1+, tested with `1.4.1.1032`).
- **No** Everything Service, **no** HTTP/ETP server, and **no** `es.exe` required.

### Install

**Recommended (DSH Desktop UI)**: Open **Plugins → Install task** and enter `dsh-plugin-everything`. The package installs from npm and registers both tools immediately with no restart required.

**CLI**: Install into your target profile with `dsh` (quit Desktop completely before modifying `desktop`):

```powershell
# Desktop profile
dsh plugin --profile desktop add dsh-plugin-everything

# Or Web profile
dsh plugin --profile web add dsh-plugin-everything
dsh web
```

Run the same `add` command to upgrade, or pin a version with `dsh-plugin-everything@1.2.0`.

<details>
<summary>Alternative install methods, Desktop installer inputs, and uninstall</summary>

#### Accepted Desktop Installer Inputs

| Input | Notes |
| --- | --- |
| `dsh-plugin-everything` | **npm package name (recommended)**: installs the latest release from npm |
| `dsh-plugin-everything@1.2.0` | npm package name with an explicit version |
| `C:\Downloads\dsh-plugin-everything-1.2.0.tgz` | Local `.tgz` tarball (offline or pinned release) |
| `C:\path\to\dsh-plugin-everything` | Local source checkout (reinstall after edits) |
| `https://github.com/keyblues/dsh-plugin-everything` | GitHub repo URL (use the China mirror option if `git` hits `ECONNRESET`) |

#### Install / Uninstall via Agent

- **Install local bundle/dir**: ask the agent to run `plugin_manager install_bundle target=<.tgz or directory path>`.
- **Uninstall**: disable/remove in **Settings → Plugins**, or ask the agent to run `plugin_manager remove_bundle target=dsh-plugin-everything`.

</details>

### Try Asking the Agent

> - "Check Everything status and see how many items are indexed."
> - "Find the 10 most recently modified PDF files, then fetch the next batch."
> - "Search across all drives for `config.yml` modified today outside `node_modules`."

---

## Tools & Search Syntax

The plugin registers `everything_search` (query the index) and `everything_status` (check client reachability, version, `databaseLoaded`, `indexedItems`, `sdkDll`, and diagnostics).

### `everything_search` Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `query` | `string` | Yes | Everything search expression; `""` matches all indexed items (NUL characters rejected) |
| `max` | `integer` | No | Result limit (1–500), defaults to `maxResults` (`50`) |
| `offset` | `integer` | No | Matches to skip (0–2147483647), default `0` |
| `sort` | `enum` | No | `name` (default) / `path` / `size` / `date-created` / `date-modified` / `recent` |
| `descending` | `boolean` | No | Reverse sort direction, default `false` |

> **Pagination**: When `truncated` is `true`, pass `nextOffset` back as `offset` while keeping `query`, `sort`, and `descending` unchanged. Use `date-modified` for file modification time (`recent` maps to Everything's recent-change sort). If Everything falls back to another sort order, `actualSort` and `actualDescending` report the order actually used.

### Query Cheatsheet

```text
notepad.exe                          # Filename contains notepad.exe
report 2024 ext:pdf                  # 2024 AND PDF (spaces = AND)
file:*.md path:"C:\work"             # Markdown files under a directory
folder:node_modules                  # Folders only
C:\Windows\ notepad                  # Trailing backslash scopes to that folder
size:>10mb dm:today                  # Larger than 10 MB, modified today
ext:log !$Recycle.Bin !WinSxS        # Exclude Recycle Bin and WinSxS
中文文档                              # Native Unicode path support
```

> Full syntax reference: [Everything Search Syntax](https://www.voidtools.com/support/everything/searching/).  
> **Performance tip**: Unindexed filters like `content:` read file contents from disk and can easily exceed `queryTimeoutMs` across full volumes. Always narrow the search first with indexed constraints such as `path:`, `ext:`, or `dm:`.

---

## Tool Cards & Configuration

### Interactive Cards

- **Search Card**: Collapsed view shows the query and `returned/total` counts; expanded view pages 8 items at a time (up to 100 snapshot rows persisted in `presentationMeta`, while the model receives up to 500). Supports live substring filtering (`Esc` clears), directory path expansion, clicking a filename to open in the DSH sidebar, and one-click path copy without re-querying disk on historical sessions.
- **Status Card**: Collapsed view highlights readiness and total indexed items; expanded view displays version, recorded auto-start preference, platform, and SDK DLL path, plus actionable hints mapped to `IPC`, `TIMEOUT`, `START_FAILED`, `SDK_LOAD_FAILED`, and `INDEX_LOADING`.
- **Native Inspect Button**: Both cards integrate DSH's `InspectButton` (revealed on hover or Tab focus when expanded, with a fallback button for older clients); see [docs/inspect-button.md](docs/inspect-button.md).

### Configuration

Toggle **Start Everything automatically** (`autoStart`, default off) live under **Plugins → Everything File Search**. To customize limits or paths, override the plugin entry in your profile's `cordis.patch.yml`:

```yaml
- id: everything
  config:
    maxResults: 50          # Default result limit (1–500)
    queryTimeoutMs: 10000   # Per SDK request timeout (500–120000 ms)
    autoStart: false        # Auto-launch Everything on IPC error
    everythingPath: 'C:\Program Files\Everything\Everything.exe'
    sdkPath: ''             # Empty = bundled native/Everything64.dll
```

When `autoStart: true` and IPC fails, concurrent callers share a single launch attempt and poll readiness with increasing delays (up to ~2.5s total) before retrying the original request once.

---

## Architecture & Reliability

```text
index.js            Registers everything_search, everything_status, and Config schema
lib/search.js       Config bounds, query validation, sort mapping, and pagination
lib/service.js      Auto-start lifecycle, launch deduplication, and typed error hints
lib/bridge.js       SdkBridge request queue, AbortSignal support, worker process lifecycle
sdk-worker.cjs      Isolated worker process calling native/Everything64.dll via koffi
lib/presentation.js Model text rendering and lossless presentationMeta snapshots
client.js           Web/Desktop tool cards, local filtering, and live settings toggle
```

- **Serialized & Process-Isolated**: `Everything64.dll` keeps process-global search state behind a process-wide critical section. `SdkBridge` serializes calls onto a persistent isolated worker process (`sdk-worker.cjs`, spawned headless via `ELECTRON_RUN_AS_NODE=1` inside DSH Desktop) for millisecond reuse with OS-level isolation; idle workers are `unref`ed and cleaned up on host exit.
- **Self-Healing Timeouts**: On `queryTimeoutMs` expiration, `SdkBridge` immediately terminates the worker process with `SIGKILL` — breaking any blocked Win32 `GetMessageW`/`SendMessageW` wait and telling Everything to abort the in-flight scan — then clears the retirement gate with a tight bound so the very next query transparently spawns a fresh worker process.

---

## Compatibility, Verification & Release

### DSH Compatibility

| Item | Value |
| --- | --- |
| Declared range (`engines.dsh`) | `>=0.1.7-rc.1 <0.3.0-0 || 0.3.0-rc.1` |
| Earliest RC verified end-to-end | **`0.1.7-rc.1`** (Windows x64, npm Web & Desktop Host) |

DSH `0.2.1-rc.1+` validates `engines.dsh` during install and startup. To test against an undeclared runtime explicitly, grant an exact-version exemption:

```powershell
dsh plugin --profile desktop allow-version dsh-plugin-everything@1.2.0 --dsh-version <runtime-version> --accept-risk
```

### Verification

```powershell
npm test                              # Cross-platform unit tests, Host meta smoke, and Client card smoke tests
npm run test:sdk                      # Live Windows SDK integration test (status, Unicode, sort, paging, concurrency)
node scripts/verify-live.mjs <WebURL> # Verify plugin graph & client bundle served by a live DSH instance
```

<details>
<summary>Maintainer release workflow (npm Trusted Publishing / GitHub Actions)</summary>

[`.github/workflows/publish.yml`](.github/workflows/publish.yml) uses **npm Trusted Publishing (OIDC)**. Pushing a `v*` tag automatically runs `npm test`, `npm pack`, `npm publish --access public`, and creates/updates the GitHub Release with the `.tgz` asset:

```powershell
git commit -am "chore(release): vX.Y.Z"
git tag vX.Y.Z
git push origin main --tags
```

</details>

---

## License

- Plugin code: [MIT](LICENSE)
- Everything SDK (`native/Everything64.dll`): MIT, Copyright (C) 2016 David Carpenter / voidtools
- koffi / `@koromix/koffi-win32-x64`: MIT, Copyright (C) Niels Martignène
- Full notices and bundled dependency details: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
