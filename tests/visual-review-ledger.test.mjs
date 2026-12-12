import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewCoverage } from '../scripts/visual-review-ledger.mjs';

const manifest = { tree: 'a', mode: 'svg-mobile', runId:'123', attempt:'1', files: [{name:'a.png',sha256:'1'},{name:'b.png',sha256:'2'},{name:'report.json',sha256:'3'}] };
const entry = { name:'a.png',sha256:'1',status:'accepted',scope:'terrace ordering only',coverage:'feature' };
const ledger = reviews => ({tree:'a',mode:'svg-mobile',runId:'123',attempt:'1',reviews});

test('partial review leaves remaining captures explicitly unreviewed and cannot certify a whole frame', () => {
  assert.deepEqual(reviewCoverage(manifest, ledger([entry])), {captures:2,accepted:[],scopedAccepted:['a.png'],rejected:[],unreviewed:['b.png'],pendingFullReview:['a.png','b.png']});
});

test('rejected frames never become accepted', () => {
  for (const coverage of ['feature','frame']) {
    const result = reviewCoverage(manifest, ledger([{...entry,coverage,status:'rejected'}]));
    assert.deepEqual(result.rejected, ['a.png']);
    assert.deepEqual(result.accepted, []);
    assert.deepEqual(result.scopedAccepted, []);
    assert.deepEqual(result.pendingFullReview, ['a.png','b.png']);
  }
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

test('identical pixels from a different workflow run or retry are not interchangeable', () => {
  for (const [key, value] of [['runId','124'],['attempt','2']]) {
    assert.throws(() => reviewCoverage(manifest, {...ledger([entry]),[key]:value}), new RegExp(`Review ${key} mismatch`));
    assert.throws(() => reviewCoverage(manifest, {...ledger([entry]),[key]:undefined}), new RegExp(`Review ${key} mismatch`));
    assert.throws(() => reviewCoverage({...manifest,[key]:'0'}, {...ledger([entry]),[key]:'0'}), new RegExp(`Invalid manifest ${key}`));
    assert.throws(() => reviewCoverage({...manifest,[key]:undefined}, {...ledger([entry]),[key]:undefined}));
  }
});

test('only explicit whole-frame acceptance clears the full-review queue', () => {
  const result = reviewCoverage(manifest, ledger([{...entry,coverage:'frame',scope:'whole frame'},{...entry,name:'b.png',sha256:'2'}]));
  assert.deepEqual(result, {captures:2,accepted:['a.png'],scopedAccepted:['b.png'],rejected:[],unreviewed:[],pendingFullReview:['b.png']});
});

test('missing or unknown coverage fails closed instead of implying whole-frame acceptance', () => {
  for (const coverage of [undefined,'partial','']) {
    assert.throws(() => reviewCoverage(manifest, ledger([{...entry,coverage}])), /Invalid review coverage/);
  }
});
