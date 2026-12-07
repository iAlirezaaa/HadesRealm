import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { createMemoryEnvironments, MEMORY_VIEWS } from '../src/memory-environments.js';
import { MEMORY_VIEWS as CAMERA_VIEWS } from '../src/memory-cameras.js';
import { PHASE_FOUR_REGIONS, PHASE_FOUR_BOUNDS } from '../src/phase-four-layout.js';

const transforms = root => {
  const result = []; root.traverse(object => result.push(object.name, ...object.matrixWorld.elements)); return result;
};
const world = (id, local) => {
  const place = PHASE_FOUR_REGIONS[id]; return new THREE.Vector3(place.x + local[0], place.y + local[1], place.z + local[2]);
};
const descendant = (object, ancestor) => {
  for (let current = object; current; current = current.parent) if (current === ancestor) return true;
  return false;
};
const corners = bounds => Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...[0, 1, 2].map(n => bounds[(i >> n) & 1][n])));

// Match the host's reserved portrait scene area, then test the physical view
// produced by that fit. A box-in-frustum check alone misses foreground lintels.
function cameraFor(view, width = 1363, height = 936) {
  const camera = new THREE.PerspectiveCamera(width < height ? 60 : 43, width / height, .2, 2800);
  if (width >= height) { camera.position.set(...view.position); camera.lookAt(...view.target); }
  else {
    const box = new THREE.Box3(new THREE.Vector3(...view.bounds[0]), new THREE.Vector3(...view.bounds[1]));
    const target = box.getCenter(new THREE.Vector3()), back = new THREE.Vector3(...view.portraitOffset).normalize();
    const spherical = new THREE.Spherical().setFromVector3(back);
    spherical.phi = THREE.MathUtils.clamp(spherical.phi, Math.PI * .13, Math.PI * .43); back.setFromSpherical(spherical);
    const right = new THREE.Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right).normalize();
    const top = Math.min(190, height * .34), bottom = height * .5;
    const horizontal = Math.max(.45, (width - 48) / width), vertical = (bottom - top) / height, tangent = Math.tan(Math.PI / 6);
    let distance = 14;
    for (const point of corners(view.bounds)) {
      const offset = point.sub(target);
      distance = Math.max(distance, offset.dot(back) + Math.abs(offset.dot(right)) / (tangent * camera.aspect * horizontal),
        offset.dot(back) + Math.abs(offset.dot(up)) / (tangent * vertical));
    }
    camera.position.copy(target).addScaledVector(back, distance * 1.045); camera.lookAt(target);
    camera.setViewOffset(width, height, 0, height / 2 - (top + bottom) / 2, width, height);
  }
  camera.updateMatrixWorld(true); return camera;
}

const cross = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
function covers(face, point) {
  if (!face.v1) return false;
  const v = [face.v1.positionScreen, face.v2.positionScreen, face.v3.positionScreen];
  const sides = v.map((a, i) => cross(a, v[(i + 1) % 3], point));
  return sides.every(x => x >= -1e-8) || sides.every(x => x <= 1e-8);
}
function sample(scene, camera, point, faces, physicalRoot = scene) {
  const actual = new THREE.Raycaster(camera.position, point.clone().sub(camera.position).normalize()).intersectObject(physicalRoot, true)[0];
  const projected = point.clone().project(camera);
  const painted = faces.filter(face => covers(face, projected)).at(-1);
  return { actual, projected, painted: scene.getObjectById(painted?.id) };
}

