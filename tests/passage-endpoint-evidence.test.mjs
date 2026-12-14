import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { capturePassageEndpoint } from '../scripts/passage-endpoint-evidence.mjs';

const routeId = 'taenarum-descent', expectedFloor = [-321, .795, 113];
const state = { id: routeId, canvasId: routeId, mode: 'walk', canvasMode: 'walk',
  progress: 1, canvasProgress: 1, playing: 'false', floor: expectedFloor };
const png = Buffer.from('test screenshot bytes');
const page = { screenshot: async () => png, viewportSize: () => ({ width: 390, height: 844 }) };
const options = { page, renderer: 'svg-mobile', routeId, endpoint: 1, expectedFloor };
async function isolated(run) {
  const directory = await mkdtemp(join(tmpdir(), 'realm-endpoint-'));
  try { await run(directory); } finally { await rm(directory, { recursive: true, force: true }); }
}

test('writes a paired screenshot and exact endpoint metadata with a byte hash', async () => isolated(async directory => {
  const record = await capturePassageEndpoint({ ...options, directory, readState: async () => structuredClone(state) });
  assert.equal(record.file, 'svg-mobile-taenarum-descent-destination.png');
  assert.equal(record.sha256, createHash('sha256').update(png).digest('hex'));
  assert.deepEqual(await readFile(join(directory, record.file)), png);
  assert.deepEqual(JSON.parse(await readFile(join(directory, record.file.replace('.png', '.json')), 'utf8')), record);
}));

test('rejects checkpoint, wrong floor, wrong route, wrong mode and playing state before capture', async () => isolated(async directory => {
  for (const patch of [{ progress: .33 }, { canvasProgress: .33 }, { floor: [0, 0, 0] },
    { canvasId: 'avernus-descent' }, { canvasMode: 'section' }, { playing: 'true' }]) {
    await assert.rejects(capturePassageEndpoint({ ...options, directory, readState: async () => ({ ...state, ...patch }),
      page: { ...page, screenshot: async () => assert.fail('must not capture invalid state') } }));
  }
  assert.deepEqual(await readdir(directory), []);
}));

test('rejects capture-time drift without producing evidence files', async () => isolated(async directory => {
  let calls = 0;
  await assert.rejects(capturePassageEndpoint({ ...options, directory, readState: async () => ({ ...state,
    floor: calls++ === 0 ? expectedFloor : [-321, .79501, 113] }) }), /drifted/);
  assert.deepEqual(await readdir(directory), []);
}));
