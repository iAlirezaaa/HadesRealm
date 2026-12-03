import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const filename = 'provenance.json';
const modes = ['webgl-desktop', 'svg-mobile'];
export function validateContext(context) {
  for (const key of ['commit', 'tree']) assert.match(context[key], /^[a-f0-9]{40}$/, `Invalid ${key}`);
  for (const key of ['runId', 'attempt']) assert.match(context[key], /^[1-9][0-9]*$/, `Invalid ${key}`);
  return context;
}
function currentContext() {
  const git = ref => execFileSync('git', ['rev-parse', ref], { encoding: 'utf8' }).trim();
  const commit = git('HEAD');
  assert.equal(commit, process.env.GITHUB_SHA, 'Checkout differs from workflow SHA');
  return validateContext({ commit, tree: git('HEAD^{tree}'), runId: process.env.GITHUB_RUN_ID, attempt: process.env.GITHUB_RUN_ATTEMPT });
}
export async function buildManifest(directory, mode, context) {
  validateContext(context);
  assert.ok(modes.includes(mode), 'Unknown mode');
  const entries = (await readdir(directory, { withFileTypes: true })).filter(e => e.name === 'report.json' || /\.png$/i.test(e.name));
  assert.ok(entries.some(e => e.name === 'report.json') && entries.some(e => /\.png$/i.test(e.name)), 'Missing report or captures');
  const files = [];
  for (const entry of entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
    assert.ok(entry.isFile(), `Not a regular evidence file: ${entry.name}`);
    const bytes = await readFile(join(directory, entry.name));
    files.push({ name: entry.name, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  return { schema: 1, mode, ...context, files };
}
export async function recordManifest(directory, mode, context) {
  await writeFile(join(directory, filename), JSON.stringify(await buildManifest(directory, mode, context), null, 2) + '\n', { flag: 'wx' });
}
export async function verifyManifest(directory, mode, context) {
  const recorded = JSON.parse(await readFile(join(directory, filename), 'utf8'));
  assert.deepEqual(recorded, await buildManifest(directory, mode, context), `${mode}: evidence provenance or content mismatch`);
  return recorded.files.length;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, first, second] = process.argv.slice(2);
  try {
    assert.equal(process.argv.length, 5, 'Usage: record <mode> <dir> OR verify <webgl dir> <svg dir>');
    const context = currentContext();
    if (command === 'record') await recordManifest(second, first, context);
    else if (command === 'verify') {
      const counts = await Promise.all([verifyManifest(first, modes[0], context), verifyManifest(second, modes[1], context)]);
      console.log(JSON.stringify({ context, verifiedFiles: counts }));
    } else throw Error('Unknown command');
  } catch (error) { console.error('Evidence provenance rejected:', error.message); process.exitCode = 1; }
}
