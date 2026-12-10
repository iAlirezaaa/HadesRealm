import assert from 'node:assert/strict';
import test from 'node:test';
import { launchNativeBrowser } from './native-browser-host.mjs';

test('native browser host reports a missing executable instead of hanging', async () => {
  await assert.rejects(launchNativeBrowser('/no-such-realm-browser', { platform: 'test', timeout: 1000 }), /ENOENT/);
});

test('native browser host rejects a process that exits before CDP is ready', async () => {
  await assert.rejects(launchNativeBrowser(process.execPath, { platform: 'test', timeout: 1000 }), /exited:/);
});
