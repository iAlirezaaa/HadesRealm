import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm, unlink, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recordManifest, verifyManifest, validateContext } from '../scripts/browser-evidence-provenance.mjs';

const context = { commit: 'a'.repeat(40), tree: 'b'.repeat(40), runId: '123', attempt: '1' };
async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'realm-provenance-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, 'report.json'), '[]');
  await writeFile(join(dir, 'svg-mobile-overview.png'), 'synthetic bytes');
  return dir;
}
test('exact context and bytes verify; recording cannot overwrite old evidence', async t => {
  const dir = await fixture(t);
  await recordManifest(dir, 'svg-mobile', context);
  assert.equal(await verifyManifest(dir, 'svg-mobile', context), 2);
  await assert.rejects(recordManifest(dir, 'svg-mobile', context), /EEXIST/);
});
test('rejects mixed checkout, tree, run, attempt and renderer', async t => {
  const dir = await fixture(t);
  await recordManifest(dir, 'svg-mobile', context);
  for (const [key, value] of Object.entries({ commit: 'c'.repeat(40), tree: 'd'.repeat(40), runId: '124', attempt: '2' })) {
    await assert.rejects(verifyManifest(dir, 'svg-mobile', { ...context, [key]: value }), /mismatch/);
  }
  await assert.rejects(verifyManifest(dir, 'webgl-desktop', context), /mismatch/);
});
test('rejects changed report, altered screenshot, and extra screenshot', async t => {
  const dir = await fixture(t);
  await recordManifest(dir, 'svg-mobile', context);
  const report = join(dir, 'report.json'), image = join(dir, 'svg-mobile-overview.png');
  await writeFile(report, '{}');
  await assert.rejects(verifyManifest(dir, 'svg-mobile', context), /mismatch/);
  await writeFile(report, '[]');
  await writeFile(image, 'tampered bytes!');
  await assert.rejects(verifyManifest(dir, 'svg-mobile', context), /mismatch/);
  await writeFile(image, 'synthetic bytes');
  await writeFile(join(dir, 'extra.png'), 'extra');
  await assert.rejects(verifyManifest(dir, 'svg-mobile', context), /mismatch/);
  await unlink(image);
  await assert.rejects(verifyManifest(dir, 'svg-mobile', context), /mismatch/);
});
test('rejects missing manifest, symlinked screenshot and invalid context', async t => {
  const dir = await fixture(t);
  await assert.rejects(verifyManifest(dir, 'svg-mobile', context), /ENOENT/);
  await symlink(join(dir, 'report.json'), join(dir, 'link.png'));
  await assert.rejects(recordManifest(dir, 'svg-mobile', context), /Not a regular/);
  for (const key of Object.keys(context)) assert.throws(() => validateContext({ ...context, [key]: '' }), /Invalid/);
});
