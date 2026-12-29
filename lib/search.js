import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isVolatile } from '../vendor/cosmokit/index.mjs';

export const PLATFORM = process.platform + '-' + process.arch;
export const MAX_RESULTS = 500;

// Everything_SetSort uses odd numbers for ascending and the next value for descending.
const SORTS = { name: 1, path: 3, size: 5, 'date-created': 11, 'date-modified': 13, recent: 21 };
const SDK_SORTS = {
  1: 'name',
  3: 'path',
  5: 'size',
  7: 'extension',
  9: 'type',
  11: 'date-created',
  13: 'date-modified',
  15: 'attributes',
  17: 'file-list-filename',
  19: 'run-count',
  21: 'recent',
  23: 'date-accessed',
  25: 'date-run'
};
const SDK_SORT_NAMES = new Set(Object.values(SDK_SORTS));
export const SORT_NAMES = Object.keys(SORTS);

function bounded(value, fallback, min, max) {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.trunc(n))) : fallback;
}

function location(value, fallback) {
  return typeof value === 'string' && value.trim() ? path.resolve(value.trim()) : fallback;
}

export function configuration(raw) {
  return {
    maxResults: bounded(raw?.maxResults, 50, 1, MAX_RESULTS),
    queryTimeoutMs: bounded(raw?.queryTimeoutMs, 10000, 500, 120000),
    // DSH updates the volatile reference in place when the settings page saves.
    get autoStart() {
      const setting = raw?.autoStart;
      return (isVolatile(setting) ? setting.get() : setting) === true;
    },
    everythingPath: location(raw?.everythingPath, 'C:\\Program Files\\Everything\\Everything.exe'),
    sdkPath: location(raw?.sdkPath, fileURLToPath(new URL('../native/Everything64.dll', import.meta.url)))
  };
}

export function sortName(value) {
  return SORT_NAMES.includes(value) ? value : 'name';
}

export function knownSortName(value) {
  return typeof value === 'string' && SDK_SORT_NAMES.has(value) ? value : undefined;
}

export function searchRequest(args, config) {
  if (typeof args?.query !== 'string' || args.query.includes('\0')) {
    throw new TypeError('query must be a string without NUL characters. Use "" to match all items.');
  }
  const offset = args.offset === undefined ? 0 : args.offset;
  if (!Number.isInteger(offset) || offset < 0 || offset > 0x7fffffff) {
    throw new RangeError('offset must be an integer between 0 and 2147483647.');
  }
  return {
    type: 'query',
    query: args.query,
    max: bounded(args.max, config.maxResults, 1, MAX_RESULTS),
    offset,
    sort: SORTS[sortName(args.sort)] + Number(args.descending === true)
  };
}

export function searchPage(request, reply) {
  const { query, offset } = request;
  const { total, results } = reply;
  const returned = results.length;
  const end = offset + returned;
  if (!Number.isSafeInteger(total) || total < 0 || returned !== Math.min(request.max, Math.max(0, total - offset))) {
    throw new Error('Everything returned an incomplete page. Retry the search.');
  }
  const page = { query, total, returned, truncated: end < total, results };
  if (offset) page.offset = offset;
  if (page.truncated) page.nextOffset = end;
  if (reply.sort && reply.sort !== request.sort) {
    const base = Number.isInteger(reply.sort) && reply.sort >= 1 ? (reply.sort % 2 ? reply.sort : reply.sort - 1) : -1;
    const actual = SDK_SORTS[base];
    if (!actual) throw new Error('Everything returned an unexpected sort order (' + reply.sort + ').');
    page.actualSort = actual;
    page.actualDescending = reply.sort % 2 === 0;
  }
  return page;
}
