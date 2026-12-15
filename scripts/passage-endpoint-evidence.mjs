import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Optional close-view evidence, separate from the canonical 205-frame matrix.
export async function capturePassageEndpoint({ page, readState, renderer, routeId, endpoint, expectedFloor,
  directory = 'browser-qa-passage-endpoints' }) {
  assert.match(renderer, /^[a-z0-9-]+$/);
  assert.match(routeId, /^[a-z0-9-]+$/);
  assert.ok(endpoint === 0 || endpoint === 1);
  assert.ok(expectedFloor.length === 3 && expectedFloor.every(Number.isFinite));
  const validate = state => {
    assert.equal(state.id, routeId);
    assert.equal(state.canvasId, routeId);
    assert.equal(state.mode, 'walk');
    assert.equal(state.canvasMode, 'walk');
    assert.equal(state.playing, 'false');
    assert.equal(state.progress, endpoint);
    assert.equal(state.canvasProgress, endpoint);
    assert.ok(state.floor?.length === 3 && state.floor.every(Number.isFinite));
    assert.ok(state.floor.every((v, i) => Math.abs(v - expectedFloor[i]) <= .00006), 'Endpoint floor does not match portal');
  };
  const before = await readState();
  validate(before);
  const png = await page.screenshot({ timeout: 90000 });
  const after = await readState();
  validate(after);
  assert.deepEqual(after, before, 'Passage state drifted during endpoint capture');
  const stem = `${renderer}-${routeId}-${endpoint === 0 ? 'entrance' : 'destination'}`;
  const record = { file: stem + '.png', sha256: createHash('sha256').update(png).digest('hex'),
    renderer, routeId, endpoint, expectedFloor, state: after, viewport: page.viewportSize() };
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, record.file), png);
  await writeFile(join(directory, stem + '.json'), JSON.stringify(record, null, 2) + '\n');
  return record;
}
