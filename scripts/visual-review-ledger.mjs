// Offline review coverage, not an automated verdict on visual quality.
import assert from 'node:assert/strict';

export function reviewCoverage(manifest, ledger) {
  assert.equal(ledger.tree, manifest.tree, 'Review tree mismatch');
  assert.equal(ledger.mode, manifest.mode, 'Review renderer mismatch');
  for (const key of ['runId', 'attempt']) {
    assert.match(manifest[key], /^[1-9][0-9]*$/, `Invalid manifest ${key}`);
    assert.equal(ledger[key], manifest[key], `Review ${key} mismatch`);
  }
  const frames = manifest.files.filter(f => f.name.endsWith('.png'));
  const byName = new Map(frames.map(f => [f.name, f.sha256]));
  assert.equal(byName.size, frames.length, 'Duplicate manifest frames');
  const seen = new Set(), accepted = [], scopedAccepted = [], rejected = [];
  for (const review of ledger.reviews) {
    assert(!seen.has(review.name), 'Duplicate review');
    assert(byName.has(review.name), 'Unknown review frame');
    assert.equal(review.sha256, byName.get(review.name), 'Review frame hash mismatch');
    assert(['accepted', 'rejected'].includes(review.status), 'Invalid review status');
    assert(typeof review.scope === 'string' && review.scope.trim(), 'Review scope required');
    // Feature-only acceptance cannot certify a whole frame.
    assert(['feature', 'frame'].includes(review.coverage), 'Invalid review coverage');
    seen.add(review.name);
    (review.status === 'rejected' ? rejected : review.coverage === 'frame' ? accepted : scopedAccepted).push(review.name);
  }
  const unreviewed = [...byName.keys()].filter(name => !seen.has(name)).sort();
  const pendingFullReview = [...unreviewed, ...scopedAccepted, ...rejected].sort();
  return { captures: frames.length, accepted: accepted.sort(), scopedAccepted: scopedAccepted.sort(), rejected: rejected.sort(), unreviewed, pendingFullReview };
}