test('five memory landscapes use bounded native geometry with identical WebGL and SVG placements', () => {
  const native = createMemoryEnvironments({ parent: new THREE.Group(), webgl: true });
  const vector = createMemoryEnvironments({ parent: new THREE.Group(), webgl: false });
  assert.equal(MEMORY_VIEWS, CAMERA_VIEWS, 'host and environment must share the same camera records');
  assert.deepEqual(native.getInfo(), vector.getInfo()); assert.deepEqual(native.anchors, vector.anchors);
  assert.deepEqual(transforms(native.root), transforms(vector.root));
  for (const env of [native, vector]) {
    const info = env.getInfo();
    assert.deepEqual(info.regions, ['night-house', 'dream-gates', 'lethe', 'mnemosyne', 'acherousia']);
    assert.equal(info.landforms, 5); assert.equal(info.namedCharacters, 4); assert.equal(info.authoredResidents, 23);
    assert.equal(info.waterOutlets, 2); assert.equal(info.trees, 1);
    assert.ok(info.triangles < 12000 && info.movingTriangles < 4000 && info.staticMeshes < 65 && info.movingRoots <= 12);
    const bounds = new THREE.Box3().setFromObject(env.root);
    assert.ok(bounds.min.x > -17 && bounds.max.x < 350 && bounds.min.z >= -320 && bounds.max.z < 190);
    assert.ok(bounds.min.y > -6 && bounds.max.y < PHASE_FOUR_BOUNDS.maxY);
    env.root.traverse(object => {
      if (!object.isMesh) return;
      assert.ok(!object.isInstancedMesh, 'SVG must receive the same actual meshes');
      assert.ok([...object.geometry.getAttribute('position').array].every(Number.isFinite));
    });
    for (const anchor of Object.values(env.anchors)) {
      assert.ok(anchor.position.every(Number.isFinite)); assert.ok(anchor.bounds.flat().every(Number.isFinite));
    }
    env.dispose();
  }
});

test('separate land patches support their full approach widths and preserve the open lake basin', () => {
  const env = createMemoryEnvironments({ parent: new THREE.Group(), webgl: false });
  const floors = [];
  env.staticRoot.traverse(object => { if (object.isMesh && object.renderOrder === -3.4) floors.push(object); });
  const approaches = [
    ['night-house', [0, 29], 3.9], ['dream-gates', [-23, 22], 2.5],
    ['lethe', [4, -29], 1.6], ['mnemosyne', [0, 27], 2.2],
    ['acherousia', [0, -33], 2.2], ['acherousia', [41, 10], 1.8], ['acherousia', [-39, 15], 1.6],
  ];
  for (const [id, [x, z], halfWidth] of approaches) for (const offset of [-halfWidth, 0, halfWidth]) {
    const point = world(id, [x + offset, 1, z]);
    const hit = new THREE.Raycaster(point, new THREE.Vector3(0, -1, 0), 0, 1.01).intersectObjects(floors, true)[0];
    assert.ok(hit, `${id}: soil must support the approach edge ${offset}`);
    assert.ok(Math.abs(hit.point.y - (PHASE_FOUR_REGIONS[id].y + .04)) < .001);
  }
  const center = world('acherousia', [0, 5, 0]);
  assert.equal(new THREE.Raycaster(center, new THREE.Vector3(0, -1, 0), 0, 6).intersectObjects(floors).length, 0,
    'the lake must be a real opening in the soil, not water painted onto solid ground');
  const water = new THREE.Raycaster(center, new THREE.Vector3(0, -1, 0), 0, 6).intersectObject(env.staticRoot, true)[0];
  assert.ok(Math.abs(water.point.y - .38) < .001);
  assert.ok(env.anchors['Ameles-water-on-the-plain-of-Lethe'].bounds[1][0] < PHASE_FOUR_REGIONS.lethe.x + 35);
  assert.ok(env.anchors['Small-uninscribed-gold-tablet'].bounds[1][0] - env.anchors['Small-uninscribed-gold-tablet'].bounds[0][0] < 1,
    'the gold leaf remains a small object, not a fabricated monumental text');
  env.dispose();
});

