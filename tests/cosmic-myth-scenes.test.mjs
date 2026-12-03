import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { COSMIC_MYTH_EPISODES, COSMIC_MYTH_LAYOUTS } from '../src/cosmic-myth-episodes.js';
import { createCosmicMythScenes } from '../src/cosmic-myth-scenes.js';

const snapshot = root => {
  const values = []; root.traverse(o => values.push([o.name, o.visible, ...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray(), o.material?.opacity ?? 1])); return values;
};
const worldVertices = (root, callback) => {
  root.updateWorldMatrix(true, true); const point = new THREE.Vector3();
  root.traverse(o => { if (!o.isMesh) return; const vertices = o.geometry.getAttribute('position'); for (let i = 0; i < vertices.count; i++) callback(point.fromBufferAttribute(vertices, i).applyMatrix4(o.matrixWorld), o); });
};

test('four additional accounts have distinct sources, hosts and readable bilingual beats', () => {
  const knowledge = JSON.parse(readFileSync(new URL('../src/mythology/knowledge.json', import.meta.url)));
  const known = key => new Set(knowledge[key].map(x => x.id));
  assert.deepEqual(COSMIC_MYTH_EPISODES.map(e => e.id), ['alcestis-return', 'psyche-descent', 'titan-war', 'plato-judgment']);
  for (const episode of COSMIC_MYTH_EPISODES) {
    assert.ok(known('stories').has(episode.storyId)); assert.ok(known('regions').has(episode.regionId));
    assert.ok(episode.sourceIds.every(id => known('sources').has(id)));
    assert.equal(episode.shots.length, 3);
    for (const label of [episode.title, episode.subtitle, episode.interpretation, episode.tradition]) assert.ok(label.fa && label.en);
    for (const shot of episode.shots) {
      assert.ok(shot.text.fa && shot.text.en && shot.text.fa.length <= 190);
      assert.ok(shot.subjectNames.length > 0);
      assert.ok(new THREE.Vector3(...shot.camera.position).distanceTo(new THREE.Vector3(...shot.camera.target)) > 10);
      assert.ok(shot.bounds.flat().every(Number.isFinite));
    }
  }
  assert.equal(COSMIC_MYTH_EPISODES[0].regionId, 'threshold', 'Euripides’s grave scene must not be relabelled as a palace encounter.');
  assert.deepEqual(COSMIC_MYTH_EPISODES[3].sourceIds, ['plato-gorgias'], 'The Gorgias scene is separate from Republic 10.');
});

test('both renderer paths contain the four actual staged actions and bound their geometry cost', () => {
  for (const webgl of [true, false]) {
    const parent = new THREE.Group(), stories = createCosmicMythScenes({ parent, webgl });
    assert.equal(parent.children[0], stories.root); assert.equal(stories.getInfo().tableaux, 4);
    assert.ok(stories.getInfo().triangles < 9000); assert.equal(stories.motionRoots.length, 4);
    for (const episode of COSMIC_MYTH_EPISODES) {
      assert.ok(stories.motionRoots.some(g => g.name === 'myth-' + episode.id + '-narrative'));
      for (const shot of episode.shots) for (const name of shot.subjectNames) assert.ok(stories.root.getObjectByName(name), name);
    }
    const guardian = stories.root.getObjectByName('Titan-war-Hundred-Hander');
    assert.deepEqual(guardian.userData.anatomy, { arms: 100, heads: 50 });
    let arms = 0; stories.root.traverse(o => { if (o.name.startsWith('Titan-war-arm-')) arms++; }); assert.equal(arms, 100);
    stories.root.traverse(o => assert.ok(!o.isInstancedMesh, 'SVG retains the same narrative figures.'));
    stories.dispose();
  }
});

