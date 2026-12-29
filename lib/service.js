import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { PLATFORM, searchPage, searchRequest } from './search.js';

const hints = {
  PLATFORM: 'Run the Harness on Windows x64.',
  IPC: 'Start Everything.exe, or set "autoStart": true in the everything plugin config.',
  START_FAILED: 'Check everythingPath or start Everything.exe manually.',
  SDK_LOAD_FAILED: 'Check sdkPath, the bundled native/Everything64.dll and the Windows x64 koffi module.',
  TIMEOUT: 'Check Everything responsiveness, narrow the query or increase queryTimeoutMs.',
  INDEX_LOADING: 'Wait until everything_status reports the index is ready, then retry.',
  SDK: 'Check Everything and retry.'
};

function failure(code, message) {
  return Object.assign(new Error(message), { code, hint: hints[code] ?? hints.SDK });
}

function launch(executable) {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, [], { detached: true, stdio: 'ignore' });
    const onError = error => {
      child.off('spawn', onSpawn);
      reject(error);
    };
    const onSpawn = () => {
      child.off('error', onError);
      child.unref();
      resolve();
    };
    child.once('error', onError);
    child.once('spawn', onSpawn);
  });
}

export function createService(config, bridge, start = launch, platform = PLATFORM) {
  const lifetime = new AbortController();
  let starting;

  async function warmUp() {
    try {
      await start(config.everythingPath);
    } catch (error) {
      throw failure('START_FAILED', 'Cannot start Everything: ' + error.message);
    }
    // Probe readiness without re-running the user's potentially expensive query.
    for (const ms of [100, 200, 400, 800, 1000]) {
      await delay(ms, undefined, { signal: lifetime.signal });
      const probe = await bridge.request({ type: 'status' }, config.queryTimeoutMs, lifetime.signal);
      if (probe.ok ? probe.databaseLoaded : probe.errorCode !== 'IPC') return;
    }
  }

  async function waitForStart(signal) {
    signal.throwIfAborted();
    starting ??= warmUp().finally(() => { starting = undefined; });
    let abort;
    const cancelled = new Promise((_, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener('abort', abort, { once: true });
    });
    try {
      await Promise.race([starting, cancelled]);
    } finally {
      signal.removeEventListener('abort', abort);
    }
  }

  async function request(message, signal) {
    signal.throwIfAborted();
    if (platform !== 'win32-x64') throw failure('PLATFORM', 'Everything is only supported on Windows x64.');
    const run = () => bridge.request(message, config.queryTimeoutMs, signal);
    let reply = await run();
    if (reply.errorCode === 'IPC' && config.autoStart) {
      signal.throwIfAborted();
      // Concurrent searches and status checks share one launch and warm-up.
      await waitForStart(signal);
      signal.throwIfAborted();
      reply = await run();
    }
    if (!reply.ok) {
      const message = reply.errorCode === 'IPC'
        ? 'Everything is not running (Everything 客户端未运行) or its IPC endpoint is unavailable.'
        : reply.error ?? 'Unknown SDK error';
      throw failure(reply.errorCode, message);
    }
    return reply;
  }

  function signalFor(exec) {
    return AbortSignal.any(exec?.signal ? [lifetime.signal, exec.signal] : [lifetime.signal]);
  }

  return {
    dispose: () => lifetime.abort(new Error('Everything plugin disposed.')),
    async search(args, exec) {
      const message = searchRequest(args, config);
      const signal = signalFor(exec);
      try {
        return searchPage(message, await request(message, signal));
      } catch (error) {
        signal.throwIfAborted();
        const hint = error?.hint ?? hints[error?.code];
        const detail = error instanceof Error ? error.message : String(error);
        const sep = detail && !/[.!?。！？]$/.test(detail) ? '. ' : ' ';
        throw new Error('Everything search failed: ' + detail + (hint ? sep + hint : ''), { cause: error });
      }
    },
    async status(_args, exec) {
      const base = { platform, sdkDll: config.sdkPath, autoStart: config.autoStart };
      const signal = signalFor(exec);
      try {
        const reply = await request({ type: 'status' }, signal);
        return {
          ...base, available: true, databaseLoaded: reply.databaseLoaded,
          ...(reply.clientVersion ? { clientVersion: reply.clientVersion } : {}),
          indexedItems: reply.indexedItems
        };
      } catch (error) {
        signal.throwIfAborted();
        const message = error instanceof Error ? error.message : String(error);
        const code = typeof error?.code === 'string' ? error.code : 'SDK';
        return {
          ...base, available: false, error: message,
          errorCode: code, hint: error?.hint ?? hints[code] ?? hints.SDK
        };
      }
    }
  };
}
