import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWorldFlight, sampleWorldFlight } from '../src/world-flight.js';
import { PHASE_THREE_CAMERAS } from '../src/phase-three-cameras.js';
import { MYTH_EPISODES } from '../src/myth-episodes.js';
import { WORLD_BOUNDS } from '../src/world-layout.js';

const pose = (id, view) => {
  const record = PHASE_THREE_CAMERAS[id][view];
  return { position: new THREE.Vector3(...record.position), target: new THREE.Vector3(...record.target) };
};
const flightBetween = (from, to) => createWorldFlight({ fromPosition: from.position, fromTarget: from.target, ...to });

test('leaving the Titan prison rises within its opening before crossing to a surface river', () => {
  const from = pose('titan-prison', 'bonds'), to = pose('phlegethon', 'current');
  const flight = flightBetween(from, to);
  assert.equal(flight.kind, 'crossing');
  assert.ok(flight.duration <= 2100);
  const first = flight.segments[0];
  assert.equal(first.to.position.x, from.position.x);
  assert.equal(first.to.position.z, from.position.z);
  assert.ok(first.to.position.y > WORLD_BOUNDS.maxY);
  const middle = flight.segments[1];
  assert.ok(middle.from.position.y > WORLD_BOUNDS.maxY && middle.to.position.y > WORLD_BOUNDS.maxY);
  const reverse = flightBetween(to, from).segments.at(-1);
  assert.equal(reverse.from.position.x, from.position.x);
  assert.equal(reverse.from.position.z, from.position.z);
  assert.deepEqual(reverse.to.position, from.position);
});

test('long chapter flights cross above the world while adjacent shots keep local movement', () => {
  const crossing = flightBetween(pose('tantalus-pool', 'court'), pose('elysium', 'overview'));
  assert.equal(crossing.kind, 'crossing');
  assert.ok(crossing.segments[1].from.position.y >= 140);
  assert.ok(crossing.segments[1].to.position.y >= 140);
  const close = flightBetween(pose('tantalus-pool', 'court'), pose('tantalus-pool', 'fruit'));
  assert.equal(close.kind, 'local');
  assert.equal(close.segments.length, 1);
  assert.ok(close.duration < crossing.duration);
});

test('every phase-three transition lands exactly, remains finite and leaves input poses intact', () => {
  const views = Object.values(PHASE_THREE_CAMERAS).flatMap(Object.values).map(record => ({
    position: new THREE.Vector3(...record.position), target: new THREE.Vector3(...record.target),
  }));
  const before = JSON.stringify(views);
  const position = new THREE.Vector3(), target = new THREE.Vector3();
  for (let i = 0; i < views.length; i++) {
    const from = views[i], to = views[(i + 1) % views.length], flight = flightBetween(from, to);
    sampleWorldFlight(flight, 0, position, target);
    assert.deepEqual(position, from.position); assert.deepEqual(target, from.target);
    for (let t = 0; t <= 1; t += .025) {
      sampleWorldFlight(flight, t, position, target);
      assert.ok([...position, ...target].every(Number.isFinite));
      assert.ok(position.distanceTo(target) > 1, 'a flight must never collapse the view direction');
    }
    assert.equal(sampleWorldFlight(flight, 1, position, target), true);
    assert.deepEqual(position, to.position); assert.deepEqual(target, to.target);
  }
  assert.equal(JSON.stringify(views), before);
});

test('punishment story exits use their independent phase-three environments', () => {
  for (const [id, region] of Object.entries({ sisyphus: 'sisyphus-slope', tantalus: 'tantalus-pool', ixion: 'punishments' })) {
    assert.equal(MYTH_EPISODES.find(episode => episode.id === id).regionId, region);
  }
});
