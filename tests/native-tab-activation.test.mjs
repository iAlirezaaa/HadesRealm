import assert from 'node:assert/strict';
import test from 'node:test';
import { nativeTabTarget, activateNativeTab } from './native-tab-activation.mjs';

test('native tab target is read from the page session and the temporary session is detached', async () => {
  const calls = [], page = {};
  const context = { async newCDPSession(value) {
    assert.equal(value, page);
    return { async send(method) { calls.push(method); return { targetInfo: { type: 'page', targetId: 'page-a' } }; }, async detach() { calls.push('detach'); } };
  } };
  assert.equal(await nativeTabTarget(context, page), 'page-a');
  assert.deepEqual(calls, ['Target.getTargetInfo', 'detach']);
});

test('native tab target rejects non-page targets and still detaches', async () => {
  let detached = false;
  const context = { async newCDPSession() { return { async send() { return { targetInfo: { type: 'worker', targetId: 'worker-a' } }; }, async detach() { detached = true; } }; } };
  await assert.rejects(nativeTabTarget(context, {}), /native Chromium page target/);
  assert.equal(detached, true);
});

test('tab activation uses only the browser target command and propagates failure', async () => {
  const calls = [], browserSession = { async send(...args) { calls.push(args); } };
  await activateNativeTab(browserSession, 'tab-b');
  await activateNativeTab(browserSession, 'tab-a');
  await assert.rejects(activateNativeTab(browserSession, ''), /target is missing/);
  assert.deepEqual(calls, [['Target.activateTarget', { targetId: 'tab-b' }], ['Target.activateTarget', { targetId: 'tab-a' }]]);
  await assert.rejects(activateNativeTab({ async send() { throw new Error('closed'); } }, 'tab-a'), /closed/);
});