test('night crossing, breathing, dream veils and three waters follow only caller time and pause deterministically', () => {
  const env = createMemoryEnvironments({ parent: new THREE.Group(), webgl: false });
  env.update(2); const before = env.motionRoots.map(transforms);
  env.update(17); env.motionRoots.forEach((root, i) => assert.notDeepEqual(transforms(root), before[i], root.name));
  const held = env.motionRoots.map(transforms);
  env.update(17); assert.deepEqual(env.motionRoots.map(transforms), held);
  env.update(100, 83, false); env.update(NaN); assert.deepEqual(env.motionRoots.map(transforms), held);
  for (const time of [-7, 0, 100000]) {
    env.update(time); env.root.traverse(object => assert.ok(object.matrixWorld.elements.every(Number.isFinite)));
    const bounds = new THREE.Box3().setFromObject(env.root); assert.ok(bounds.max.x < 350 && bounds.min.z >= -320);
  }
  env.dispose();
});

test('all fifteen authored views fit desktop and the actual reserved portrait area', () => {
  for (const [id, views] of Object.entries(MEMORY_VIEWS)) {
    assert.deepEqual(Object.keys(views), ['overview', 'action', 'detail']);
    for (const [key, view] of Object.entries(views)) for (const [width, height] of [[1363, 936], [1440, 810], [390, 844], [320, 568]]) {
      const camera = cameraFor(view, width, height);
      for (const point of corners(view.bounds)) {
        const p = point.project(camera), pixelY = (1 - p.y) * height / 2;
        assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z > -1 && p.z < 1, `${id}/${key}: ${width}px composition is cropped`);
        if (width < height) assert.ok(pixelY >= Math.min(190, height * .34) && pixelY <= height * .5,
          `${id}/${key}: subject box overlaps the portrait header or guide`);
      }
    }
  }
});

test('near views keep the distinct actors heads and upper bodies visible in physical and SVG projections', () => {
  const scene = new THREE.Scene(), env = createMemoryEnvironments({ parent: scene, webgl: false });
  const subjects = [
    ['night-house', 'action', 'Nyx-at-the-bronze-threshold'],
    ['night-house', 'detail', 'Hypnos-at-rest'], ['night-house', 'detail', 'Thanatos-keeping-still'],
    ['dream-gates', 'action', 'Hermes-at-the-sun-gates'], ['lethe', 'action', 'Ameles-waiting-shade'],
    ['mnemosyne', 'action', 'Memory-spring-guardian-west'], ['mnemosyne', 'action', 'Memory-spring-guardian-east'],
    ['acherousia', 'action', 'Acherousia-waiting-shade'],
  ];
  for (const [id, key, name] of subjects) for (const [width, height] of [[1363, 936], [390, 844], [320, 568]]) {
    const camera = cameraFor(MEMORY_VIEWS[id][key], width, height), actor = env.root.getObjectByName(name);
    const faces = new Projector().projectScene(scene, camera, true, true).elements;
    for (const local of [[0, 1.46, 0], [0, .93, .1]]) {
      const point = actor.localToWorld(new THREE.Vector3(...local));
      const { actual, projected, painted } = sample(scene, camera, point, faces);
      assert.ok(descendant(actual?.object, actor), `${name} ${width}px is physically hidden`);
      assert.ok(descendant(painted, actor), `${name} ${width}px is painted over by architecture`);
      const y = (1 - projected.y) * height / 2;
      assert.ok(Math.abs(projected.x) < .9 && projected.z < 1);
      if (width < height) assert.ok(y >= Math.min(190, height * .34) && y < height * .5, `${name}: portrait actor falls behind the guide`);
    }
    if (id === 'night-house' && key === 'detail' && width >= height) {
      const bounds = new THREE.Box3().setFromObject(actor);
      for (const corner of corners([bounds.min.toArray(), bounds.max.toArray()])) {
        const x = (corner.project(camera).x + 1) * width / 2;
        assert.ok(x > 280 && x < 970, `${name}: desktop silhouette crosses the side guide panels`);
      }
    }
  }
  env.dispose();
});

