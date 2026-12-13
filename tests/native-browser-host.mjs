import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

function start(command, args, options = {}) {
  const child = spawn(command, args, options);
  let failure;
  child.on('error', error => { failure = error; });
  return { child, check() {
    if (failure) throw failure;
    if (child.exitCode !== null || child.signalCode !== null) throw new Error(`${command} exited: ${child.exitCode ?? child.signalCode}`);
  } };
}

async function stop(process) {
  if (!process) return;
  const { child } = process;
  if (child.exitCode !== null || child.signalCode !== null || !child.pid) return;
  const exited = new Promise(resolve => child.once('exit', resolve));
  child.kill('SIGTERM');
  await Promise.race([exited, delay(2000)]);
  if (child.exitCode === null && child.signalCode === null) {
    child.kill('SIGKILL');
    await exited;
  }
}

// Chromium descendants can briefly finish profile writes after the parent exits.
// Retry only the transient filesystem errors supported by recursive rm; persistent
// failures still reject, and no browser assertion or interaction timeout changes.
export function removeNativeProfile(profile, remove = rm) {
  return remove(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}

// A teardown failure must never replace the original browser failure.
export async function finishNativeCleanup(cleanup, primaryError, report = console.error) {
  try { await cleanup(); }
  catch (error) {
    if (primaryError === undefined) throw error;
    report('Native browser cleanup also failed:', error);
  }
}

// On Linux use an isolated, real window with a virtual display: no headless
// tab semantics, no Playwright launch defaults or second automation owner.
export async function launchNativeBrowser(executable, { platform = process.platform, timeout = 10000 } = {}) {
  const profile = await mkdtemp(join(tmpdir(), 'realm-native-'));
  let display, chrome;
  const close = async () => {
    try { await stop(chrome); }
    finally { try { await stop(display); } finally { await removeNativeProfile(profile); } }
  };
  const wait = async (probe, process, label) => {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      process.check();
      const result = await probe();
      if (result) return result;
      await delay(50);
    }
    throw new Error(`${label} did not become ready within ${timeout} ms`);
  };
  try {
    const env = { ...process.env };
    if (platform === 'linux') {
      display = start('Xvfb', ['-displayfd', '3', '-screen', '0', '1920x1200x24', '-nolisten', 'tcp'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
      let number = '';
      display.child.stdio[3].on('data', chunk => { number += chunk.toString(); });
      env.DISPLAY = ':' + await wait(() => /^\d+\s*$/.test(number) && number.trim(), display, 'Isolated Xvfb display');
    }
    const args = ['--user-data-dir=' + profile, '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', '--no-first-run', '--no-default-browser-check', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1440,1000'];
    // CI's existing isolated Chromium test also runs without its OS sandbox.
    if (platform === 'linux') args.push('--no-sandbox');
    chrome = start(executable, [...args, 'about:blank'], { env, stdio: 'ignore' });
    const endpoint = await wait(async () => {
      try {
        const [port, socket] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).trim().split(/\r?\n/);
        if (/^\d+$/.test(port) && socket?.startsWith('/devtools/browser/')) return 'http://127.0.0.1:' + port;
      } catch (error) { if (error.code !== 'ENOENT') throw error; }
      return null;
    }, chrome, 'Native Chromium CDP endpoint');
    return { endpoint, close };
  } catch (error) {
    await finishNativeCleanup(close, error);
    throw error;
  }
}
