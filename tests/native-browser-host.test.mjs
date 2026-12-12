import assert from 'node:assert/strict';
import test from 'node:test';
import { launchNativeBrowser, removeNativeProfile, finishNativeCleanup } from './native-browser-host.mjs';
import { mkdtemp, mkdir, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('native browser host reports a missing executable instead of hanging', async () => {
  await assert.rejects(launchNativeBrowser('/no-such-realm-browser', { platform: 'test', timeout: 1000 }), /ENOENT/);
});

test('native browser host rejects a process that exits before CDP is ready', async () => {
  await assert.rejects(launchNativeBrowser(process.execPath, { platform: 'test', timeout: 1000 }), /exited:/);
});

test('profile removal uses bounded recursive retries and does not swallow final errors', async () => {
  const failure = Object.assign(new Error('persistent profile writer'), { code: 'ENOTEMPTY' });
  await assert.rejects(removeNativeProfile('/unused-profile', async (path, options) => {
    assert.equal(path, '/unused-profile');
    assert.deepEqual(options, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    throw failure;
  }), error => error === failure);
});

test('profile removal deletes a real nested directory and is safe when already removed', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'realm-cleanup-test-'));
  try {
    await mkdir(join(profile, 'Default'));
    await writeFile(join(profile, 'Default', 'Preferences'), '{}');
    await removeNativeProfile(profile);
    await assert.rejects(access(profile), { code: 'ENOENT' });
  } finally { await removeNativeProfile(profile); }
});

test('teardown failure is fatal alone but does not replace an existing browser failure', async () => {
  const primary = new Error('visibility assertion failed'), cleanup = new Error('ENOTEMPTY');
  const fail = async () => { throw cleanup; };
  await assert.rejects(finishNativeCleanup(fail), error => error === cleanup);
  const reports = [];
  await assert.rejects(async () => {
    try { throw primary; }
    catch (error) { await finishNativeCleanup(fail, error, (...args) => reports.push(args)); throw error; }
  }, error => error === primary);
  assert.equal(reports.length, 1);
  assert.equal(reports[0][1], cleanup);
});
