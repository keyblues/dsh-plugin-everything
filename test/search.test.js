import { test } from 'node:test';
import { Config } from '../index.js';
import { updateVolatile } from '../vendor/cosmokit/index.mjs';
import assert from 'node:assert/strict';
import { configuration, searchRequest, searchPage } from '../lib/search.js';
import { createService } from '../lib/service.js';
import { renderSearch, searchCardMeta } from '../lib/presentation.js';

const config = configuration();
const row = { path: 'C:\\财务 (a,b)', name: '财务 (a,b)', folder: true, modified: '2026-12-01T00:00:00Z' };
const ipc = { ok: false, errorCode: 'IPC' };

test('DSH updates autoStart live without changing existing settings', () => {
  const raw = Config({ maxResults: 7, sdkPath: 'sdk.dll' });
  const live = configuration(raw);
  assert.equal(live.autoStart, false);
  updateVolatile(raw.autoStart, Config({ autoStart: true }).autoStart);
  assert.equal(live.autoStart, true);
  assert.equal(live.maxResults, 7);
  assert.ok(live.sdkPath.endsWith('sdk.dll'));
  updateVolatile(raw.autoStart, Config({ autoStart: false }).autoStart);
  assert.equal(live.autoStart, false);
});

test('configuration, query preservation and native bounds', () => {
  assert.equal(config.maxResults, 50);
  assert.equal(config.autoStart, false);
  assert.equal(configuration({ maxResults: '999', queryTimeoutMs: 1 }).maxResults, 500);
  assert.equal(configuration({ queryTimeoutMs: 1 }).queryTimeoutMs, 500);
  assert.equal(configuration({ queryTimeoutMs: 1e6 }).queryTimeoutMs, 120000);
  assert.equal(configuration({ maxResults: null }).maxResults, 50);
  const query = ' "C:\\财务 (a,b)\\"  ext:pdf';
  assert.deepEqual(searchRequest({ query, max: -5, sort: 'recent', descending: true }, config),
    { type: 'query', query, max: 1, offset: 0, sort: 22 });
  assert.equal(searchRequest({ query: '', max: 501 }, config).max, 500);
  for (const bad of [-1, 0.3, NaN, 0xffffffff, '2', null]) {
    assert.throws(() => searchRequest({ query, offset: bad }, config), /offset/);
  }
  for (const bad of [undefined, null, 123, 'x\0y']) {
    assert.throws(() => searchRequest({ query: bad }, config), /query/);
  }
});

test('page boundaries, actual sort, directory dates and past-end text agree', () => {
  const request = searchRequest({ query: 'a', offset: 3, max: 1, sort: 'recent' }, config);
  const page = searchPage(request, { total: 5, sort: 14, results: [row] });
  const meta = searchCardMeta({ sort: 'recent' }, page);
  assert.equal(meta.sort, 'date-modified');
  assert.equal(meta.descending, true);
  assert.deepEqual(meta.results, [row]);
  assert.equal(meta.offset, 3);
  assert.equal(page.nextOffset, 4);
  assert.equal(meta.nextOffset, undefined);
  assert.match(renderSearch({}, page)[0].text, /offset=4/);
  const last = searchPage(request, { total: 4, results: [row] });
  assert.equal(last.nextOffset, undefined);
  assert.equal(last.truncated, false);
  const past = searchPage(request, { total: 3, results: [] });
  assert.match(renderSearch({}, past)[0].text, /past the end of 3/);
  assert.throws(() => searchPage(request, { total: 5, results: [] }), /incomplete/);
});

test('unsupported platforms, load failure and timeout give distinct diagnostics', async () => {
  const unsupported = createService(config, {}, undefined, 'linux-x64');
  assert.equal((await unsupported.status()).errorCode, 'PLATFORM');
  await assert.rejects(unsupported.search({ query: '' }), /Windows x64/);
  const mock = { request: async () => ({ ok: false, errorCode: 'SDK_LOAD_FAILED', error: 'DLL missing' }) };
  const service = createService(config, mock, undefined, 'win32-x64');
  assert.match((await service.status()).hint, /sdkPath/);
  mock.request = async () => { throw Object.assign(new Error('timeout'), { code: 'TIMEOUT' }); };
  assert.match((await service.status()).hint, /queryTimeoutMs/);
  mock.request = async () => ipc;
  assert.equal((await service.status()).errorCode, 'IPC');
  await assert.rejects(service.search({ query: '' }), /autoStart/);
});