test('landscape views preserve both waters, the Homeric opening and the blank tablet in SVG painter sorting', () => {
  const scene = new THREE.Scene(), env = createMemoryEnvironments({ parent: scene, webgl: false });
  const probes = [
    ['night-house', 'overview', [0, 43.6, -3.5], 1.5],
    ['dream-gates', 'overview', [-22, 10, 9], 6], ['dream-gates', 'overview', [0, 27.3, -5], 1],
    ['dream-gates', 'detail', [0, 27.3, -5], 1], ['dream-gates', 'detail', [0, 33.8, -4.6], .1],
    ['dream-gates', 'detail', [-4.964, 6, -19.599], .3],
    ['lethe', 'overview', [-6, .065, -12], .3],
    ['lethe', 'detail', [-14, .075, 6.8], .3],
    ['mnemosyne', 'overview', [-9, .495, -4], .3], ['mnemosyne', 'overview', [9, .495, -4], .3],
    ['mnemosyne', 'detail', [1, 1.45, 13], .4],
    ['acherousia', 'overview', [0, -.22, 0], .3],
    ['acherousia', 'detail', [-5, -.22, 0], .3],
  ];
  for (const [id, key, local, tolerance] of probes) for (const [width, height] of [[1363, 936], [390, 844], [320, 568]]) {
    const camera = cameraFor(MEMORY_VIEWS[id][key], width, height), point = world(id, local);
    const faces = new Projector().projectScene(scene, camera, true, true).elements;
    const { actual, painted } = sample(scene, camera, point, faces);
    assert.ok(actual && actual.point.distanceTo(point) < tolerance, `${id}/${key}: ${width}px landmark is physically blocked`);
    assert.equal(painted, actual.object, `${id}/${key}: ${width}px SVG surface does not match the visible geometry`);
  }
  env.dispose();
});

test('both memory pools have open stone rims without SVG cap triangles crossing the water', () => {
  const scene = new THREE.Scene(), env = createMemoryEnvironments({ parent: scene, webgl: false });
  // Isolate the static basin surface from guardians and animated ripples, as
  // the host's static SVG pass does. Raycaster itself ignores visible=false.
  env.motionRoots.forEach(root => { root.visible = false; });
  for (const key of ['overview', 'action']) for (const [width, height] of [[1363, 936], [390, 844], [320, 568]]) {
    const camera = cameraFor(MEMORY_VIEWS.mnemosyne[key], width, height);
    const faces = new Projector().projectScene(scene, camera, true, true).elements;
    for (const centerX of [-9, 9]) for (const x of [-3, -2, -1, 0, 1, 2, 3]) for (const z of [-3, -2, -1, 0, 1, 2, 3]) {
      if (Math.hypot(x, z) > 3.6) continue;
      const point = world('mnemosyne', [centerX + x, .495, -4 + z]);
      const { actual, painted } = sample(scene, camera, point, faces, env.staticRoot);
      assert.equal(actual?.object.material.color.getHexString(), '364440', `${key}: the basin interior must be open water`);
      assert.equal(painted, actual.object, `${key} ${width}px: a stone rim triangle crosses the water`);
    }
  }
  env.dispose();
});

test('memory teardown releases owned resources once and leaves the caller and unrelated geometry intact', () => {
  const parent = new THREE.Group(), retained = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); parent.add(retained);
  let externalDisposals = 0, ownedDisposals = 0;
  retained.geometry.addEventListener('dispose', () => externalDisposals++);
  const env = createMemoryEnvironments({ parent }), owned = new Set();
  env.root.traverse(object => { if (object.geometry) owned.add(object.geometry); if (object.material) owned.add(object.material); });
  owned.forEach(resource => resource.addEventListener('dispose', () => ownedDisposals++));
  env.dispose(); const first = ownedDisposals; env.dispose(); env.update(50);
  assert.equal(first, owned.size); assert.equal(ownedDisposals, first); assert.equal(externalDisposals, 0);
  assert.deepEqual(parent.children, [retained]); assert.equal(env.getInfo().disposed, true);
  retained.geometry.dispose(); retained.material.dispose(); assert.throws(() => createMemoryEnvironments({ parent: {} }), TypeError);
});
