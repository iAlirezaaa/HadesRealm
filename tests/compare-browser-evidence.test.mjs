import test from 'node:test';
import assert from 'node:assert/strict';
import { compareCaptureFiles, compareEvidence } from '../scripts/compare-browser-evidence.mjs';
import { EXPECTED_CAPTURES } from '../scripts/verify-browser-evidence.mjs';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sample = () => ({ mode: 'webgl-desktop', files: Array.from({length: EXPECTED_CAPTURES}, (_, i) => ({name: `webgl-desktop-${i}.png`, bytes: 100, sha256: 'a'.repeat(64)})) });

test('complete capture comparison is name-based and flags changed bytes', () => {
  const before = sample(), after = sample();
  after.files[3].sha256 = 'b'.repeat(64);
  after.files.reverse();
  const result = compareCaptureFiles(before, after);
  assert.deepEqual(result.changed, ['webgl-desktop-3.png']);
  assert.equal(result.identical.length, EXPECTED_CAPTURES - 1);
});

test('comparison rejects incomplete, duplicate, renamed and cross-renderer matrices', () => {
  const before = sample();
  let after = sample(); after.files.pop();
  assert.throws(() => compareCaptureFiles(before, after), /Incomplete/);
  after = sample(); after.files[1].name = after.files[0].name;
  assert.throws(() => compareCaptureFiles(before, after), /Duplicate/);
  after = sample(); after.files[1].name = 'webgl-desktop-unexpected.png';
  assert.throws(() => compareCaptureFiles(before, after), /matrices differ/);
  after = sample(); after.mode = 'svg-mobile';
  assert.throws(() => compareCaptureFiles(before, after), /modes differ/);
});

test('artifact tree selection fails closed even before file verification', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'realm-compare-'));
  try {
    await writeFile(join(dir, 'provenance.json'), JSON.stringify({commit:'a'.repeat(40),tree:'b'.repeat(40),runId:'1',attempt:'1'}));
    await assert.rejects(compareEvidence(dir, dir, 'webgl-desktop', 'c'.repeat(40), 'c'.repeat(40)), /Evidence tree differs/);
  } finally { await rm(dir, {recursive:true,force:true}); }
});