test('auto-start is opt-in and concurrent callers share one readiness check', async () => {
  let starts = 0;
  let queries = 0;
  const mock = { request: async () => ++queries <= 2 ? ipc :
    { ok: true, databaseLoaded: true, indexedItems: 10, total: 1, results: [row] } };
  const service = createService({ ...config, autoStart: true }, mock, async () => { starts++; }, 'win32-x64');
  const [search, status] = await Promise.all([service.search({ query: '' }), service.status()]);
  assert.equal(starts, 1);
  assert.equal(queries, 5);
  assert.equal(search.total, 1);
  assert.equal(status.indexedItems, 10);
  service.dispose();
  await assert.rejects(service.status(), /disposed/);
});

test('a launch failure and cancellation during startup do not masquerade as IPC failures', async () => {
  const bridge = { request: async () => ipc };
  const auto = { ...config, autoStart: true };
  const launchError = createService(auto, bridge, async () => { throw new Error('ENOENT'); }, 'win32-x64');
  assert.equal((await launchError.status()).errorCode, 'START_FAILED');
  const service = createService(auto, bridge, async () => {}, 'win32-x64');
  const controller = new AbortController();
  const pending = service.status({}, controller);
  await Promise.resolve();
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
  service.dispose();
});

test('extended Everything SDK sort IDs decode accurately and invalid IDs still throw', () => {
  const request = searchRequest({ query: 'a', max: 1, sort: 'name' }, config);
  const extPage = searchPage(request, { total: 1, sort: 7, results: [row] });
  assert.equal(extPage.actualSort, 'extension');
  assert.equal(extPage.actualDescending, false);
  const extMeta = searchCardMeta({ sort: 'name' }, extPage);
  assert.equal(extMeta.sort, 'extension');
  assert.equal(extMeta.descending, false);

  const accessedPage = searchPage(request, { total: 1, sort: 24, results: [row] });
  assert.equal(accessedPage.actualSort, 'date-accessed');
  assert.equal(accessedPage.actualDescending, true);

  for (const badSort of [99, -1, 1.5]) {
    assert.throws(() => searchPage(request, { total: 1, sort: badSort, results: [row] }), /unexpected sort order/);
  }
});

test('renderSearch formats byte unit boundaries without rounding up to 1024', () => {
  const text = renderSearch({}, {
    query: 'q',
    total: 2,
    returned: 2,
    truncated: false,
    results: [
      { path: 'C:\\a.bin', name: 'a.bin', folder: false, size: 1024 * 1024 - 1 },
      { path: 'C:\\b.bin', name: 'b.bin', folder: false, size: 1023 * 1024 }
    ]
  })[0].text;
  assert.match(text, /a\.bin \(1\.0 MB\)/);
  assert.match(text, /b\.bin \(1023 KB\)/);
});

test('service normalizes non-Error throws and adds punctuation before search hints', async () => {
  const mock = {
    request: async () => {
      throw Object.assign(new Error('ENOENT'), { code: 42, hint: 'Retry later.' });
    }
  };
  const service = createService(config, mock, undefined, 'win32-x64');
  const numericStatus = await service.status();
  assert.equal(numericStatus.errorCode, 'SDK');
  assert.equal(numericStatus.error, 'ENOENT');

  mock.request = async () => { throw 'raw failure'; };
  const stringStatus = await service.status();
  assert.equal(stringStatus.errorCode, 'SDK');
  assert.equal(stringStatus.error, 'raw failure');

  mock.request = async () => {
    throw Object.assign(new Error('ENOENT'), { code: 'START_FAILED' });
  };
  await assert.rejects(service.search({ query: '' }), /ENOENT\. Check everythingPath/);
});
