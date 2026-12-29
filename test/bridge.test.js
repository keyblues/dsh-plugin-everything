import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { acquireBridge, createProcessWorker, SdkBridge } from '../lib/bridge.js';

class StubWorker extends EventEmitter {
  sent = [];
  ref() {}
  unref() {}
  postMessage(message) {
    this.sent.push(message);
    this.emit('sent', message);
  }
  reply(index, result) {
    this.emit('message', { id: this.sent[index].id, ok: true, result });
  }
  async terminate() { this.terminated = true; }
}

function fixture(t, options) {
  const workers = [new StubWorker(), new StubWorker()];
  let i = 0;
  const bridge = new SdkBridge('test', () => workers[i++], options);
  t.after(() => bridge.dispose());
  const request = (timeout = 2000, signal = new AbortController().signal) =>
    bridge.request({ type: 'status' }, timeout, signal);
  return { bridge, request, first: workers[0], second: workers[1] };
}

test('one request at a time, even across an active and a queued cancellation', async t => {
  const { request, first } = fixture(t);
  const a = new AbortController();
  const b = new AbortController();
  const active = request(2000, a.signal);
  const waiting = request(2000, b.signal);
  const last = request();
  a.abort();
  b.abort();
  await assert.rejects(active, { name: 'AbortError' });
  await assert.rejects(waiting, { name: 'AbortError' });
  assert.equal(first.sent.length, 1);
  const sent = once(first, 'sent');
  first.reply(0, 'cancelled');
  await sent;
  first.reply(0, 'duplicate');
  first.reply(1, 'last');
  assert.equal((await last).result, 'last');
  assert.equal(first.sent.length, 2);
});

test('timeout retires only its worker, ignores late replies and exit', async t => {
  const { request, first, second } = fixture(t);
  const sent = once(second, 'sent');
  const timeout = request(20);
  const next = request();
  await assert.rejects(timeout, { code: 'TIMEOUT' });
  await sent;
  assert.ok(first.terminated);
  first.emit('message', { id: second.sent[0].id, ok: true, result: 'stale' });
  first.emit('error', new Error('old worker'));
  first.emit('exit', 1);
  second.reply(0, 'new');
  assert.equal((await next).result, 'new');
});

test('a stalled native termination cannot race a new call or hang its caller', async t => {
  const { request, first, second } = fixture(t, { retireTimeoutMs: 500 });
  let exit;
  first.terminate = () => new Promise(resolve => { exit = resolve; });
  await assert.rejects(request(20), { code: 'TIMEOUT' });
  await assert.rejects(request(20), { code: 'TIMEOUT' });
  assert.equal(second.sent.length, 0);
  const sent = once(second, 'sent');
  const next = request();
  exit();
  await sent;
  second.reply(0, 'recovered');
  assert.equal((await next).result, 'recovered');
});

test('worker crash is recoverable and disposal releases queued and active callers', async t => {
  const { request, first, second, bridge } = fixture(t);
  const active = request();
  first.emit('exit', 7);
  await assert.rejects(active, /exited unexpectedly/);
  const calls = [request(), request()];
  bridge.dispose();
  await Promise.all(calls.map(p => assert.rejects(p, /disposed/)));
  assert.ok(second.terminated);
});

test('bounded retirement recovers when terminate hangs and ignores late termination', async t => {
  const { request, first, second } = fixture(t, { retireTimeoutMs: 40 });
  let exit;
  first.terminate = () => new Promise(resolve => { exit = resolve; });
  await assert.rejects(request(20), { code: 'TIMEOUT' });
  const sent = once(second, 'sent');
  const next = request();
  await sent;
  second.reply(0, 'recovered');
  assert.equal((await next).result, 'recovered');
  exit();
  await Promise.resolve();
  const followUp = request();
  second.reply(1, 'still-healthy');
  assert.equal((await followUp).result, 'still-healthy');
});

test('aborting an unsent active request waiting on retirement frees the queue', async t => {
  const { request, first, second } = fixture(t, { retireTimeoutMs: 500 });
  let exit;
  first.terminate = () => new Promise(resolve => { exit = resolve; });
  await assert.rejects(request(20), { code: 'TIMEOUT' });
  const controller = new AbortController();
  const cancelled = request(2000, controller.signal);
  const next = request();
  controller.abort();
  await assert.rejects(cancelled, { name: 'AbortError' });
  const sent = once(second, 'sent');
  exit();
  await sent;
  assert.equal(second.sent.length, 1);
  second.reply(0, 'ok');
  assert.equal((await next).result, 'ok');
});

test('acquireBridge immediately evicts a retiring bridge on release', t => {
  const key = 'C:\\test-acquire-evict\\Everything64.dll';
  const first = acquireBridge(key);
  const worker = new StubWorker();
  worker.terminate = () => new Promise(() => {});
  first.bridge.worker = worker;
  first.bridge.stop();
  assert.ok(first.bridge.retiring);
  first.release();
  const second = acquireBridge(key);
  t.after(() => second.release());
  assert.notEqual(second.bridge, first.bridge);
});

test('real child process worker recovers immediately after hard-killing an uninterruptible hang', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-everything-bridge-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = join(dir, 'hang-worker.cjs');
  writeFileSync(script, [
    "'use strict';",
    "process.on('disconnect', () => process.exit(0));",
    "process.on('message', message => {",
    "  if (message.type === 'hang') {",
    '    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);',
    '  }',
    '  process.send({ id: message.id, ok: true, pid: process.pid });',
    '});'
  ].join('\n'));
  const bridge = new SdkBridge('test', () => createProcessWorker(script));
  t.after(() => bridge.dispose());

  const first = await bridge.request({ type: 'ping' }, 2000, new AbortController().signal);
  assert.equal(first.ok, true);
  assert.ok(Number.isInteger(first.pid));

  await assert.rejects(
    bridge.request({ type: 'hang' }, 80, new AbortController().signal),
    { code: 'TIMEOUT' }
  );

  const recovered = await bridge.request({ type: 'ping' }, 2000, new AbortController().signal);
  assert.equal(recovered.ok, true);
  assert.ok(Number.isInteger(recovered.pid));
  assert.notEqual(recovered.pid, first.pid);
});

test('acquireBridge double release does not dispose another active user', t => {
  const key = 'C:\\test-acquire-double-release\\Everything64.dll';
  const first = acquireBridge(key);
  const second = acquireBridge(key);
  first.release();
  first.release();
  const third = acquireBridge(key);
  t.after(() => {
    second.release();
    third.release();
  });
  assert.equal(third.bridge, second.bridge);
});

test('SdkBridge.request after dispose rejects without spawning a worker', async () => {
  let starts = 0;
  const bridge = new SdkBridge('test', () => {
    starts++;
    return new StubWorker();
  });
  bridge.dispose();
  await assert.rejects(
    bridge.request({ type: 'status' }, 2000, new AbortController().signal),
    /disposed/
  );
  assert.equal(starts, 0);
});
