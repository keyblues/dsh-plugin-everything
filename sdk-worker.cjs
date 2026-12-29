'use strict';

const [dllPath, koffiPath] = process.argv.slice(2);
if (typeof process.send !== 'function' || !dllPath || !koffiPath) {
  process.exit(1);
}

process.on('disconnect', () => process.exit(0));

const REQUEST_FLAGS =
  0x00000001 | // EVERYTHING_REQUEST_FILE_NAME
  0x00000002 | // EVERYTHING_REQUEST_PATH
  0x00000004 | // EVERYTHING_REQUEST_FULL_PATH_AND_FILE_NAME
  0x00000010 | // EVERYTHING_REQUEST_SIZE
  0x00000040; // EVERYTHING_REQUEST_DATE_MODIFIED

const FILETIME_UNIX_EPOCH_DIFF = 116444736000000000n; // 100 ns ticks between 1601-01-01 and 1970-01-01
const TICKS_PER_MS = 10000n;

const ERROR_TEXT = {
  1: 'out of memory',
  2: 'Everything is not running or its IPC endpoint is unavailable',
  3: 'unable to register the SDK window class',
  4: 'unable to create the SDK listener window',
  5: 'unable to create the SDK listener thread',
  6: 'invalid result index',
  7: 'invalid call',
  8: 'invalid request data',
  9: 'invalid parameter'
};

function loadSdk() {
  const koffi = require(koffiPath);
  const lib = koffi.load(dllPath);
  const fn = (signature) => lib.func(signature);
  return {
    SetSearch: fn('void __stdcall Everything_SetSearchW(const char16_t *text)'),
    SetMax: fn('void __stdcall Everything_SetMax(uint32_t max_results)'),
    SetOffset: fn('void __stdcall Everything_SetOffset(uint32_t offset)'),
    SetSort: fn('void __stdcall Everything_SetSort(uint32_t sort)'),
    SetRequestFlags: fn('void __stdcall Everything_SetRequestFlags(uint32_t flags)'),
    Query: fn('int __stdcall Everything_QueryW(int wait)'),
    GetLastError: fn('uint32_t __stdcall Everything_GetLastError()'),
    GetNumResults: fn('uint32_t __stdcall Everything_GetNumResults()'),
    GetTotResults: fn('uint32_t __stdcall Everything_GetTotResults()'),
    GetResultListSort: fn('uint32_t __stdcall Everything_GetResultListSort()'),
    IsDBLoaded: fn('int __stdcall Everything_IsDBLoaded()'),
    GetMajorVersion: fn('uint32_t __stdcall Everything_GetMajorVersion()'),
    GetMinorVersion: fn('uint32_t __stdcall Everything_GetMinorVersion()'),
    GetRevision: fn('uint32_t __stdcall Everything_GetRevision()'),
    GetBuildNumber: fn('uint32_t __stdcall Everything_GetBuildNumber()'),
    GetResultFullPathName: fn(
      'uint32_t __stdcall Everything_GetResultFullPathNameW(uint32_t index, _Out_ uint16_t *buffer, uint32_t buffer_size)'
    ),
    IsFolderResult: fn('int __stdcall Everything_IsFolderResult(uint32_t index)'),
    GetResultSize: fn('int __stdcall Everything_GetResultSize(uint32_t index, _Out_ int64_t *size)'),
    GetResultDateModified: fn('int __stdcall Everything_GetResultDateModified(uint32_t index, _Out_ int64_t *time)')
  };
}

function readRow(api, index, buffer) {
  const length = api.GetResultFullPathName(index, buffer, buffer.length);
  if (!length || length >= buffer.length - 1) {
    throw new Error('Could not read the complete path at result ' + index + '.');
  }
  const path = Buffer.from(buffer.buffer, 0, length * 2).toString('utf16le');
  const name = path.slice(Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/')) + 1) || path;
  const folder = api.IsFolderResult(index) !== 0;
  const row = { path, name, folder };
  const out = [0];
  if (api.GetResultDateModified(index, out) && out[0] > 0) {
    const ms = Number((BigInt(out[0]) - FILETIME_UNIX_EPOCH_DIFF) / TICKS_PER_MS);
    row.modified = new Date(ms).toISOString();
  }
  if (!folder && api.GetResultSize(index, out)) {
    const size = Number(out[0]);
    if (size >= 0 && Number.isSafeInteger(size)) row.size = size;
  }
  return row;
}

function execute(api, message) {
  const status = message.type === 'status';
  api.SetSearch(status ? '' : message.query);
  api.SetRequestFlags(status ? 1 : REQUEST_FLAGS);
  api.SetSort(status ? 1 : message.sort);
  api.SetOffset(status ? 0 : message.offset);
  api.SetMax(status ? 0 : message.max);
  if (!api.Query(1)) {
    const lastError = api.GetLastError();
    return {
      ok: false, lastError, errorCode: lastError === 2 ? 'IPC' : 'SDK',
      error: ERROR_TEXT[lastError] ?? 'Everything SDK error ' + lastError
    };
  }

  const total = api.GetTotResults();
  if (status) {
    const version = [api.GetMajorVersion(), api.GetMinorVersion(), api.GetRevision(), api.GetBuildNumber()];
    return {
      ok: true,
      clientVersion: version.some(Boolean) ? version.join('.') : undefined,
      databaseLoaded: Boolean(api.IsDBLoaded()),
      indexedItems: total
    };
  }

  if (total === 0 && !api.IsDBLoaded()) {
    return { ok: false, errorCode: 'INDEX_LOADING', error: 'Everything index is still loading.' };
  }
  const count = api.GetNumResults();
  if (count > message.max) throw new Error('Everything exceeded the requested result limit.');
  const buffer = new Uint16Array(32769);
  const results = Array.from({ length: count }, (_, index) => readRow(api, index, buffer));
  return { ok: true, total, sort: api.GetResultListSort(), results };
}

let api;
process.on('message', message => {
  let reply;
  try {
    api ??= loadSdk();
    reply = execute(api, message);
  } catch (error) {
    reply = {
      ok: false,
      errorCode: api ? 'SDK_CALL_FAILED' : 'SDK_LOAD_FAILED',
      error: (api ? 'Everything SDK call failed: ' : 'Everything SDK DLL failed to load: ') + ((error && error.message) || String(error))
    };
  }
  if (!process.connected) process.exit(0);
  try {
    process.send({ id: message.id, ...reply }, error => {
      if (error) process.exit(0);
    });
  } catch {
    process.exit(0);
  }
});