test('chapter seeking exposes the actual rescue, box, confinement and judgment actions', () => {
  const stories = createCosmicMythScenes({ parent: new THREE.Group(), webgl: false });
  const byName = name => stories.root.getObjectByName(name);
  stories.update(140);
  stories.seek('alcestis-return', 0); assert.equal(byName('Alcestis-returning').visible, false);
  stories.seek('alcestis-return', 1); assert.ok(byName('Alcestis-Heracles-body').rotation.z < -.1);
  stories.seek('alcestis-return', 2); assert.equal(byName('Alcestis-returning').visible, true); assert.ok(byName('Alcestis-Heracles').position.x > 1);
  stories.seek('psyche-descent', 0); assert.ok(Math.abs(byName('Psyche-narrative-opening-lid').rotation.x) < .001);
  stories.seek('psyche-descent', 1); assert.ok(byName('Psyche-narrative-opening-lid').rotation.x < -1); assert.ok(Math.abs(byName('Psyche-narrative-traveller').rotation.z) > 1);
  stories.seek('psyche-descent', 2); assert.equal(byName('Psyche-Cupid-rescuer').visible, true); assert.ok(Math.abs(byName('Psyche-narrative-opening-lid').rotation.x) < .05);
  stories.seek('titan-war', 0); assert.ok(Math.abs(byName('Titan-war-gate--1').rotation.y) > 1);
  stories.seek('titan-war', 2); assert.ok(Math.abs(byName('Titan-war-gate--1').rotation.y) < .1); assert.ok(byName('Titan-war-captive-west').position.z < -3);
  stories.seek('plato-judgment', 0); const arrivalZ = byName('Judgment-arriving-soul').position.z;
  stories.seek('plato-judgment', 1); assert.ok(byName('Judgment-arriving-soul').position.z < arrivalZ); assert.ok(byName('Judgment-Minos-body').getObjectByName('Judgment-Minos-arm-1').rotation.x < -.5);
  stories.seek('plato-judgment', 2); assert.ok(byName('Judgment-arriving-soul').position.x < -3); assert.ok(byName('Judgment-second-soul').position.x > 2);
  stories.dispose();
});

