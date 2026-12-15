// Offline QA only. Compare complete, previously captured smoke artifacts; never
// treat identical/changed PNG bytes as a verdict on visual or runtime quality.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyManifest, validateContext } from './browser-evidence-provenance.mjs';
import { verifyDirectory, EXPECTED_CAPTURES } from './verify-browser-evidence.mjs';

export function compareCaptureFiles(before, after) {
  assert.equal(before.mode, after.mode, 'Renderer modes differ');
  const captures = manifest => {
    const files = manifest.files.filter(file => /\.png$/i.test(file.name));
    const result = new Map(files.map(file => [file.name, file]));
    assert.equal(result.size, files.length, 'Duplicate capture names');
    assert.equal(result.size, EXPECTED_CAPTURES, 'Incomplete capture matrix');
    return result;
  };
  const a = captures(before), b = captures(after);
  assert.deepEqual([...a.keys()].sort(), [...b.keys()].sort(), 'Capture matrices differ');
  const identical = [], changed = [];
  for (const name of [...a.keys()].sort()) {
    const old = a.get(name), next = b.get(name);
    (old.sha256 === next.sha256 && old.bytes === next.bytes ? identical : changed).push(name);
  }
  return { mode: before.mode, captures: a.size, identical, changed };
}

async function readEvidence(directory, mode, expectedTree) {
  const manifest = JSON.parse(await readFile(join(directory, 'provenance.json'), 'utf8'));
  const { commit, tree, runId, attempt } = validateContext(manifest);
  assert.equal(tree, expectedTree, 'Evidence tree differs from selected revision');
  await verifyManifest(directory, mode, { commit, tree, runId, attempt });
  await verifyDirectory(directory, mode);
  return manifest;
}

export async function compareEvidence(beforeDir, afterDir, mode, beforeTree, afterTree) {
  const [before, after] = await Promise.all([
    readEvidence(beforeDir, mode, beforeTree), readEvidence(afterDir, mode, afterTree),
  ]);
  const context = ({ commit, tree, runId, attempt }) => ({ commit, tree, runId, attempt });
  return { before: context(before), after: context(after), ...compareCaptureFiles(before, after), visualReviewRequired: true };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    assert.equal(process.argv.length, 7, 'Usage: node scripts/compare-browser-evidence.mjs <before dir> <after dir> <mode> <before tree> <after tree>');
    console.log(JSON.stringify(await compareEvidence(...process.argv.slice(2)), null, 2));
  } catch (error) { console.error('Evidence comparison rejected:', error.message); process.exitCode = 1; }
}
