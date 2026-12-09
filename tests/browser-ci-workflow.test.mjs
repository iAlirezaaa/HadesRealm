import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/ci-install-browser-deps.sh', import.meta.url));
const workflow = readFileSync(new URL('../.github/workflows/browser-qa.yml', import.meta.url), 'utf8');

function simulate(t, npmFailures, probeFailures) {
  const dir = mkdtempSync(join(tmpdir(), 'realm-ci-install-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [name, marker, failures] of [['npm','install',npmFailures], ['node','probe',probeFailures]]) {
    writeFileSync(join(dir,name), [
      '#!/bin/sh',
      'echo '+marker+' >> "$TRACE"',
      'n=$(grep -c "^'+marker+'$" "$TRACE")',
      '[ "$n" -gt '+failures+' ]',
      ''
    ].join('\n'), { mode: 0o755 });
  }
  const trace=join(dir,'trace');
  const result=spawnSync('bash',[script],{encoding:'utf8',env:{...process.env,PATH:dir+':'+process.env.PATH,TRACE:trace}});
  assert.ifError(result.error);
  return { status:result.status, calls:readFileSync(trace,'utf8').trim().split('\n') };
}

test('native browser install succeeds without redundant retry', {skip:process.platform==='win32'}, t => {
  assert.deepEqual(simulate(t,0,0),{status:0,calls:['install','probe']});
});
test('optional native dependency missing after successful install retries once', {skip:process.platform==='win32'}, t => {
  assert.deepEqual(simulate(t,0,1),{status:0,calls:['install','probe','install','probe']});
});
test('dependency install failure retries once and persistent failure stops', {skip:process.platform==='win32'}, t => {
  assert.deepEqual(simulate(t,1,0),{status:0,calls:['install','install','probe']});
  assert.deepEqual(simulate(t,2,0),{status:1,calls:['install','install']});
});
test('persistent native probe failure cannot pass', {skip:process.platform==='win32'}, t => {
  assert.deepEqual(simulate(t,0,2),{status:1,calls:['install','probe','install','probe']});
});
test('browser artifacts are attempt-specific and provenance gate is still mandatory', () => {
  const suffix = '${{ github.run_attempt }}';
  assert.ok(workflow.includes('name: realm-browser-qa-${{ matrix.renderer }}-attempt-'+suffix));
  for (const mode of ['webgl-desktop','svg-mobile']) assert.ok(workflow.includes('name: realm-browser-qa-'+mode+'-attempt-'+suffix));
  assert.ok(workflow.includes('node scripts/browser-evidence-provenance.mjs verify evidence/webgl evidence/svg'));
  assert.ok(workflow.includes('node scripts/verify-browser-evidence.mjs evidence/webgl evidence/svg'));
});
