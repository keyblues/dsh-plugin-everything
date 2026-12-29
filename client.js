// DeepSeek Harness Web Client half of dsh-plugin-everything.
//
// Declares the two tool cards of the Host half: it registers one view per wire
// tool name into the keyed Slot `tool.call.toolview` (owned by
// @deepseek-ai/dsh-client-ui-tool), so `everything_search` and
// `everything_status` calls render as dedicated cards instead of the generic
// tool row. The Host tool's `output.presentationMeta` projection is the cards'
// data source; the model-facing result text is never re-parsed here.
//
// Colours come only from the shipped --dsw-* theme tokens, so light and dark
// themes need no separate artwork; the SVG glyphs use currentColor.

window.__ModuleLoader__.load({
  id: 'dsh-plugin-everything',
  factory: (require) => {
    const React = require('react');
    const h = React.createElement;
    // The host component owns the icon, hover/focus behavior and theme.
    // Older DSH clients may not expose this primitive.
    let InspectButton;
    try {
      InspectButton = require('@deepseek-ai/dsh-client-ui-primitives/client').InspectButton;
    } catch {
      // The tool cards remain usable when the optional UI module is absent.
    }
    InspectButton ??= InspectFallback;

    //#region copy
    /** Locale namespace this half owns; also the `locale` of every registration. */
    const NS = 'everything-plugin';
    /** Every user-visible string, in both shipped locales. */
    const DICT = {
      en: {
        'search.title': 'Everything search',
        'status.title': 'Everything status',
        'state.preparing': 'Preparing…',
        'state.searching': 'Searching…',
        'state.checking': 'Checking…',
        'state.stopped': 'Cancelled',
        'search.matches': '{total} matches',
        'search.matchOne': '1 match',
        'search.showing': 'showing {returned} of {total}',
        'search.noMatches': 'No matches',
        'search.sortedBy': 'sorted by {sort} {order}',
        'search.order.ascending': 'ascending',
        'search.order.descending': 'descending',
        'search.sort.name': 'name',
        'search.sort.path': 'path',
        'search.sort.size': 'size',
        'search.sort.extension': 'extension',
        'search.sort.type': 'type',
        'search.sort.date-created': 'created date',
        'search.sort.date-modified': 'modified date',
        'search.sort.attributes': 'attributes',
        'search.sort.file-list-filename': 'file list',
        'search.sort.run-count': 'run count',
        'search.sort.recent': 'recent change',
        'search.sort.date-accessed': 'accessed date',
        'search.sort.date-run': 'date run',
        'search.emptyTitle': 'No matching files or folders',
        'search.emptyHint': 'Try a broader term, a * wildcard, or drop filters such as ext:.',
        'search.folderWord': 'folder',
        'search.notRunningTitle': "Everything isn't running",
        'search.failedTitle': 'Search failed',
        'search.recordedResult': 'Recorded result',
        'search.resultsAria': 'Search results: {returned} of {total} matches',
        'search.resultsAriaOne': 'Search results: 1 match',
        'search.resultsAriaEmpty': 'No search results',
        'search.openAria': 'Open {name}',
        'hint.title': 'How to fix',
        'hint.notRunning': 'Start Everything or turn on automatic startup on the plugin page.',
        'hint.searchGeneric': 'Run everything_status to check the local Everything client, then retry.',
        'status.state.available': 'Available',
        'status.state.notRunning': 'Not running',
        'status.state.unavailable': 'Unavailable',
        'status.state.unknown': 'Unknown',
        'status.state.failed': 'Status check failed',
        'status.field.state': 'State',
        'status.field.version': 'Version',
        'status.field.indexStatus': 'Index status',
        'status.field.indexedItems': 'Indexed items',
        'status.field.platform': 'Platform',
        'status.field.sdkDll': 'SDK DLL',
        'status.value.ready': 'Ready',
        'status.value.loading': 'Loading',
        'status.value.unknown': 'Unknown',
        'status.itemsValue': '{n} items',
        'status.itemValue': '{n} item',
        'status.indexLoadingWord': 'index loading',
        'status.detailsAria': 'Everything status details',
        'status.hintGeneric': "Check the Everything client and the plugin's sdkPath, then retry.",
        'search.filter': 'Filter {n} saved paths',
        'search.filtered': '{n} in this card',
        'search.clear': 'Clear filter',
        'search.localEmpty': 'No saved paths match this filter.',
        'search.prev': 'Previous',
        'search.next': 'Next',
        'search.range': 'Rows {start}–{end}',
        'search.saved': 'This card saved {n} of {returned} returned paths.',
        'search.end': 'Past the last match',
        'search.restart': 'Try searching again from the beginning.',
        'search.path': 'Show full path for {name}',
        'search.copy': 'Copy path',
        'search.copied': 'Copied',
        'search.manual': 'Select the path below to copy it.',
        'search.size': 'Size',
        'search.modified': 'Modified',
        'search.name': 'Name and location',
        'status.details': 'Connection details',
        'status.loading': 'Wait for indexing to finish before relying on the results.',
        'status.hint.SDK_LOAD_FAILED': 'Check sdkPath and the bundled DLL and koffi files.',
        'status.hint.TIMEOUT': 'Check whether Everything responds or increase queryTimeoutMs.',
        'status.hint.PLATFORM': 'Run DSH on Windows x64.',
        'status.hint.IPC': 'Start Everything or turn on automatic startup on the plugin page.',
        'status.ready': 'Index ready',
        'status.field.autoStart': 'Automatic startup',
        'status.on': 'On',
        'status.off': 'Off',
        'status.field.error': 'Diagnostic',
        'settings.title': 'Start Everything automatically',
        'settings.help': 'If Everything is unavailable, launch it when searching or checking its status.',
        'settings.failed': 'Could not save this change. Try again.',
        'settings.readOnly': 'This setting is read-only in this profile.',
        'settings.saving': 'Saving…',
        'status.hint.START_FAILED': 'Check everythingPath or start Everything.exe manually.',
        'inspect': 'Inspect',
      },
      zh: {
        'search.title': 'Everything 搜索',
        'status.title': 'Everything 状态',
        'state.preparing': '准备中…',
        'state.searching': '搜索中…',
        'state.checking': '检查中…',
        'state.stopped': '已取消',
        'search.matches': '{total} 项匹配',
        'search.matchOne': '1 项匹配',
        'search.showing': '显示 {returned}/{total}',
        'search.noMatches': '无匹配',
        'search.sortedBy': '按{sort}{order}',
        'search.order.ascending': '升序',
        'search.order.descending': '降序',
        'search.sort.name': '名称',
        'search.sort.path': '路径',
        'search.sort.size': '大小',
        'search.sort.extension': '扩展名',
        'search.sort.type': '类型',
        'search.sort.date-created': '创建时间',
        'search.sort.date-modified': '修改时间',
        'search.sort.attributes': '属性',
        'search.sort.file-list-filename': '文件列表',
        'search.sort.run-count': '运行次数',
        'search.sort.recent': '最近变更',
        'search.sort.date-accessed': '访问时间',
        'search.sort.date-run': '运行时间',
        'search.emptyTitle': '没有匹配的文件或文件夹',
        'search.emptyHint': '试试更宽泛的关键词、* 通配符，或去掉 ext: 之类的筛选条件。',
        'search.folderWord': '文件夹',
        'search.notRunningTitle': 'Everything 未运行',
        'search.failedTitle': '搜索失败',
        'search.recordedResult': '结果原文',
        'search.resultsAria': '搜索结果：返回 {returned} 项，共 {total} 项',
        'search.resultsAriaOne': '搜索结果：1 项',
        'search.resultsAriaEmpty': '无搜索结果',
        'search.openAria': '打开 {name}',
        'hint.title': '如何修复',
        'hint.notRunning': '请启动 Everything，或在插件详情页开启「自动启动 Everything」。',
        'hint.searchGeneric': '运行 everything_status 检查本机 Everything 客户端，然后重试。',
        'status.state.available': '可用',
        'status.state.notRunning': '未运行',
        'status.state.unavailable': '不可用',
        'status.state.unknown': '未知',
        'status.state.failed': '状态检查失败',
        'status.field.state': '状态',
        'status.field.version': '版本',
        'status.field.indexStatus': '索引状态',
        'status.field.indexedItems': '索引条目',
        'status.field.platform': '平台',
        'status.field.sdkDll': 'SDK DLL',
        'status.value.ready': '就绪',
        'status.value.loading': '加载中',
        'status.value.unknown': '未知',
        'status.itemsValue': '{n} 项',
        'status.itemValue': '{n} 项',
        'status.indexLoadingWord': '索引加载中',
        'status.detailsAria': 'Everything 状态详情',
        'status.hintGeneric': '检查本机 Everything 客户端与插件的 sdkPath，然后重试。',
        'search.filter': '筛选卡片中的 {n} 条路径',
        'search.filtered': '卡片内符合 {n} 项',
        'search.clear': '清除筛选',
        'search.localEmpty': '卡片内没有符合筛选的路径。',
        'search.prev': '上一页',
        'search.next': '下一页',
        'search.range': '第 {start}–{end} 项',
        'search.saved': '本次返回 {returned} 项，卡片保存了前 {n} 项。',
        'search.end': '已超出结果范围',
        'search.restart': '请从头重新搜索。',
        'search.path': '查看 {name} 的完整路径',
        'search.copy': '复制路径',
        'search.copied': '已复制',
        'search.manual': '请选中下方路径手动复制。',
        'search.size': '大小',
        'search.modified': '修改时间',
        'search.name': '名称与所在位置',
        'status.details': '连接详情',
        'status.loading': '索引加载完成前，搜索结果可能不完整。',
        'status.hint.SDK_LOAD_FAILED': '请检查 sdkPath、内置 DLL 和 koffi 文件。',
        'status.hint.TIMEOUT': '请检查 Everything 是否响应，或调高 queryTimeoutMs。',
        'status.hint.PLATFORM': '请在 Windows x64 上运行 DSH。',
        'status.hint.IPC': '请启动 Everything，或在插件详情页开启「自动启动 Everything」。',
        'status.ready': '索引就绪',
        'status.field.autoStart': '自动启动',
        'status.on': '已开启',
        'status.off': '已关闭',
        'status.field.error': '诊断信息',
        'settings.title': '自动启动 Everything',
        'settings.help': '搜索或检查状态时，如果 Everything 未运行，自动启动它。',
        'settings.failed': '设置未保存，请重试。',
        'settings.readOnly': '当前配置不可编辑。',
        'settings.saving': '正在保存…',
        'status.hint.START_FAILED': '请检查 everythingPath，或手动启动 Everything.exe。',
        'inspect': '查看',
      },
    };
    /** Result rows this half is willing to render; the Host caps metadata at the same number. */
    const CARD_ROW_LIMIT = 100;
    /** Hit lines the expanded card draws before folding, matching the shipped 8-line card blocks. */
    const CARD_ROW_DISPLAY = 8;
    /** Unprojected fallback text longer than this is folded so an old log cannot balloon the card. */
    const RECORDED_TEXT_LIMIT = 2400;
    /** Recorded failure text that means "the Everything client is not running", not a plugin bug. */
    const NOT_RUNNING_PATTERN = /not running|未运行|\bIPC\b/i;

    /** Best-effort locale tag for Intl formatting when no `t` seat is bound. */
    function detectLocaleTag() {
      try {
        const tag = (document.documentElement.lang || navigator.language || 'en').toLowerCase();
        return tag.startsWith('zh') ? 'zh-CN' : 'en';
      } catch {
        return 'en';
      }
    }

    /** Translate through the bundle's own dictionaries. */
    function fallbackTranslate(key, params) {
      const tag = detectLocaleTag().startsWith('zh') ? 'zh' : 'en';
      const dict = DICT[tag] ?? DICT.en;
      const template = dict[key] ?? DICT.en[key] ?? key;
      if (params === undefined) return template;
      return String(template).replace(/\{(\w+)\}/g, (match, name) =>
        Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
      );
    }

    /** Prefer the slot-bound translator; fall back to this bundle's dictionaries on any gap. */
    function makeTranslator(bound) {
      if (typeof bound !== 'function') return fallbackTranslate;
      return (key, params) => {
        let value;
        try {
          value = bound(key, params);
        } catch {
          return fallbackTranslate(key, params);
        }
        return value === undefined || value === key ? fallbackTranslate(key, params) : value;
      };
    }
    //#endregion

    //#region model
    /** Narrow unknown JSON to a plain object. */
    function asRecord(value) {
      return typeof value === 'object' && value !== null && !Array.isArray(value) ? value : null;
    }

    /** First line of arbitrary text, trimmed. */
    function firstLine(text) {
      const trimmed = typeof text === 'string' ? text.trim() : '';
      const newline = trimmed.indexOf('\n');
      return newline === -1 ? trimmed : trimmed.slice(0, newline).trim();
    }

    /** Flatten a settled Tool result's content blocks to display text. */
    function resultText(block) {
      const parts = [];
      const content = Array.isArray(block?.content) ? block.content : [];
      for (const part of content) {
        const record = asRecord(part);
        if (record === null) continue;
        if (record.type === 'text' && typeof record.text === 'string') parts.push(record.text);
        else parts.push(JSON.stringify(record, null, 2));
      }
      return parts.join('\n').trim();
    }

    /** Read one string argument from the call's lazy argument view, then from raw JSON. */
    function argText(block, key) {
      const view = block?.args;
      if (view !== null && typeof view === 'object' && typeof view.text === 'function') {
        try {
          const value = view.text(key);
          if (typeof value === 'string') return value;
        } catch {
          // A partially prepared argument view can refuse reads; fall through.
        }
      }
      const call = asRecord(block?.call);
      if (call === null || typeof call.argsRaw !== 'string') return '';
      try {
        const args = JSON.parse(call.argsRaw);
        const value = asRecord(args)?.[key];
        return typeof value === 'string' ? value : '';
      } catch {
        return '';
      }
    }

    /** Localized integer formatting; falls back to the raw digits when Intl fails. */
    function formatCount(value, localeTag) {
      if (!Number.isFinite(value)) return '';
      try {
        return new Intl.NumberFormat(localeTag).format(value);
      } catch {
        return String(value);
      }
    }

    /** Compact byte size, mirroring the Host renderer's units. */
    function formatBytes(bytes) {
      if (!Number.isFinite(bytes) || bytes < 0) return '';
      if (bytes < 1024) return `${bytes} B`;
      const units = ['KB', 'MB', 'GB', 'TB'];
      let value = bytes / 1024;
      let unit = 0;
      while (value >= 1023.5 && unit < units.length - 1) {
        value /= 1024;
        unit += 1;
      }
      return `${value >= 10 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
    }

    /** Short localized date for a Host ISO modification timestamp; empty when unparsable. */
    function formatModified(raw, localeTag) {
      if (typeof raw !== 'string' || raw === '') return '';
      const ms = Date.parse(raw);
      if (!Number.isFinite(ms)) return '';
      try {
        return new Intl.DateTimeFormat(localeTag, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        }).format(new Date(ms));
      } catch {
        return '';
      }
    }

    /** Parent directory of a full path, without the file name. */
    function parentPath(fullPath) {
      if (typeof fullPath !== 'string') return '';
      const slash = Math.max(fullPath.lastIndexOf('\\'), fullPath.lastIndexOf('/'));
      return slash > 0 ? fullPath.slice(0, slash) : '';
    }

    /** Keep a Windows parent path readable in one line: first segment, ellipsis, last two. */
    function compactParentPath(parent) {
      if (parent === '') return '';
      const unc = parent.startsWith('\\\\');
      const segments = parent.split(/[\\/]+/).filter((segment) => segment !== '');
      if (unc) segments[0] = `\\\\${segments[0] ?? ''}`;
      if (segments.length <= 4) return parent;
      const head = segments[0];
      const tail = segments.slice(-2).join('\\');
      return `${head}\\…\\${tail}`;
    }

    /** Validate and normalize the Host's search presentation projection. */
    function normalizeSearchMeta(meta) {
      const rows = [];
      if (Array.isArray(meta.results)) {
        for (const candidate of meta.results) {
          if (rows.length >= CARD_ROW_LIMIT) break;
          const row = asRecord(candidate);
          if (row === null || typeof row.path !== 'string' || row.path === '') continue;
          const normalized = {
            path: row.path,
            name: typeof row.name === 'string' && row.name !== '' ? row.name : row.path,
            folder: row.folder === true
          };
          if (!normalized.folder && Number.isFinite(row.size) && row.size >= 0) normalized.size = row.size;
          if (typeof row.modified === 'string') normalized.modified = row.modified;
          rows.push(normalized);
        }
      }
      return {
        query: typeof meta.query === 'string' ? meta.query : '',
        total: Number.isFinite(meta.total) && meta.total >= 0 ? meta.total : rows.length,
        returned: Number.isFinite(meta.returned) && meta.returned >= 0 ? meta.returned : rows.length,
        truncated: meta.truncated === true,
        offset: Number.isSafeInteger(meta.offset) && meta.offset >= 0 ? meta.offset : 0,
        sort: typeof meta.sort === 'string' ? meta.sort : 'name',
        descending: meta.descending === true,
        rows
      };
    }

    /** Validate and normalize the Host's status presentation projection. */
    function normalizeStatusMeta(meta) {
      const normalized = {
        available: meta.available === true,
        platform: typeof meta.platform === 'string' ? meta.platform : '',
        sdkDll: typeof meta.sdkDll === 'string' ? meta.sdkDll : ''
      };
      if (typeof meta.clientVersion === 'string') normalized.clientVersion = meta.clientVersion;
      if (typeof meta.databaseLoaded === 'boolean') normalized.databaseLoaded = meta.databaseLoaded;
      if (Number.isFinite(meta.indexedItems)) normalized.indexedItems = meta.indexedItems;
      if (typeof meta.errorCode === 'string') normalized.errorCode = meta.errorCode;
      if (typeof meta.autoStart === 'boolean') normalized.autoStart = meta.autoStart;
      if (typeof meta.error === 'string') normalized.error = meta.error;
      if (typeof meta.hint === 'string') normalized.hint = meta.hint;
      return normalized;
    }

    /** Read the plugin-owned presentation projection of one settled Tool block. */
    function cardMeta(block) {
      const meta = asRecord(block?.meta);
      return meta !== null && meta.version === 1 ? meta : null;
    }

    /** Row state derived only from the frozen call slice. */
    function rowState(props) {
      if (props.phase !== 'result') return props.phase === 'preparing' ? 'preparing' : 'running';
      const block = props.block ?? {};
      if (block.error?.code === 'interrupted' || block.error?.info?.name === 'AbortError') return 'stopped';
      return block.isError === true ? 'error' : 'ok';
    }

    /** Classify a recorded failure: a missing Everything client is not a plugin bug. */
    function failureKind(message) {
      return NOT_RUNNING_PATTERN.test(message) ? 'notRunning' : 'failed';
    }
    //#endregion

    //#region styles
    const CSS = `
.dpe-root{display:flex;flex-direction:column;min-width:0}
.dpe-row{box-sizing:border-box;display:flex;align-items:center;width:100%;min-width:0;height:calc(24px + var(--dsh-content-font-delta,0px));padding:0;border:none;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;text-align:left;transition:color .1s ease}
.dpe-row[data-expandable]{cursor:pointer}
.dpe-row[data-expandable]:hover{color:var(--dsw-alias-label-secondary)}
.dpe-row:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:-2px}
.dpe-leading{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:calc(16px + var(--dsh-content-font-delta,0px));height:calc(16px + var(--dsh-content-font-delta,0px));margin-right:6px;color:inherit}
.dpe-leading svg{width:calc(14px + var(--dsh-content-font-delta,0px));height:calc(14px + var(--dsh-content-font-delta,0px))}
.dpe-glyph{display:inline-flex;opacity:1;transition:opacity .1s ease}
.dpe-chevron{position:absolute;inset:0;display:inline-flex;align-items:center;justify-content:center;opacity:0;transition:opacity .1s ease,transform .12s ease}
.dpe-row[data-expandable]:hover .dpe-glyph,.dpe-row[data-open] .dpe-glyph{opacity:0}
.dpe-row[data-expandable]:hover .dpe-chevron,.dpe-row[data-open] .dpe-chevron{opacity:1}
.dpe-row[data-open] .dpe-chevron{transform:rotate(90deg)}
.dpe-title{flex:none;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));color:inherit;white-space:nowrap}
.dpe-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary))}
.dpe-summary{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));color:inherit}
.dpe-summary[data-tone="error"]{color:var(--dsw-alias-state-error-primary)}
.dpe-root[data-state="error"] .dpe-leading{color:var(--dsw-alias-state-error-primary)}
.dpe-suffix{flex:0 1 auto;min-width:0;margin-left:8px;overflow:hidden;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));color:inherit;font-variant-numeric:tabular-nums;white-space:nowrap}
.dpe-body{min-width:0;container-type:inline-size;display:flex;flex-direction:column}
.dpe-io{--muted:var(--dsw-alias-label-tertiary);--ink:var(--dsw-alias-label-primary);--edge:var(--dsw-alias-border-l1);--soft:var(--dsw-alias-bg-layer-2);--accent:var(--dsw-alias-brand-primary);box-sizing:border-box;margin:6px 0;padding:12px 14px;border:1px solid var(--edge);border-radius:var(--dsw-radius-lg,12px);font-size:var(--dsh-content-font-size-secondary,13px);line-height:1.55;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.dpe-io button,.dpe-io input{font:inherit;color:inherit}
.dpe-io button{display:inline-flex;align-items:center;justify-content:center;background:none;border:0;border-radius:5px;cursor:pointer;padding:0;margin:0}
.dpe-io button:disabled{color:var(--muted);cursor:default;opacity:.6}
.dpe-io :is(button,input,summary):focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.dpe-line{margin:0;padding:0;white-space:pre-wrap;overflow-wrap:anywhere}
.dpe-line[data-tone="error"]{color:var(--dsw-alias-state-error-primary)}
.dpe-toolbar,.dpe-pager,.dpe-filter,.dpe-health,.dpe-controls{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px}
.dpe-toolbar,.dpe-pager{justify-content:space-between}
.dpe-toolbar strong,.dpe-health strong{font-size:1.08em;color:var(--ink);font-weight:600}
.dpe-sort,.dpe-pager,.dpe-head,.dpe-hit-meta,.dpe-note,.dpe-details{font-size:.93em}
.dpe-filter{gap:6px;min-width:0;background:var(--soft);border:1px solid var(--edge);border-radius:7px;padding:4px 8px;flex-wrap:nowrap}
.dpe-filter input{min-width:0;width:15em;background:none;padding:0;border:0;outline-offset:0}
.dpe-filter :is(input,button){line-height:1.5}
.dpe-filter input::placeholder{color:var(--muted)}
.dpe-filter button{width:18px}
.dpe-hit-list{margin:0;padding:0;list-style:none}
.dpe-hit,.dpe-head{display:grid;align-items:center;grid-template-columns:minmax(0,1fr) 6em 12em 28px;gap:4px 12px}
.dpe-head{margin-top:10px;padding:6px 0;color:var(--muted)}
.dpe-hit{padding:8px 0;border-top:1px solid var(--edge)}
.dpe-hit-main{min-width:0;display:grid;grid-template-columns:18px minmax(0,1fr);align-items:center;gap:0 7px}
.dpe-hit-icon{display:inline-flex;justify-content:center;color:var(--accent)}
.dpe-hit-icon svg{width:16px;height:16px}
.dpe-hit-main :is(.dpe-hit-name,.dpe-hit-path){display:block;text-align:left;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;justify-self:start;line-height:1.5}
.dpe-hit-main .dpe-hit-name{font-weight:500;color:var(--ink)}
.dpe-hit-main .dpe-hit-path{grid-column:2;color:var(--muted);font-size:.92em}
.dpe-io button:is(.dpe-hit-name,.dpe-hit-path):hover{color:var(--accent);text-decoration:underline}
.dpe-hit-meta,.dpe-head span:not(:first-child){text-align:right}
.dpe-io .dpe-copy{width:28px;height:28px;color:var(--muted)}
.dpe-io .dpe-copy:hover,.dpe-controls button:enabled:hover{background:var(--soft);color:var(--accent)}
.dpe-hit>.dpe-note{grid-column:1/-1}
.dpe-fullpath{grid-column:1/-1;user-select:all;padding:6px 8px;border-radius:5px;background:var(--soft);font:inherit;font-family:var(--dsh-font-family-code,monospace);white-space:pre-wrap;overflow-wrap:anywhere}
.dpe-pager{padding-top:9px;border-top:1px solid var(--edge)}
.dpe-controls{gap:8px}
.dpe-controls button{padding:3px 6px}
.dpe-note{margin-top:6px;color:var(--dsw-alias-label-secondary)}
.dpe-empty{padding:12px 0 4px}
.dpe-health{gap:8px}
.dpe-health .dpe-start{margin-left:auto;font-size:.93em}
.dpe-setting{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:14px 0;color:var(--dsw-alias-label-primary)}
.dpe-setting strong{font-size:14px;font-weight:500}
.dpe-setting small{display:block;font-size:13px;line-height:1.55;margin-top:4px;color:var(--dsw-alias-label-secondary)}
.dpe-setting [role="alert"]{color:var(--dsw-alias-state-error-primary)}
.dpe-setting .dpe-switch{box-sizing:border-box;flex:none;width:38px;height:22px;border:0;border-radius:12px;background:var(--dsw-alias-label-tertiary);padding:3px;cursor:pointer}
.dpe-switch::before{content:"";display:block;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-bg-base,white)}
.dpe-setting .dpe-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary)}
.dpe-switch[aria-checked="true"]::before{transform:translateX(16px)}
.dpe-switch:disabled{opacity:.55;cursor:default}
.dpe-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:3px}
.dpe-health::before{content:"";height:8px;width:8px;border-radius:50%;background:var(--dsw-alias-state-success-primary,var(--accent))}
.dpe-health[data-health="down"]::before{background:var(--dsw-alias-state-error-primary)}
.dpe-health[data-health="loading"]::before{background:var(--dsw-alias-state-warning-primary,var(--muted))}
.dpe-details{border-top:1px solid var(--edge);padding-top:8px;margin-top:10px}
.dpe-details summary{cursor:pointer;width:fit-content}
.dpe-details dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 18px;margin:8px 0 0}
.dpe-details dt{color:var(--muted)}
.dpe-details dd{margin:0;user-select:text}
@container (max-width:540px){
.dpe-hit{grid-template-columns:minmax(0,1fr) auto 28px;gap:0 6px}
.dpe-hit-main{grid-column:1/3}
.dpe-head{display:none}
.dpe-hit-list{margin-top:10px}
.dpe-hit .dpe-copy{grid-column:3;grid-row:1/3}
.dpe-hit-meta{grid-row:2;text-align:left;font-size:.86em}
.dpe-hit-meta:nth-child(2){padding-left:25px}
.dpe-filter{flex:1 1 100%}
.dpe-filter input{flex:1}
}
.dpe-inspect-fallback{display:inline-flex;align-self:flex-start;align-items:center;gap:4px;margin:4px 0 2px 4px;padding:2px 8px;border:.5px solid var(--dsw-alias-border-l3,var(--dsw-alias-border-l1));border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;cursor:pointer;transition:opacity .1s ease}
@media (hover:hover){
.dpe-root[data-inspect-scope]:not(:hover) .dpe-inspect-fallback:not(:focus-visible){opacity:0}
.dpe-inspect-fallback:hover{background:var(--dsw-alias-interactive-bg-hover-solid,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary)}
}
.dpe-inspect-fallback:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
@media (prefers-reduced-motion: reduce){.dpe-chevron,.dpe-glyph,.dpe-inspect-fallback{transition:none}}
`;
    //#endregion

    //#region glyphs
    const svg = (attrs, paths) =>
      h(
        'svg',
        { viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true, focusable: false, ...attrs },
        paths.map((path, index) =>
          h('path', {
            key: index,
            d: path.d,
            fill: path.fill ?? 'none',
            stroke: path.fill === undefined ? 'currentColor' : 'none',
            strokeWidth: 1.3,
            strokeLinecap: 'round',
            strokeLinejoin: 'round'
          })
        )
      );

    const SearchGlyph = () =>
      svg({ style: { display: 'block' } }, [
        { d: 'M6.9 2.5a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8Z' },
        { d: 'm10.2 10.2 3.3 3.3' }
      ]);
    const FileGlyph = () =>
      svg({ style: { display: 'block' }, width: 11, height: 11 }, [
        { d: 'M3.9 1.9h4.8l3.1 3.1v9.1H3.9z' },
        { d: 'M8.6 2v3.2h3.2' }
      ]);
    const FolderGlyph = () =>
      svg({ style: { display: 'block' }, width: 11, height: 11 }, [
        { d: 'M1.8 3.4h4.1l1.2 1.6h7.1v7.6H1.8z', fill: 'currentColor' }
      ]);
    const StatusGlyph = () => svg({ style: { display: 'block' } }, [{ d: 'M1.5 8h3.1l1.5-4 2.6 8 1.4-4h3.4' }]);
    const ChevronGlyph = () => svg({ style: { display: 'block' } }, [{ d: 'm6 4 4 4-4 4' }]);
    //#endregion

    //#region shared view
    function InspectFallback({ label, onClick }) {
      return h('button', { type: 'button', className: 'dpe-inspect-fallback', onClick },
        svg({ width: 12, height: 12 }, [{ d: 'M5 4.5 1.5 8 5 11.5 M11 4.5 14.5 8 11 11.5 M9.4 3.5 6.6 12.5' }]),
        label
      );
    }

    /**
     * Disclosure shell shared by both cards: one dim text row plus plain
     * left-aligned body text. The row is a `div[role=button]` like the
     * first-party ToolRow, so its text stays selectable; Enter/Space toggles it.
     */
    function CardShell(props) {
      const { toolName, title, glyph, summary, summaryTone, suffix, state, expandable } = props;
      const { disclosure, body, inspect, t, callId, bodyLabel } = props;
      const bodyId = callId === undefined ? undefined : `dpe-body-${callId}`;
      const hasBody = body !== null && body !== undefined && body !== false;
      const open = expandable && disclosure.expanded;
      const onKeyDown = (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        event.stopPropagation();
        disclosure.toggle();
      };
      const rowProps = { className: 'dpe-row', role: expandable ? 'button' : undefined };
      if (expandable) {
        rowProps.tabIndex = 0;
        rowProps['aria-expanded'] = open ? 'true' : 'false';
        if (bodyId !== undefined && hasBody) rowProps['aria-controls'] = bodyId;
        rowProps['data-expandable'] = 'true';
        rowProps.onClick = disclosure.toggle;
        rowProps.onKeyDown = onKeyDown;
      }
      if (open) rowProps['data-open'] = 'true';
      // Same shape as the first-party ToolRow: `[glyph][title] · [summary] [suffix]`
      // - one 2px dot with 8px margins before the first detail run, and the
      // suffix simply follows it (no second separator, no right alignment).
      const hasSummary = summary !== '';
      const hasSuffix = suffix !== undefined && suffix !== null && suffix !== '';
      return h(
        'div',
        { className: 'dpe-root', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': state },
        h(
          'div',
          rowProps,
          h(
            'span',
            { className: 'dpe-leading', 'aria-hidden': true },
            h('span', { className: 'dpe-glyph' }, glyph),
            expandable && h('span', { className: 'dpe-chevron' }, h(ChevronGlyph))
          ),
          h('span', { className: 'dpe-title' }, title),
          (hasSummary || hasSuffix) && h('span', { className: 'dpe-sep', 'aria-hidden': true }),
          hasSummary && h('span', { className: 'dpe-summary', 'data-tone': summaryTone, title: summary }, summary),
          hasSuffix && h('span', { className: 'dpe-suffix' }, suffix)
        ),
        open &&
          h(
            'div',
            { className: 'dpe-body' },
            hasBody &&
              h(
                'div',
                {
                  className: 'dpe-io',
                  id: bodyId,
                  role: bodyLabel === undefined ? undefined : 'group',
                  'aria-label': bodyLabel
                },
                body
              ),
            typeof inspect === 'function' && h(InspectButton, { label: t('inspect'), onClick: inspect })
          )
      );
    }

    /** Use the owner-supplied disclosure Hook; fall back to local state if it is absent. */
    function useCardDisclosure(useDisclosure) {
      const [local, setLocal] = React.useState(false);
      const owner = typeof useDisclosure === 'function' ? useDisclosure() : null;
      const expanded = owner !== null && typeof owner.expanded === 'boolean' ? owner.expanded : local;
      const toggle = owner !== null && typeof owner.toggle === 'function' ? owner.toggle : () => setLocal((value) => !value);
      return { expanded, toggle };
    }

    /** One plain text line of the output block. */
    function Line(props) {
      return h('div', { className: 'dpe-line', 'data-tone': props.tone }, props.children);
    }

    /** Recorded result text for results this half cannot project (old logs, foreign writers). */
    function RecordedBody(props) {
      if (props.text === '') return null;
      const text =
        props.text.length > RECORDED_TEXT_LIMIT ? `${props.text.slice(0, RECORDED_TEXT_LIMIT)}\n…` : props.text;
      return [h(Line, { key: 'label' }, props.title), h(Line, { key: 'text' }, text)];
    }
    //#endregion

    //#region everything_search
    /** Sort-order label key lookup with a safe default. */
    function sortLabelKey(sort) {
      const known = [
        'name', 'path', 'size', 'extension', 'type', 'date-created', 'date-modified',
        'attributes', 'file-list-filename', 'run-count', 'recent', 'date-accessed', 'date-run'
      ];
      return `search.sort.${known.includes(sort) ? sort : 'name'}`;
    }

    function SearchHit({ row, openFile, localeTag, t }) {
      const [expanded, setExpanded] = React.useState(false);
      const [copy, setCopy] = React.useState('copy');
      const timerRef = React.useRef(null);
      React.useEffect(() => () => {
        if (timerRef.current !== null && typeof clearTimeout === 'function') clearTimeout(timerRef.current);
      }, []);
      const label = row.folder ? (/[\\/]$/.test(row.name) ? row.name : row.name + '/') : row.name;
      const canOpen = !row.folder && typeof openFile === 'function';
      const clearTimer = () => {
        if (timerRef.current !== null && typeof clearTimeout === 'function') {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      };
      const copyPath = async () => {
        clearTimer();
        try {
          await navigator.clipboard.writeText(row.path);
          clearTimer();
          setCopy('copied');
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            setCopy('copy');
          }, 1600);
        } catch {
          clearTimer();
          setExpanded(true);
          setCopy('manual');
        }
      };
      return h('li', { className: 'dpe-hit' },
        h('div', { className: 'dpe-hit-main' },
          h('span', { className: 'dpe-hit-icon', 'aria-hidden': true }, h(row.folder ? FolderGlyph : FileGlyph)),
          h(canOpen ? 'button' : 'span', {
            className: 'dpe-hit-name', title: row.path,
            ...(canOpen ? {
              type: 'button', 'aria-label': t('search.openAria', { name: row.name }),
              onClick: () => openFile(row.path)
            } : {})
          }, label),
          h('button', {
            type: 'button', className: 'dpe-hit-path', title: row.path,
            'aria-expanded': expanded, 'aria-label': t('search.path', { name: row.name }),
            onClick: () => {
              const next = !expanded;
              setExpanded(next);
              if (!next && copy === 'manual') setCopy('copy');
            }
          }, compactParentPath(parentPath(row.path)) || row.path)
        ),
        h('span', { className: 'dpe-hit-meta' }, row.folder ? t('search.folderWord') : formatBytes(row.size) || '—'),
        h('time', { className: 'dpe-hit-meta', dateTime: row.modified, title: row.modified }, formatModified(row.modified, localeTag) || '—'),
        h('button', {
          type: 'button', className: 'dpe-copy', onClick: copyPath,
          title: t('search.' + copy), 'aria-label': t('search.' + copy) + ' ' + row.name
        }, svg({ width: 16, height: 16 }, copy === 'copied'
          ? [{ d: 'M2 8l4 4 8-9' }]
          : [{ d: 'M6 5h7.5v9H6z' }, { d: 'M3.5 11H2V2h7.5v1' }])),
        expanded && copy === 'manual' && h('span', { className: 'dpe-note', role: 'status' }, t('search.manual')),
        expanded && h('code', { className: 'dpe-fullpath' }, row.path)
      );
    }

    // Local navigation only touches the snapshot saved with this call.
    function SearchBody({ model, localeTag, openFile, t }) {
      const [filter, setFilter] = React.useState('');
      const [page, setPage] = React.useState(0);
      const count = n => formatCount(n, localeTag);
      const term = filter.trim().toLowerCase();
      const matches = term ? model.rows.filter(row => row.path.toLowerCase().includes(term)) : model.rows;
      const pages = Math.ceil(matches.length / CARD_ROW_DISPLAY);
      const currentPage = pages > 0 ? Math.min(page, pages - 1) : 0;
      const start = currentPage * CARD_ROW_DISPLAY;
      const visible = matches.slice(start, start + CARD_ROW_DISPLAY);
      const end = start + visible.length;
      const total = model.total === 1 ? t('search.matchOne') : t('search.matches', { total: count(model.total) });
      const updateFilter = value => {
        setFilter(value);
        setPage(0);
      };
      if (!model.returned) {
        return h('div', null,
          h('strong', null, model.total ? total + ' · ' + t('search.end') : t('search.emptyTitle')),
          h(Line, null, t(model.total ? 'search.restart' : 'search.emptyHint'))
        );
      }
      const range = () => {
        if (term) return t('search.filtered', { n: count(matches.length) });
        if (start || model.offset) return t('search.range', {
          start: count(model.offset + start + 1), end: count(model.offset + end)
        });
        return t('search.showing', { returned: count(end), total: count(model.returned) });
      };
      const filterLabel = t('search.filter', { n: count(model.rows.length) });
      return h('div', null,
        h('div', { className: 'dpe-toolbar' },
          h('div', null,
            h('strong', null, total),
            h('div', { className: 'dpe-sort' }, t('search.sortedBy', {
              sort: t(sortLabelKey(model.sort)),
              order: t(model.descending ? 'search.order.descending' : 'search.order.ascending')
            }))
          ),
          model.rows.length > CARD_ROW_DISPLAY && h('div', { className: 'dpe-filter' },
            h(SearchGlyph),
            h('input', {
              type: 'text', value: filter, placeholder: filterLabel, 'aria-label': filterLabel,
              onChange: event => updateFilter(event.target.value),
              onKeyDown: event => {
                if (event.key === 'Escape' && filter) {
                  event.stopPropagation();
                  updateFilter('');
                }
              }
            }),
            filter && h('button', { type: 'button', 'aria-label': t('search.clear'), onClick: () => updateFilter('') }, '×')
          )
        ),
        visible.length > 0 && h('div', { className: 'dpe-head', 'aria-hidden': true },
          ...['name', 'size', 'modified'].map(key => h('span', { key }, t('search.' + key)))
        ),
        visible.length > 0
          ? h('ul', { className: 'dpe-hit-list' }, (() => {
              const seen = new Map();
              return visible.map(row => {
                const n = seen.get(row.path) ?? 0;
                seen.set(row.path, n + 1);
                const key = n === 0 ? row.path : `${row.path}\0${n}`;
                return h(SearchHit, { key, row, openFile, localeTag, t });
              });
            })())
          : term !== '' ? h('div', { className: 'dpe-empty' }, t('search.localEmpty')) : null,
        pages > 1 && h('div', { className: 'dpe-pager' },
          h('span', { role: 'status' }, range()),
          h('div', { className: 'dpe-controls' },
            h('button', { type: 'button', disabled: currentPage === 0, onClick: () => setPage(currentPage - 1) }, t('search.prev')),
            h('span', null, (currentPage + 1) + ' / ' + pages),
            h('button', { type: 'button', disabled: currentPage + 1 >= pages, onClick: () => setPage(currentPage + 1) }, t('search.next'))
          )
        ),
        model.rows.length < model.returned && h('div', { className: 'dpe-note' },
          t('search.saved', { n: count(model.rows.length), returned: count(model.returned) }))
      );
    }

    /** Search card. */
    function EverythingSearchCard(props) {
      const { block, phase, openFile, inspect, useDisclosure, t: bound } = props;
      const disclosure = useCardDisclosure(useDisclosure);
      const t = makeTranslator(bound);
      const localeTag = detectLocaleTag();
      const state = rowState(props);
      const running = phase !== 'result';
      const meta = state === 'ok' ? cardMeta(block) : null;
      const model = meta === null ? null : normalizeSearchMeta(meta);
      const query = model !== null && model.query !== '' ? model.query : argText(block, 'query');
      const recorded = phase === 'result' && !model ? resultText(block) : '';
      const failedMessage = state === 'error' ? recorded.replace(/^Error:\s*/i, '').trim() : '';
      const kind = state === 'ok' ? null : failureKind(failedMessage);

      let summary = query;
      let summaryTone;
      let suffix = null;
      if (running) {
        summary = query === '' ? t(state === 'preparing' ? 'state.preparing' : 'state.searching') : query;
      } else if (state === 'stopped') {
        suffix = t('state.stopped');
      } else if (state === 'error') {
        summary = failedMessage === '' ? t('search.failedTitle') : firstLine(failedMessage);
        summaryTone = 'error';
      } else if (model !== null) {
        if (model.returned === 0) suffix = t(model.total ? 'search.end' : 'search.noMatches');
        else suffix = `${formatCount(model.returned, localeTag)}/${formatCount(model.total, localeTag)}`;
      }

      let body = null;
      if (phase === 'result') {
        if (state === 'stopped') {
          body = h(Line, null, recorded || t('state.stopped'));
        } else if (state === 'error') {
          body = [
            h(Line, { key: 'state', tone: 'error' }, kind === 'notRunning' ? t('search.notRunningTitle') : t('search.failedTitle')),
            failedMessage !== '' ? h(Line, { key: 'message', tone: 'error' }, failedMessage) : null,
            h(
              Line,
              { key: 'hint' },
              `${t('hint.title')}: ${kind === 'notRunning' ? t('hint.notRunning') : t('hint.searchGeneric')}`
            )
          ].filter(Boolean);
        } else if (model !== null) {
          body = h(SearchBody, { key: props.callId, model, localeTag, openFile, t });
        } else {
          body = recorded !== '' ? h(RecordedBody, { title: t('search.recordedResult'), text: recorded }) : null;
        }
      }
      const expandable = phase === 'result' && (body !== null || typeof inspect === 'function');
      const resultsLabel =
        model === null
          ? undefined
          : model.total === 0
            ? t('search.resultsAriaEmpty')
            : model.total === 1 && model.returned === 1
              ? t('search.resultsAriaOne')
              : t('search.resultsAria', {
                  returned: formatCount(model.returned, localeTag),
                  total: formatCount(model.total, localeTag)
                });

      return h(CardShell, {
        toolName: props.toolName,
        callId: props.callId,
        title: t('search.title'),
        glyph: h(SearchGlyph),
        summary,
        summaryTone,
        suffix,
        state,
        expandable,
        disclosure,
        body,
        bodyLabel: resultsLabel,
        inspect,
        t
      });
    }
    //#endregion

    //#region everything_status
    function statusWord(model, t) {
      if (model.available) {
        if (model.databaseLoaded === false) return t('status.indexLoadingWord');
        return t(model.databaseLoaded ? 'status.ready' : 'status.state.available');
      }
      const missing = model.errorCode ? model.errorCode === 'IPC' : failureKind(model.error) === 'notRunning';
      return t(missing ? 'status.state.notRunning' : 'status.state.unavailable');
    }

    function StatusBody({ model, t }) {
      const health = !model.available ? 'down' : model.databaseLoaded === false ? 'loading' : 'ready';
      const rows = [
        ['error', model.error],
        ['platform', model.platform], ['sdkDll', model.sdkDll]
      ];
      const hint = DICT.en['status.hint.' + model.errorCode]
        ? t('status.hint.' + model.errorCode) : model.hint ?? t('status.hintGeneric');
      return h('div', null,
        h('div', { className: 'dpe-health', 'data-health': health },
          h('strong', null, model.available ? 'Everything' : statusWord(model, t)),
          model.clientVersion && h('span', null, 'v' + model.clientVersion),
          model.autoStart !== undefined && h('span', { className: 'dpe-start' },
            t('status.field.autoStart') + ' · ' + t(model.autoStart ? 'status.on' : 'status.off'))
        ),
        health === 'loading' && h(Line, null, t('status.loading')),
        !model.available && h('div', { className: 'dpe-note' }, hint),
        rows.some(([, value]) => value) && h('details', { className: 'dpe-details' },
          h('summary', null, t('status.details')),
          h('dl', null, rows.filter(([, value]) => value).flatMap(([key, value]) => [
            h('dt', { key }, t('status.field.' + key)), h('dd', { key: key + '-value' }, value)
          ]))
        )
      );
    }

    /** Everything availability card. */
    function EverythingStatusCard(props) {
      const { block, phase, inspect, useDisclosure, t: bound } = props;
      const disclosure = useCardDisclosure(useDisclosure);
      const t = makeTranslator(bound);
      const localeTag = detectLocaleTag();
      const state = rowState(props);
      const running = phase !== 'result';
      const meta = state === 'ok' ? cardMeta(block) : null;
      const model = meta === null ? null : normalizeStatusMeta(meta);
      const recorded = phase === 'result' && !model ? resultText(block) : '';

      let summary = t('status.state.unknown');
      let summaryTone;
      let suffix = null;
      if (running) {
        summary = t('state.checking');
      } else if (state === 'stopped') {
        summary = t('state.stopped');
      } else if (state === 'error') {
        summary = firstLine(recorded.replace(/^Error:\s*/i, '').trim()) || t('status.state.failed');
        summaryTone = 'error';
      } else if (model === null) {
        summary = firstLine(recorded) || t('status.state.unknown');
      } else if (model.available) {
        summary = statusWord(model, t);
        if (model.databaseLoaded !== false && model.indexedItems !== undefined) {
          suffix = t(model.indexedItems === 1 ? 'status.itemValue' : 'status.itemsValue', {
            n: formatCount(model.indexedItems, localeTag)
          });
        }
      } else {
        summary = statusWord(model, t);
        summaryTone = 'error';
      }

      let body = null;
      if (phase === 'result') {
        if (state === 'stopped') {
          body = h(Line, null, recorded || t('state.stopped'));
        } else if (state === 'error') {
          const message = recorded.replace(/^Error:\s*/i, '').trim();
          body = [
            h(Line, { key: 'state', tone: 'error' }, t('status.state.failed')),
            message !== '' ? h(Line, { key: 'message', tone: 'error' }, message) : null,
            h(Line, { key: 'hint' }, `${t('hint.title')}: ${t('status.hintGeneric')}`)
          ].filter(Boolean);
        } else if (model !== null) {
          body = h(StatusBody, { model, t });
        } else {
          body = recorded !== '' ? h(RecordedBody, { title: t('search.recordedResult'), text: recorded }) : null;
        }
      }
      const expandable = phase === 'result' && (body !== null || typeof inspect === 'function');

      return h(CardShell, {
        toolName: props.toolName,
        callId: props.callId,
        title: t('status.title'),
        glyph: h(StatusGlyph),
        summary,
        summaryTone,
        suffix,
        state,
        expandable,
        disclosure,
        body,
        bodyLabel: t('status.detailsAria'),
        inspect,
        t
      });
    }
    //#endregion

    // The host owns the value, its revision and persistence in the current profile.
    function StartupSetting({ form, t: bound }) {
      const t = makeTranslator(bound);
      const subscribe = React.useCallback(
        listener => (typeof form.subscribe === 'function' ? form.subscribe(listener) : () => {}),
        [form]
      );
      const snapshot = React.useSyncExternalStore(subscribe, () => form.getSnapshot());
      const [saving, setSaving] = React.useState(false);
      const [failed, setFailed] = React.useState(false);
      const savingRef = React.useRef(false);
      const ready = snapshot?.status === 'ready' && typeof snapshot?.value?.autoStart === 'boolean';
      const enabled = ready && snapshot.value.autoStart;
      const writable = ready && snapshot?.writable === true;
      const toggle = async () => {
        if (!writable || saving || savingRef.current) return;
        savingRef.current = true;
        setSaving(true);
        setFailed(false);
        try {
          const ops = [{ op: 'set', path: ['autoStart'], value: !enabled }];
          setFailed(!await form.mutate(ops, snapshot?.revision));
        } catch {
          setFailed(true);
        } finally {
          savingRef.current = false;
          setSaving(false);
        }
      };
      return h('div', { className: 'dpe-setting' },
        h('div', null,
          h('strong', null, t('settings.title')),
          h('small', { id: 'dpe-start-description' }, t('settings.help')),
          failed && h('small', { role: 'alert' }, t('settings.failed')),
          saving && h('small', { role: 'status' }, t('settings.saving')),
          !writable && snapshot?.status !== 'loading' && h('small', null, t('settings.readOnly'))
        ),
        h('button', {
          className: 'dpe-switch', type: 'button', role: 'switch', disabled: !writable || saving,
          'aria-label': t('settings.title'), 'aria-describedby': 'dpe-start-description',
          'aria-checked': enabled, onClick: toggle
        })
      );
    }

    //#region plugin
    /**
     * A throwing view blanks its slot entry with no generic fallback, so every
     * card renders inside this boundary: a crash degrades to one plain row that
     * still names the tool and shows the recorded result's first line.
     */
    class CardBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { failed: false };
      }

      static getDerivedStateFromError() {
        return { failed: true };
      }

      render() {
        if (this.state.failed !== true) return this.props.children;
        const props = this.props.cardProps ?? {};
        const block = props.block ?? {};
        let detail = '';
        try {
          detail = firstLine(resultText(block).replace(/^Error:\s*/i, ''));
        } catch {
          detail = '';
        }
        const title = fallbackTranslate(props.toolName === 'everything_status' ? 'status.title' : 'search.title');
        return h(
          'div',
          { className: 'dpe-root', 'data-tool': props.toolName, 'data-state': 'error', 'data-card-fallback': 'true' },
          h(
            'div',
            { className: 'dpe-row' },
            h('span', { className: 'dpe-title' }, title),
            detail !== '' && h('span', { className: 'dpe-sep', 'aria-hidden': true }),
            detail !== '' && h('span', { className: 'dpe-summary' }, detail)
          )
        );
      }
    }

    /** Render one card inside the crash boundary without owning any hook itself. */
    function guarded(Card) {
      return function GuardedCard(cardProps) {
        return h(CardBoundary, { key: cardProps?.callId, cardProps }, h(Card, cardProps));
      };
    }

    /** Register the card half: copy, stylesheet, and the two keyed Tool views. */
    function apply(ctx) {
      ctx.effect(() => {
        const disposers = [];
        const locale = typeof ctx.get === 'function' ? ctx.get('locale') : undefined;
        if (locale !== undefined && locale !== null && typeof locale.register === 'function') {
          try {
            disposers.push(locale.register(NS, DICT));
          } catch {
            // Localization is a refinement; the built-in dictionaries still render.
          }
        }
        return () => {
          for (const dispose of disposers.reverse()) {
            try {
              dispose();
            } catch {
              // Disposal must not break teardown.
            }
          }
        };
      }, 'everything: tool card dictionaries');

      ctx.effect(() => {
        const tag = document.createElement('style');
        tag.dataset.plugin = 'dsh-plugin-everything';
        tag.dataset.pluginCss = 'dsh-plugin-everything.cards.css';
        tag.textContent = CSS;
        document.head.appendChild(tag);
        return () => {
          tag.remove();
        };
      }, 'everything: tool card styles');

      ctx.slots.inject('tool.call.toolview', function* () {
        yield ctx.slots.register({ name: 'tool.call.toolview', key: 'everything_search', locale: NS }, guarded(EverythingSearchCard));
        yield ctx.slots.register({ name: 'tool.call.toolview', key: 'everything_status', locale: NS }, guarded(EverythingStatusCard));
      });
      // Older clients can still render both cards without the settings service.
      ctx.inject?.(['configForms', 'slots'], settings => {
        settings.slots.inject('plugins.bundle.config', () => settings.slots.register(
          { name: 'plugins.bundle.config', key: 'dsh-plugin-everything', locale: NS },
          props => {
            const form = settings.configForms?.get?.('everything');
            if (!form || typeof form.getSnapshot !== 'function') return null;
            return h(StartupSetting, { form, t: props?.t });
          }
        ));
      });
    }

    return { inject: ['slots', 'locale'], apply };
    //#endregion
  }
});
