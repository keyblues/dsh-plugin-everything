import { PLATFORM, sortName } from './search.js';

const CARD_ROW_LIMIT = 100;
const CARD_META_VERSION = 1;

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return undefined;
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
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
  const all = Array.isArray(value.results) ? value.results : [];
  const results = [];
  for (const item of all) {
    if (results.length >= CARD_ROW_LIMIT) break;
    if (item === null || typeof item !== 'object') continue;
    if (typeof item.path !== 'string' || item.path === '') continue;
    const name = typeof item.name === 'string' && item.name !== '' ? item.name : item.path;
    results.push({
      path: item.path,
      name,
      folder: item.folder === true,
      ...(!item.folder && Number.isFinite(item.size) ? { size: item.size } : {}),
      ...(typeof item.modified === 'string' ? { modified: item.modified } : {})
    });
  }
  return {
    version: CARD_META_VERSION,
    query: typeof value.query === 'string' ? value.query : '',
    total: Number.isFinite(value.total) ? value.total : results.length,
    returned: Number.isFinite(value.returned) ? value.returned : results.length,
    truncated: value.truncated === true,
    sort: sortName(value.actualSort ?? options.sort),
    descending: (value.actualDescending ?? options.descending) === true,
    ...(Number.isInteger(value.offset) ? { offset: value.offset } : {}),
    shown: results.length,
    results
  };
}

/** Persisted presentation projection for `everything_status`. */
export function statusCardMeta(_args, value) {
  const meta = {
    version: CARD_META_VERSION,
    available: value.available === true,
    platform: typeof value.platform === 'string' ? value.platform : PLATFORM,
    sdkDll: typeof value.sdkDll === 'string' ? value.sdkDll : ''
  };
  if (typeof value.autoStart === 'boolean') meta.autoStart = value.autoStart;
  if (typeof value.clientVersion === 'string') meta.clientVersion = value.clientVersion;
  if (typeof value.databaseLoaded === 'boolean') meta.databaseLoaded = value.databaseLoaded;
  if (Number.isFinite(value.indexedItems)) meta.indexedItems = value.indexedItems;
  if (typeof value.errorCode === 'string') meta.errorCode = value.errorCode;
  if (typeof value.error === 'string') meta.error = value.error;
  if (typeof value.hint === 'string') meta.hint = value.hint;
  return meta;
}