test('the shared clock freezes deterministically and seeking one account leaves the others unchanged', () => {
  const stories = createCosmicMythScenes({ parent: new THREE.Group() }); stories.update(42);
  const before = snapshot(stories.root); stories.update(42); assert.deepEqual(snapshot(stories.root), before);
  const untouched = snapshot(stories.records['titan-war'].motion);
  stories.seek('psyche-descent', 2); assert.deepEqual(snapshot(stories.records['titan-war'].motion), untouched);
  stories.update(42.5); assert.notDeepEqual(snapshot(stories.root), before);
  for (const t of [0, 12, 31.999, 32, 33.999, 34, 10000, NaN, -10]) {
    stories.update(t); stories.root.traverse(o => assert.ok([...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(Number.isFinite)));
  }
  assert.equal(stories.seek('not-a-story', 0), false); stories.dispose();
});

test('the pit terrace joins the prison court and settled stones rest on its surface', () => {
  const stories = createCosmicMythScenes({ parent: new THREE.Group() });
  const record = stories.records['titan-war']; assert.equal(record.foundationBottom, -68.6);
  const stageBounds = new THREE.Box3().setFromObject(record.stage);
  assert.ok(stageBounds.min.z <= 14.5 && stageBounds.max.z >= 32, 'The small landing spans the prison court edge and the new terrace.');
  stories.seek('titan-war', 2);
  for (let i = 0; i < 6; i++) {
    let floor = Infinity; worldVertices(stories.root.getObjectByName('Titan-war-stone-' + i), point => { floor = Math.min(floor, point.y); });
    assert.ok(Math.abs(floor - record.stage.userData.surfaceY) < .00001, 'A settled stone must contact the actual terrace floor.');
  }
  stories.dispose();
});

test('absolute beat scrubbing holds one story pose and rejects invalid or disposed seeks', () => {
  const stories = createCosmicMythScenes({ parent: new THREE.Group() }); stories.update(100);
  const other = snapshot(stories.records['titan-war'].motion);
  assert.equal(stories.seekTime('psyche-descent', 25.5), true);
  const selected = snapshot(stories.records['psyche-descent'].motion);
  stories.update(100); assert.deepEqual(snapshot(stories.records['psyche-descent'].motion), selected);
  assert.deepEqual(snapshot(stories.records['titan-war'].motion), other);
  for (const invalid of [-1, NaN, Infinity, '25.5']) assert.equal(stories.seekTime('psyche-descent', invalid), false);
  assert.equal(stories.seekTime('missing-story', 3), false); assert.deepEqual(snapshot(stories.records['psyche-descent'].motion), selected);
  stories.update(101); assert.notDeepEqual(snapshot(stories.records['psyche-descent'].motion), selected);
  stories.dispose(); assert.equal(stories.seekTime('psyche-descent', 25.5), false);
});

test('Psyche stands beside the solid plinth before opening the supported box', () => {
  const stories = createCosmicMythScenes({ parent: new THREE.Group() }), origin = new THREE.Vector3(...COSMIC_MYTH_LAYOUTS['psyche-descent'].position);
  try {
    for (const time of [7, 9, 11.9]) {
      stories.seekTime('psyche-descent', time);
      const actor = stories.root.getObjectByName('Psyche-narrative-traveller');
      const plinth = new THREE.Box3(origin.clone().add(new THREE.Vector3(-.975, .16, -.9)), origin.clone().add(new THREE.Vector3(.675, 1.06, .9)));
      const standingRobe = new THREE.Box3();
      worldVertices(actor, point => { if (point.y <= plinth.max.y + .01) standingRobe.expandByPoint(point); });
      assert.equal(standingRobe.intersectsBox(plinth), false, 'The traveller must have standing clearance beside the real plinth.');
      if (time >= 9) {
        const box = stories.root.getObjectByName('Psyche-narrative-coffer');
        assert.ok(Math.abs(box.getWorldPosition(new THREE.Vector3()).y - plinth.max.y) < 1e-6, 'The placed box rests on the plinth top.');
      }
    }
  } finally { stories.dispose(); }
});

test('new story motion stays within the authored camera envelopes through a full loop', () => {
  const stories = createCosmicMythScenes({ parent: new THREE.Group() });
  for (let t = 0; t <= 34; t += .5) {
    stories.update(t);
    for (const episode of COSMIC_MYTH_EPISODES) {
      // Every shot remains usable if its continuously playing story passes a
      // later beat; this catches framing based only on the entry pose.
      for (const shot of episode.shots) {
        const bounds = new THREE.Box3(new THREE.Vector3(...shot.bounds[0]), new THREE.Vector3(...shot.bounds[1])).expandByScalar(.02);
        worldVertices(stories.records[episode.id].motion, (point, mesh) => assert.ok(bounds.containsPoint(point), `${episode.id}/${shot.id} at ${t}: ${mesh.name || mesh.parent.name} escaped framing at ${point.toArray()}`));
      }
    }
  }
  stories.dispose();
});

test('disposal releases only owned resources and is safe after repeated teardown', () => {
  const parent = new THREE.Group(), external = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); parent.add(external);
  let foreign = 0; external.geometry.addEventListener('dispose', () => foreign++);
  const stories = createCosmicMythScenes({ parent }), owned = new Set();
  stories.root.traverse(o => { if (o.geometry) owned.add(o.geometry); }); let disposalCount = 0;
  owned.forEach(g => g.addEventListener('dispose', () => disposalCount++));
  stories.dispose(); const first = disposalCount; stories.dispose(); stories.update(9);
  assert.ok(first > 0); assert.equal(disposalCount, first); assert.equal(foreign, 0); assert.deepEqual(parent.children, [external]);
  assert.equal(stories.seek('titan-war', 1), false); external.geometry.dispose(); external.material.dispose();
  assert.throws(() => createCosmicMythScenes({ parent: {} }), TypeError);
});
