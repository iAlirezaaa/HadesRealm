// Compare deterministic state, not pixels, performance, or visual acceptance.
import assert from 'node:assert/strict';

const groups = {
  closeups: ['utc', 'ferry', 'ferryTransform', 'passengers'],
  shoreCloseups: ['utc', 'source', 'candidateIndex', 'position'],
  alternateShoreCloseups: ['utc', 'source'],
  nearRoadCloseups: ['utc', 'slot', 'candidateIndex', 'position', 'actor'],
};
const minimum = {closeups:17, shoreCloseups:7, alternateShoreCloseups:3, nearRoadCloseups:6};

export function compareLivingReports(webgl, svg, commit) {
  assert.match(commit, /^[a-f0-9]{40}$/, 'Expected checked-out commit');
  for (const [report, mode] of [[webgl,'webgl-desktop'],[svg,'svg-mobile']]) {
    assert.equal(report.mode, mode);
    assert.equal(report.commit, commit);
    assert.equal(report.passed, true);
  }
  const counts = {};
  for (const [group, keys] of Object.entries(groups)) {
    const index = report => {
      const rows = report[group];
      assert.ok(Array.isArray(rows) && rows.length >= minimum[group], `Incomplete ${group}`);
      const map = new Map();
      for (const row of rows) {
        assert.ok(typeof row.id === 'string' && row.id.length && !map.has(row.id), `Invalid or duplicate ${group} ID`);
        assert.equal(new Date(row.utc).toISOString(), row.utc);
        for (const key of keys.filter(k => k !== 'passengers')) assert.ok(row[key] !== undefined && row[key] !== null, `Missing ${row.id} ${key}`);
        if (group === 'closeups' && /^(passengers|gangway)-/.test(row.id)) assert.ok(row.passengers, `Missing ${row.id} passengers`);
        map.set(row.id, Object.fromEntries(keys.map(k => [k, row[k]])));
      }
      return map;
    };
    const a = index(webgl), b = index(svg);
    assert.deepEqual([...a.keys()].sort(), [...b.keys()].sort(), `Capture IDs differ: ${group}`);
    for (const [id, state] of a) assert.deepEqual(state, b.get(id), `World state differs: ${id}`);
    counts[group] = a.size;
  }
  return {commit, counts, visualReviewRequired:true};
}
