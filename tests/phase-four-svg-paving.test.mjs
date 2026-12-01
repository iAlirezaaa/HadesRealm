import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { createMemoryEnvironments, MEMORY_VIEWS } from '../src/memory-environments.js';
import { createBoundaryEnvironments, BOUNDARY_VIEWS } from '../src/boundary-environments.js';
import { PHASE_FOUR_REGIONS } from '../src/phase-four-layout.js';

const corners = bounds => Array.from({ length: 8 }, (_, i) =>
  new THREE.Vector3(...[0, 1, 2].map(axis => bounds[(i >> axis) & 1][axis])));

// Match the host's authored landscape camera and reserved portrait scene area.
function cameraFor(view, width, height) {
  const camera = new THREE.PerspectiveCamera(width < height ? 60 : 43, width / height, .2, 2800);
  if (width >= height) {
    camera.position.set(...view.position); camera.lookAt(...view.target);
  } else {
    const box = new THREE.Box3(new THREE.Vector3(...view.bounds[0]), new THREE.Vector3(...view.bounds[1]));
    const target = box.getCenter(new THREE.Vector3()), back = new THREE.Vector3(...view.portraitOffset).normalize();
    const spherical = new THREE.Spherical().setFromVector3(back);
    spherical.phi = THREE.MathUtils.clamp(spherical.phi, Math.PI * .13, Math.PI * .43); back.setFromSpherical(spherical);
    const right = new THREE.Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right).normalize();
    const top = Math.min(190, height * .34), bottom = height * .5;
    const horizontal = Math.max(.45, (width - 48) / width), vertical = (bottom - top) / height;
    const tangent = Math.tan(Math.PI / 6);
    let distance = 14;
    for (const point of corners(view.bounds)) {
      const offset = point.sub(target);
      distance = Math.max(distance,
        offset.dot(back) + Math.abs(offset.dot(right)) / (tangent * camera.aspect * horizontal),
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
  const vertices = [face.v1.positionScreen, face.v2.positionScreen, face.v3.positionScreen];
  const sides = vertices.map((a, i) => cross(a, vertices[(i + 1) % 3], point));
  return sides.every(value => value >= -1e-8) || sides.every(value => value <= 1e-8);
}

const cases = [
  { id: 'night-house', create: createMemoryEnvironments, views: MEMORY_VIEWS,
    x: [-3.2, 3.2, .8], z: [5.3, 13.3, .8], color: '837a68' },
  { id: 'dream-gates', create: createMemoryEnvironments, views: MEMORY_VIEWS,
    x: [-2.2, 2.2, .55], z: [-1.1, 6.1, .8], color: 'd2c5ad' },
  { id: 'taenarum', create: createBoundaryEnvironments, views: BOUNDARY_VIEWS,
    x: [-7.5, -2, .55], z: [.9, 8.6, .7], color: 'a4a18a' },
  { id: 'avernus', create: createBoundaryEnvironments, views: BOUNDARY_VIEWS,
    x: [8.5, 17.3, .8], z: [-18.2, -11.9, .7], color: 'a4a18a' },
];

for (const { id, create, views, x, z, color } of cases) {
  test(`${id}: SVG paints the physically visible paving top, never its dark underside`, () => {
    const scene = new THREE.Scene(), env = create({ parent: scene, webgl: false });
    const origin = PHASE_FOUR_REGIONS[id];
    try {
      for (const [width, height] of [[1363, 936], [390, 844]]) {
        const camera = cameraFor(views[id].action, width, height);
        const faces = new Projector().projectScene(scene, camera, true, true).elements;
        let checked = 0;
        const failures = [];
        for (let px = x[0]; px <= x[1] + 1e-6; px += x[2]) for (let pz = z[0]; pz <= z[1] + 1e-6; pz += z[2]) {
          const above = new THREE.Vector3(origin.x + px, origin.y + 8, origin.z + pz);
          const top = new THREE.Raycaster(above, new THREE.Vector3(0, -1, 0), 0, 8).intersectObject(env.staticRoot, true)[0];
          if (!top || top.object.material.color.getHexString() !== color) continue;
          const normal = top.face.normal.clone().transformDirection(top.object.matrixWorld);
          if (normal.y < .999) continue;
          const projected = top.point.clone().project(camera), pixelY = (1 - projected.y) * height / 2;
          if (Math.abs(projected.x) >= .95 || Math.abs(projected.y) >= .95 || projected.z >= 1) continue;
          if (width < height && (pixelY < 190 || pixelY > height * .5)) continue;
          const direction = top.point.clone().sub(camera.position).normalize();
          const physical = new THREE.Raycaster(camera.position, direction).intersectObject(env.root, true)[0];
          // Only sample exposed paving; bodies, columns and the cave may genuinely hide other grid points.
          if (!physical || physical.point.distanceTo(top.point) > .001) continue;
          checked++;
          const painted = faces.filter(face => covers(face, projected)).at(-1);
          // The same batched mesh contains upper and lower faces. Mesh identity
          // alone therefore cannot detect the diagonal underside overdraw. The
          // actual top colour and upward normal are the SVG lighting inputs.
          if (!painted || painted.normalModel.dot(normal) < .999 || painted.material.color.getHexString() !== color) {
            failures.push({ x: +px.toFixed(2), z: +pz.toFixed(2), normalY: painted?.normalModel.y,
              color: painted?.material.color.getHexString() });
          }
        }
        assert.ok(checked >= 12, `${id} ${width}px must exercise an exposed paving grid; checked ${checked}`);
        assert.equal(failures.length, 0,
          `${id} ${width}px: ${failures.length}/${checked} paving samples are painted incorrectly: ${JSON.stringify(failures.slice(0, 4))}`);
      }
    } finally { env.dispose(); }
  });
}

test('Taenarum: SVG paints the visible roof slope rather than a hidden prism face', () => {
  const scene = new THREE.Scene(), env = createBoundaryEnvironments({ parent: scene, webgl: false });
  const origin = PHASE_FOUR_REGIONS.taenarum;
  try {
    for (const kind of ['overview', 'action', 'detail']) for (const [width, height] of [[1280, 800], [390, 844], [320, 740]]) {
      const camera = cameraFor(BOUNDARY_VIEWS.taenarum[kind], width, height);
      const faces = new Projector().projectScene(scene, camera, true, true).elements;
      const failures = [];
      let checked = 0;
      for (let x = 11.1; x <= 22.9; x += .65) for (let z = -2.7; z <= 4.7; z += .8) {
        const above = new THREE.Vector3(origin.x + x, origin.y + 15, origin.z + z);
        const top = new THREE.Raycaster(above, new THREE.Vector3(0, -1, 0), 0, 15).intersectObject(env.staticRoot, true)[0];
        if (!top || top.point.y < origin.y + 6.8 || top.point.y > origin.y + 8.6 || top.object.material.color.getHexString() !== 'a4a18a') continue;
        const normal = top.face.normal.clone().transformDirection(top.object.matrixWorld);
        if (normal.y < .9) continue;
        const projected = top.point.clone().project(camera), pixelY = (1 - projected.y) * height / 2;
        if (Math.abs(projected.x) >= .95 || Math.abs(projected.y) >= .95 || projected.z >= 1) continue;
        if (width < height && (pixelY < Math.min(190, height * .34) || pixelY > height * .5)) continue;
        const physical = new THREE.Raycaster(camera.position, top.point.clone().sub(camera.position).normalize()).intersectObject(env.root, true)[0];
        if (!physical || physical.point.distanceTo(top.point) > .001) continue;
        checked++;
        const painted = faces.filter(face => covers(face, projected)).at(-1);
        if (!painted || painted.normalModel.dot(normal) < .999 || painted.material.color.getHexString() !== 'a4a18a') {
          failures.push({ x: +x.toFixed(2), z: +z.toFixed(2), normal: painted?.normalModel.toArray(), color: painted?.material.color.getHexString() });
        }
      }
      // The action camera frames Heracles beside the cave; its roof may lie
      // outside the reserved scene area. Overview and detail must exercise it.
      if (kind !== 'action') assert.ok(checked >= 20, `${kind} ${width}px must sample the exposed roof; checked ${checked}`);
      assert.equal(failures.length, 0, `${kind} ${width}px: ${failures.length}/${checked} roof samples painted incorrectly: ${JSON.stringify(failures.slice(0, 4))}`);
    }
  } finally { env.dispose(); }
});

test('Taenarum: the roof layer preserves the physically exposed entablature edges', () => {
  const scene = new THREE.Scene(), env = createBoundaryEnvironments({ parent: scene, webgl: false });
  const origin = PHASE_FOUR_REGIONS.taenarum, samples = [];
  for (const y of [6.30, 6.45, 6.60, 6.75]) {
    for (let x = 11.1; x <= 22.9; x += .65) for (const z of [-3.3, 5.3]) samples.push([x, y, z]);
    for (let z = -2.9; z <= 4.9; z += .65) for (const x of [10.75, 23.25]) samples.push([x, y, z]);
  }
  try {
    for (const kind of ['overview', 'action', 'detail']) for (const [width, height] of [[1280, 800], [390, 844], [320, 740]]) {
      const camera = cameraFor(BOUNDARY_VIEWS.taenarum[kind], width, height);
      const faces = new Projector().projectScene(scene, camera, true, true).elements;
      let checked = 0;
      const failures = [];
      for (const sample of samples) {
        const point = new THREE.Vector3(origin.x + sample[0], origin.y + sample[1], origin.z + sample[2]);
        const projected = point.clone().project(camera), pixelY = (1 - projected.y) * height / 2;
        if (Math.abs(projected.x) >= .95 || Math.abs(projected.y) >= .95 || projected.z >= 1) continue;
        if (width < height && (pixelY < Math.min(190, height * .34) || pixelY > height * .5)) continue;
        const physical = new THREE.Raycaster(camera.position, point.clone().sub(camera.position).normalize()).intersectObject(env.root, true)[0];
        if (!physical || physical.point.distanceTo(point) > .001 || physical.object.material.color.getHexString() !== '77796b') continue;
        checked++;
        const normal = physical.face.normal.clone().transformDirection(physical.object.matrixWorld);
        const painted = faces.filter(face => covers(face, projected)).at(-1);
        if (!painted || painted.normalModel.dot(normal) < .999 || painted.material.color.getHexString() !== '77796b') {
          failures.push({ point: sample.map(n => +n.toFixed(2)), normal: painted?.normalModel.toArray(), color: painted?.material.color.getHexString() });
        }
      }
      if (kind !== 'action') assert.ok(checked >= 8, `${kind} ${width}px must sample the exposed beam edges; checked ${checked}`);
      assert.equal(failures.length, 0, `${kind} ${width}px: ${failures.length}/${checked} beam samples painted incorrectly: ${JSON.stringify(failures.slice(0, 4))}`);
    }
  } finally { env.dispose(); }
});
