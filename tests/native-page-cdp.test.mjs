import test from 'node:test';
import assert from 'node:assert/strict';
import { connectNativePage } from './native-page-cdp.mjs';

function fixture(t) {
  const calls = [];
  class Socket extends EventTarget {
    static OPEN = 1;
    readyState = 1;
    constructor() { super(); queueMicrotask(() => this.dispatchEvent(new Event('open'))); }
    send(data) {
      const request = JSON.parse(data); calls.push(request);
      const { id, method } = request;
      const result = method === 'Target.getTargets' ? { targetInfos: [{ type: 'page', targetId: 'page' }] }
        : method === 'Target.attachToTarget' ? { sessionId: 'page-session' }
        : method === 'Runtime.evaluate' ? { result: { value: { x: 20, y: 30 } } } : {};
      const reply = method === 'Broken.command' ? { id, error: { message: 'protocol failure' } } : { id, result };
      queueMicrotask(() => this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(reply) })));
    }
    close() { this.readyState = 3; this.dispatchEvent(new Event('close')); }
  }
  t.mock.method(globalThis, 'fetch', async () => ({ json: async () => ({ Browser: 'Chrome/test', webSocketDebuggerUrl: 'ws://localhost/test' }) }));
  const original = Object.getOwnPropertyDescriptor(globalThis, 'WebSocket');
  Object.defineProperty(globalThis, 'WebSocket', { value: Socket, configurable: true, writable: true });
  t.after(() => Object.defineProperty(globalThis, 'WebSocket', original));
  return calls;
}

test('native fixture uses a real target session and pointer input without focus emulation', async t => {
  const calls = fixture(t), page = await connectNativePage('http://localhost');
  try {
    await page.click('#play');
    assert.deepEqual(calls.map(c => c.method), ['Target.getTargets', 'Target.attachToTarget', 'Runtime.enable', 'Page.enable', 'Runtime.evaluate', 'Input.dispatchMouseEvent', 'Input.dispatchMouseEvent', 'Input.dispatchMouseEvent']);
    const pointer = calls.slice(-3);
    assert.deepEqual(pointer.map(c => c.params.type), ['mouseMoved', 'mousePressed', 'mouseReleased']);
    assert.ok(pointer.every(c => c.sessionId === 'page-session' && c.params.x === 20 && c.params.y === 30));
  } finally { page.close(); }
});

test('native fixture propagates protocol failure rather than treating it as success', async t => {
  fixture(t); const page = await connectNativePage('http://localhost');
  try { await assert.rejects(page.command('Broken.command'), /protocol failure/); }
  finally { page.close(); }
  await assert.rejects(page.command('Runtime.evaluate'), /not open/);
});
