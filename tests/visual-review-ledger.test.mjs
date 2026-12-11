import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewCoverage } from '../scripts/visual-review-ledger.mjs';

const manifest = { tree: 'a', mode: 'svg-mobile', files: [{name:'a.png',sha256:'1'},{name:'b.png',sha256:'2'},{name:'report.json',sha256:'3'}] };
const entry = { name:'a.png',sha256:'1',status:'accepted',scope:'terrace ordering only' };
const ledger = reviews => ({tree:'a',mode:'svg-mobile',reviews});

test('partial review leaves remaining captures explicitly unreviewed', () => {
  assert.deepEqual(reviewCoverage(manifest, ledger([entry])), {captures:2,accepted:['a.png'],rejected:[],unreviewed:['b.png']});
});

test('rejected frames never become accepted', () => {
  const result = reviewCoverage(manifest, ledger([{...entry,status:'rejected'}]));
  assert.deepEqual(result.rejected, ['a.png']);
  assert.deepEqual(result.accepted, []);
});

test('stale, duplicate, unknown and unscoped reviews are rejected', () => {
  assert.throws(() => reviewCoverage(manifest, {...ledger([entry]),tree:'b'}), /tree mismatch/);
  assert.throws(() => reviewCoverage(manifest, {...ledger([entry]),mode:'webgl-desktop'}), /renderer mismatch/);
  assert.throws(() => reviewCoverage(manifest, ledger([{...entry,sha256:'2'}])), /hash mismatch/);
  assert.throws(() => reviewCoverage(manifest, ledger([entry,entry])), /Duplicate review/);
  assert.throws(() => reviewCoverage(manifest, ledger([{...entry,name:'c.png'}])), /Unknown review/);
  assert.throws(() => reviewCoverage(manifest, ledger([{...entry,scope:' '}])) , /scope required/);
  assert.throws(() => reviewCoverage(manifest, ledger([{...entry,status:'pending'}])), /Invalid review status/);
});
