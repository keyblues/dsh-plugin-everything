// Run from an indexed checkout or pass the unpacked package directory.
// Uses only this directory and a short-lived set of known test files.
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = path.resolve(process.argv[2] ?? '.');
const require = createRequire(import.meta.url);
const { apply } = await import(pathToFileURL(path.join(root, 'index.js')));
let host;
const cleanup = [];
const tools = {};
const definitions = [];
if (process.versions.electron) {
  const base = path.join(path.dirname(process.execPath), 'resources/app.asar/dsh/node_modules/@deepseek-ai');
  const boot = require(path.join(base, 'dsh-app-boot/lib/index.js'));
  assert.equal(boot.evaluatePluginCompatibility(require(path.join(root, 'package.json'))), undefined);
  host = require(path.join(base, 'dsh-tools/lib/index.js'));
  const { Context } = require(path.join(base, 'cordis/lib/index.js'));
  const ctx = new Context();
  ctx.provide('systemPrompt');
  ctx.set('systemPrompt', { tools() {} });
  const registry = new host.ToolsService(ctx);
  if (!ctx.tools) ctx.set('tools', registry);
  cleanup.push(() => ctx.fiber.dispose());
  apply(ctx);
  definitions.push(...registry.registrations.getAll());
  console.log('DSH manifest accepted by', boot.getDshRuntimeVersion());
} else {
  apply({
    effect: factory => cleanup.push(factory()),
    tools: { register(tool) { definitions.push(tool); return () => {}; } }
  });
}
assert.deepEqual(definitions.map(tool => tool.name).sort(), ['everything_search', 'everything_status']);
for (const tool of definitions) {
  host?.assertObjectJsonSchema(tool.parameters);
  host?.assertSupportedJsonSchema(tool.output.schema);
  tools[tool.name] = async args => {
    host?.validateJsonSchemaValue(tool.parameters, args);
    const value = await tool.execute(args, { signal: AbortSignal.timeout(15000) });
    host?.validateJsonSchemaValue(tool.output.schema, value);
    assert.equal(tool.output.render(args, value)[0].type, 'text');
    assert.equal(tool.output.presentationMeta(args, value).version, 1);
    return value;
  };
}
const search = tools.everything_search;
let dir;
try {
  const status = await tools.everything_status({});
  assert.equal(status.available, true, status.error);
  assert.ok(status.databaseLoaded && status.indexedItems > 0);
  console.log('Everything', status.clientVersion, 'ready');
  dir = await mkdtemp(path.join(root, '验证 (a,b) '));
  const names = ['a.txt', 'b.txt', 'c 中文 (1,2).txt'];
  await Promise.all(names.map((name, i) => writeFile(path.join(dir, name), 'x'.repeat(i))));
  const query = 'file: ext:txt "' + dir + '\\"';
  let page;
  for (let i = 0; i < 40; i++) {
    page = await search({ query, max: 2 });
    if (page.total === names.length) break;
    await delay(250);
  }
  assert.equal(page.total, 3, 'The test directory must be indexed by Everything');
  assert.equal(page.nextOffset, 2);
  const [last, sorted, folder, past, empty] = await Promise.all([
    search({ query, offset: page.nextOffset }),
    search({ query, sort: 'size', descending: true }),
    search({ query: 'folder: "' + dir + '"' }),
    search({ query, offset: 4 }),
    search({ query: query + ' absent-file' })
  ]);
  assert.deepEqual([...page.results, ...last.results].map(row => row.name), names);
  assert.equal(last.results[0].path, path.join(dir, names[2]));
  assert.ok(Date.parse(last.results[0].modified));
  assert.equal(last.truncated, false);
  assert.deepEqual(sorted.results.map(row => row.size), [2, 1, 0]);
  assert.ok(folder.results.some(row => row.folder && row.path === dir));
  assert.equal(past.total, 3);
  assert.equal(past.returned, 0);
  assert.equal(empty.total, 0);
  console.log('PASS: SDK, Unicode paths, metadata, folders, ordering, concurrent calls and pagination');
} finally {
  if (dir) rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  for (const dispose of cleanup.reverse()) await dispose();
}
