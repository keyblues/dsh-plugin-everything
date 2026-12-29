import { knownSortName, PLATFORM, sortName } from './search.js';

const CARD_ROW_LIMIT = 100;
const CARD_META_VERSION = 1;

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return undefined;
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

export function renderSearch(args, value) {
  const query = JSON.stringify(value.query);
  const offset = value.offset ?? 0;
  if (value.returned === 0 && value.total > 0) {
    return [{ type: 'text', text: `Offset ${offset} is past the end of ${value.total} matches for ${query}. Retry with offset 0.` }];
  }
  if (value.returned === 0) {
    return [{ type: 'text', text: `No files or folders matched ${query} (0 matches).` }];
  }
  const header = `Showing ${value.returned} of ${value.total} match${value.total === 1 ? '' : 'es'} for ${query}${value.truncated ? ' (truncated)' : ''}.`;
  const lines = [header];
  if (offset) lines.push(`Rows ${offset + 1}–${offset + value.returned}.`);
  if (value.nextOffset !== undefined) lines.push(`Next page: repeat with offset=${value.nextOffset}.`);
  if (value.actualSort) lines.push(`Everything used ${value.actualSort} ${value.actualDescending ? 'descending' : 'ascending'} instead of the requested sort.`);
  for (const item of value.results) {
    if (item.folder) {
      lines.push(`- [dir] ${item.path}${item.modified === undefined ? '' : ` (${item.modified})`}`);
      continue;
    }
    const meta = [];
    const size = formatBytes(item.size);
    if (size !== undefined) meta.push(size);
    if (item.modified !== undefined) meta.push(item.modified);
    lines.push(meta.length === 0 ? `- ${item.path}` : `- ${item.path} (${meta.join(', ')})`);
  }
  return [{ type: 'text', text: lines.join('\n') }];
}

export function renderStatus(args, value) {
  const startup = typeof value.autoStart === 'boolean' ? [`Auto-start: ${value.autoStart ? 'on' : 'off'}.`] : [];
  if (!value.available) {
    const lines = [`Everything is unavailable (${value.platform}).`, ...startup];
    if (value.error !== undefined) lines.push(`Error: ${value.error}`);
    if (value.hint !== undefined) lines.push(value.hint);
    lines.push(`SDK DLL: ${value.sdkDll}`);
    return [{ type: 'text', text: lines.join('\n') }];
  }
  const lines = [
    `Everything ${value.clientVersion ?? '(unknown version)'} is available and the index is ${value.databaseLoaded === false ? 'still loading' : 'ready'}.`,
    `Indexed items: ${value.indexedItems === undefined ? 'unknown' : value.indexedItems}.`,
    ...startup,
    `SDK DLL: ${value.sdkDll}`
  ];
  return [{ type: 'text', text: lines.join('\n') }];
}

/**
 * Persisted presentation projection for `everything_search`.
 * The Client card reads this instead of re-parsing the model-facing text, so a
 * path containing parentheses or a comma can never be misread. Rows are capped
 * at CARD_ROW_LIMIT to keep the Session log small; `shown`/`returned` let the
 * card disclose the cap honestly.
 */
export function searchCardMeta(args, value) {
  const options = args !== null && typeof args === 'object' && !Array.isArray(args) ? args : {};
  const data = value !== null && typeof value === 'object' ? value : {};
  const all = Array.isArray(data.results) ? data.results : [];
  const results = [];
  for (const item of all) {
    if (results.length >= CARD_ROW_LIMIT) break;
    if (item === null || typeof item !== 'object') continue;
    if (typeof item.path !== 'string' || item.path === '') continue;
    const name = typeof item.name === 'string' && item.name !== '' ? item.name : item.path;
    const folder = item.folder === true;
    results.push({
      path: item.path,
      name,
      folder,
      ...(!folder && Number.isFinite(item.size) && item.size >= 0 ? { size: item.size } : {}),
      ...(typeof item.modified === 'string' ? { modified: item.modified } : {})
    });
  }
  return {
    version: CARD_META_VERSION,
    query: typeof data.query === 'string' ? data.query : '',
    total: Number.isFinite(data.total) && data.total >= 0 ? data.total : results.length,
    returned: Number.isFinite(data.returned) && data.returned >= 0 ? data.returned : results.length,
    truncated: data.truncated === true,
    sort: knownSortName(data.actualSort) ?? sortName(options.sort),
    descending: (data.actualDescending ?? options.descending) === true,
    ...(Number.isInteger(data.offset) && data.offset >= 0 ? { offset: data.offset } : {}),
    shown: results.length,
    results
  };
}

/** Persisted presentation projection for `everything_status`. */
export function statusCardMeta(_args, value) {
  const data = value !== null && typeof value === 'object' ? value : {};
  const meta = {
    version: CARD_META_VERSION,
    available: data.available === true,
    platform: typeof data.platform === 'string' ? data.platform : PLATFORM,
    sdkDll: typeof data.sdkDll === 'string' ? data.sdkDll : ''
  };
  if (typeof data.autoStart === 'boolean') meta.autoStart = data.autoStart;
  if (typeof data.clientVersion === 'string') meta.clientVersion = data.clientVersion;
  if (typeof data.databaseLoaded === 'boolean') meta.databaseLoaded = data.databaseLoaded;
  if (Number.isFinite(data.indexedItems) && data.indexedItems >= 0) meta.indexedItems = data.indexedItems;
  if (typeof data.errorCode === 'string') meta.errorCode = data.errorCode;
  if (typeof data.error === 'string') meta.error = data.error;
  if (typeof data.hint === 'string') meta.hint = data.hint;
  return meta;
}
