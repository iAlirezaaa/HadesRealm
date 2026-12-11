// Offline review coverage, not an automated verdict on visual quality.
import assert from 'node:assert/strict';

export function reviewCoverage(manifest, ledger) {
  assert.equal(ledger.tree, manifest.tree, 'Review tree mismatch');
  assert.equal(ledger.mode, manifest.mode, 'Review renderer mismatch');
  const frames = manifest.files.filter(f => f.name.endsWith('.png'));
  const byName = new Map(frames.map(f => [f.name, f.sha256]));
  assert.equal(byName.size, frames.length, 'Duplicate manifest frames');
  const seen = new Set(), accepted = [], rejected = [];
  for (const review of ledger.reviews) {
    assert(!seen.has(review.name), 'Duplicate review');
    assert(byName.has(review.name), 'Unknown review frame');
    assert.equal(review.sha256, byName.get(review.name), 'Review frame hash mismatch');
    assert(['accepted', 'rejected'].includes(review.status), 'Invalid review status');
    assert(typeof review.scope === 'string' && review.scope.trim(), 'Review scope required');
    seen.add(review.name);
    (review.status === 'accepted' ? accepted : rejected).push(review.name);
  }
  const unreviewed = [...byName.keys()].filter(name => !seen.has(name)).sort();
  return { captures: frames.length, accepted: accepted.sort(), rejected: rejected.sort(), unreviewed };
}
