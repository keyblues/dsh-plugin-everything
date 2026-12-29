import { fork } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { fileURLToPath } from 'node:url';

const WORKER_SCRIPT = fileURLToPath(new URL('../sdk-worker.cjs', import.meta.url));
const KOFFI_PATH = fileURLToPath(new URL('../vendor/koffi/index.cjs', import.meta.url));
const DEFAULT_RETIRE_TIMEOUT_MS = 250;

export function createProcessWorker(scriptPath, args = []) {
  const child = fork(scriptPath, args, {
    execArgv: [],
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    windowsHide: true,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }
  });
  const handle = new EventEmitter();
  let exited = false;
  let exitPromise = null;

  const onParentExit = () => {
    try {
      child.kill('SIGKILL');
    } catch {}
  };
  process.once('exit', onParentExit);

  const markExited = () => {
    if (exited) return;
    exited = true;
    process.off('exit', onParentExit);
  };

  child.on('message', message => handle.emit('message', message));
  child.on('error', error => {
    if (child.pid === undefined) markExited();
    handle.emit('error', error);
  });
  child.on('exit', (code, signal) => {
    markExited();
    handle.emit('exit', code ?? signal ?? 1);
  });

  handle.postMessage = message => {
    if (!child.connected) {
      throw new Error('Everything SDK worker IPC channel is closed.');
    }
    child.send(message, error => {
      if (error) handle.emit('error', error);
    });
  };
  handle.ref = () => {
    if (exited) return;
    child.ref();
    child.channel?.ref?.();
  };
  handle.unref = () => {
    if (exited) return;
    child.unref();
    child.channel?.unref?.();
  };
  handle.terminate = () => {
    handle.unref();
    if (exited || child.exitCode !== null || child.signalCode !== null) {
      markExited();
      return Promise.resolve();
    }
    if (exitPromise) return exitPromise;
    exitPromise = new Promise(resolve => {
      const done = () => {
        markExited();
        child.off('exit', done);
        child.off('error', onError);
        resolve();
      };
      const onError = () => {
        if (child.pid === undefined || child.exitCode !== null || child.signalCode !== null) done();
      };
      child.once('exit', done);
      child.on('error', onError);
      try {
        if (!child.kill('SIGKILL') && (child.pid === undefined || child.exitCode !== null || child.signalCode !== null)) {
          done();
        }
      } catch {
        done();
      }
    });
    return exitPromise;
  };
  return handle;
}

function createWorker(dllPath) {
  return createProcessWorker(WORKER_SCRIPT, [dllPath, KOFFI_PATH]);
}

// The DLL owns mutable process-global state and may block indefinitely inside
// Win32 IPC calls. Run it in an isolated worker process, serialize requests,
// and hard-kill the process on timeout.
export class SdkBridge {
  constructor(dllPath, start = createWorker, { retireTimeoutMs = DEFAULT_RETIRE_TIMEOUT_MS } = {}) {
    this.start = () => start(dllPath);
    this.retireTimeoutMs = retireTimeoutMs;
    this.queue = [];
    this.nextId = 0;
    this.active = null;
    this.worker = null;
    this.retiring = null;
    this.disposed = false;
  }

  request(message, timeoutMs, signal) {
    if (this.disposed) return Promise.reject(new Error('Everything SDK bridge disposed.'));
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const job = { message, id: ++this.nextId, timeoutMs, resolve, reject, signal, sent: false };
      job.abort = () => {
        const index = this.queue.indexOf(job);
        if (index >= 0) {
          this.queue.splice(index, 1);
          reject(signal.reason);
          return;
        }
        if (job === this.active && !job.sent) {
          this.finish(signal.reason);
          return;
        }
        // Let in-flight native calls finish under their existing deadline.
        reject(signal.reason);
      };
      signal.addEventListener('abort', job.abort, { once: true });
      this.queue.push(job);
      this.dispatch();
    });
  }

  dispatch() {
    if (this.disposed || this.active || !this.queue.length) return;
    const job = this.queue.shift();
    this.active = job;
    job.timer = setTimeout(() => {
      const error = new Error('Everything SDK request timed out after ' + job.timeoutMs + ' ms.');
      error.code = 'TIMEOUT';
      this.stop();
      this.finish(error);
    }, job.timeoutMs);
    if (!this.retiring) this.send(job);
  }

  send(job) {
    if (this.disposed) return this.finish(new Error('Everything SDK bridge disposed.'));
    if (job.signal.aborted) return this.finish(job.signal.reason);
    try {
      if (!this.worker) {
        const worker = this.start();
        this.worker = worker;
        worker.on('message', reply => {
          if (worker !== this.worker || !this.active || reply?.id !== this.active.id) return;
          if (reply.errorCode === 'SDK_LOAD_FAILED') this.stop();
          this.finish(null, reply);
        });
        worker.on('error', error => {
          if (worker !== this.worker) return;
          this.stop();
          this.finish(error);
        });
        worker.on('exit', code => {
          if (worker !== this.worker) return;
          this.worker = null;
          this.finish(new Error('Everything SDK worker exited unexpectedly (' + code + ').'));
        });
      }
      this.worker.ref?.();
      job.sent = true;
      this.worker.postMessage({ ...job.message, id: job.id });
    } catch (error) {
      this.stop();
      this.finish(error);
    }
  }

  finish(error, reply) {
    const job = this.active;
    if (!job) return;
    this.active = null;
    clearTimeout(job.timer);
    job.signal.removeEventListener('abort', job.abort);
    if (!this.queue.length) this.worker?.unref?.();
    if (error) job.reject(error);
    else job.resolve(reply);
    queueMicrotask(() => this.dispatch());
  }

  stop() {
    const worker = this.worker;
    if (!worker) return;
    this.worker = null;
    worker.unref?.();
    let terminated;
    try {
      terminated = Promise.resolve(worker.terminate()).catch(() => {});
    } catch {
      terminated = Promise.resolve();
    }
    let timer;
    const budget = new Promise(resolve => {
      timer = setTimeout(resolve, this.retireTimeoutMs);
      timer.unref?.();
    });
    const retiring = Promise.race([terminated, budget]).finally(() => {
      clearTimeout(timer);
      if (this.retiring !== retiring) return;
      this.retiring = null;
      if (!this.disposed && this.active) this.send(this.active);
    });
    this.retiring = retiring;
  }

  dispose() {
    this.disposed = true;
    this.stop();
    const error = new Error('Everything SDK bridge disposed.');
    for (const job of this.queue.splice(0)) {
      job.signal.removeEventListener('abort', job.abort);
      job.reject(error);
    }
    this.finish(error);
  }
}

const bridges = new Map();

export function acquireBridge(dllPath) {
  const key = dllPath.toLowerCase();
  let entry = bridges.get(key);
  if (!entry) {
    entry = { bridge: new SdkBridge(dllPath), users: 0 };
    bridges.set(key, entry);
  }
  entry.users++;
  let released = false;
  return {
    bridge: entry.bridge,
    release() {
      if (released) return;
      released = true;
      if (--entry.users) return;
      entry.bridge.dispose();
      if (bridges.get(key) === entry) bridges.delete(key);
    }
  };
}
