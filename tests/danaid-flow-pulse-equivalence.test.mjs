import test from 'node:test';
import assert from 'node:assert/strict';
import { pulseTubePositions } from '../src/danaid-flow-pulse.mjs';

// Match TubeGeometry's duplicated seam, Float32 positions and Float64
// centerline; exercise different ring counts, both UTC directions and pause.
test('pulse writes bit-identical positions to the axis-wise reference', () => {
  for (const rings of [9, 16, 19]) {
    const verticesPerRing = 5;
    const centers = [], positions = [];
    for (let r = 0; r < rings; r++) {
      const t = r / (rings - 1), x = t * 3.2, y = -t * t * 2.7, z = Math.sin(t * 2) * .31;
      centers.push(x, y, z);
      for (let j = 0; j < verticesPerRing; j++) {
        const a = (j % 4) * Math.PI / 2;
        positions.push(x + .043 * Math.cos(a), y + .043 * Math.sin(a), z + .019 * Math.sin(a));
      }
    }
    const rest = new Float32Array(positions), actual = rest.slice(), expected = rest.slice();
    for (const seconds of [0, 1.25, 86400.1, 345600, 0, 0, 7.1]) {
      for (let stream = 0; stream < 5; stream++) {
        const factor = .985 + .015 * (.5 + .5 * Math.sin(seconds * .7 + stream));
        for (let r = 0; r < rings; r++) for (let j = 0; j < verticesPerRing; j++) for (let a = 0; a < 3; a++) {
          const v = (r * verticesPerRing + j) * 3 + a, c = centers[r * 3 + a];
          expected[v] = c + (rest[v] - c) * factor;
        }
        pulseTubePositions(actual, rest, centers, verticesPerRing, factor);
        assert.deepEqual(new Uint32Array(actual.buffer), new Uint32Array(expected.buffer));
      }
    }
  }
});
