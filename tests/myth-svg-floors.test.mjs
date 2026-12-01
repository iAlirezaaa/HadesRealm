import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { createMythScenes } from '../src/myth-scenes.js';
import { createSovereignArchitecture } from '../src/underworld-architecture.js';
import { MYTH_LAYOUTS, mythShot } from '../src/myth-episodes.js';
import { fitPersephoneShot } from '../src/myth-framing.js';
import { mythHudRects } from './fixtures/myth-hud-rects.mjs';

// Reproduce the host's shot seeking, mobile subject bounds and reserved story
// area. A generic camera misses the floor triangle crossing the actual altar.
function cameraFor(myths, id, index, width, height) {
  myths.seek(id, index); myths.root.updateWorldMatrix(true, true);
  const aspect = width / height, shot = mythShot(id, index);
  const camera = new THREE.PerspectiveCamera(aspect < .85 ? 60 : 43, aspect, .2, 2800);
  if (id === 'persephone' && (index === 1 || index === 2)) {
    const fit = fitPersephoneShot({shotIndex:index,width,height,fov:camera.fov,occluders:mythHudRects(width,height)});
    camera.position.copy(fit.position); camera.lookAt(fit.target);
    camera.setViewOffset(width,height,fit.offsetX,fit.offsetY,width,height);
    camera.updateMatrixWorld(true); return camera;
  }
  const target = new THREE.Vector3(...shot.camera.target);
  const offset = new THREE.Vector3(...shot.camera.position).sub(target);
  if (aspect >= .85) {
    if (aspect < 1.35) target.y -= offset.length() * .045;
    camera.position.copy(target).add(offset); camera.lookAt(target);
  } else {
    const bounds = new THREE.Box3();
    if (id === 'persephone') bounds.set(new THREE.Vector3(86.6, 3.6, -118.1), new THREE.Vector3(94.2, 9, -109.1));
    else {
      const names = index === 0 ? ['Hades-Plouton', 'Persephone-enthroned'] : index === 1 ? ['Hades-Plouton'] : ['Persephone-enthroned'];
      for (const name of names) bounds.union(new THREE.Box3().setFromObject(myths.root.getObjectByName(name), true));
    }
    bounds.expandByScalar(.35); target.copy(bounds.getCenter(new THREE.Vector3()));
    if (id === 'persephone') offset.set(index === 1 ? -.2 : index === 2 ? -.08 : .1, .55, 1);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.phi = THREE.MathUtils.clamp(spherical.phi, Math.PI * .13, Math.PI * .43);
    const back = new THREE.Vector3().setFromSpherical(spherical).normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right).normalize();
    const top = Math.min(140, height * .175), bottom = height * .48;
    const horizontal = Math.max(.45, (width - 48) / width), vertical = (bottom - top) / height;
    const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    let distance = 14;
    for (let i = 0; i < 8; i++) {
      const point = new THREE.Vector3(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z).sub(target);
      distance = Math.max(distance,
        point.dot(back) + Math.abs(point.dot(right)) / (tangent * aspect * horizontal),
        point.dot(back) + Math.abs(point.dot(up)) / (tangent * vertical));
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
  const signs = v.map((a, i) => cross(a, v[(i + 1) % 3], point));
  return signs.every(n => n >= -1e-8) || signs.every(n => n <= 1e-8);
}
function lastFace(faces, point) {
  for (let i = faces.length - 1; i >= 0; i--) if (covers(faces[i], point)) return faces[i];
  return null;
}

function samplesFor(id) {
  const samples = [], add = (kind, point) => samples.push({ kind, point });
  if (id === 'persephone') {
    for (let x = -12; x <= 12; x += 2) for (let z = -10; z <= 10; z += 2) add('floor', [x, .32, z]);
    for (const x of [-13.1, 13.1]) for (let z = -10.8; z <= 10.8; z += 1.8) add('base', [x, .15, z]);
    for (const z of [-11.1, 11.1]) for (let x = -12; x <= 12; x += 2) add('base', [x, .15, z]);
    for (const x of [-1.2, -.6, 0, .6, 1.2]) for (const z of [.3, .9, 1.5, 2.1, 2.7]) add('altar', [x, 1.56, z]);
    for (const y of [.5, .8, 1.1, 1.3]) for (const n of [-1.2, -.6, 0, .6, 1.2]) {
      for (const x of [-1.4, 1.4]) add('altar', [x, y, 1.5 + n]);
      for (const z of [.1, 2.9]) add('altar', [n, y, z]);
    }
  } else {
    for (let x = -11.2; x <= 11.2; x += 1.6) for (let z = -6.4; z <= 8.4; z += 1.6) add('floor', [x, .44, z]);
    for (const x of [-11.9, 11.9]) for (let z = -6.6; z <= 8.6; z += 1.6) add('inlay', [x, .355, z]);
    for (const z of [-6.9, 8.9]) for (let x = -11.2; x <= 11.2; x += 1.6) add('inlay', [x, .355, z]);
    for (const x of [-12.5, 12.5]) for (let z = -7.4; z <= 9.4; z += 1.6) add('base', [x, .2, z]);
    for (const z of [-7.5, 9.5]) for (let x = -12; x <= 12; x += 2) add('base', [x, .2, z]);
    for (const center of [-6, 6]) {
      for (const side of [-1, 1]) for (const z of [-1.7, -.8, 0, .8, 1.8]) add('throne-base', [center + side * 2.04, 1.01, z]);
      for (const x of [-1.6, -.8, 0, .8, 1.6]) {
        add('throne-base', [center + x, 1.01, 1.9]);
        for (const y of [.67, .85, .98]) add('throne-base', [center + x, y, 2.1]);
      }
      for (const x of [-1.6, -.8, 0, .8, 1.6]) {
        for (const z of [-.9, -.1, .7, 1.5]) add('throne', [center + x, 3.325, z]);
        for (const y of [1.2, 1.8, 2.4, 2.9]) add('throne', [center + x, y, 1.65]);
        for (const y of [4, 5, 6, 7, 8, 9]) add('throne', [center + x, y, -1.245]);
      }
      for (let i = 0; i < 3; i++) for (const x of [-2, -1, 0, 1, 2]) for (const z of [-.4, 0, .4]) {
        add('steps', [center + x, 1.04 - i * .28, 3.1 + i * .75 + z]);
      }
    }
  }
  return samples;
}

for (const id of ['persephone', 'plouton']) test(`${id}: all three SVG shots retain the visible floor and ${id === 'persephone' ? 'altar' : 'thrones'} against the actual palace`, () => {
  const scene = new THREE.Scene(), architecture = createSovereignArchitecture({ parent: scene, webgl: false });
  const myths = createMythScenes({ parent: scene, webgl: false });
  const physicalRoots = [architecture.root, myths.root], failures = [], counts = {};
  try {
    for (let shot = 0; shot < 3; shot++) for (const [width, height] of [[1280, 800], [390, 844], [320, id === 'persephone' ? 568 : 740]]) {
      const camera = cameraFor(myths, id, shot, width, height);
      // The host paints these actors later through the vector-motion layer.
      // Raycasting still includes their geometry, so covered seat/floor points
      // are not mistaken for surfaces the user can actually see.
      myths.motionRoots.forEach(root => { root.visible = false; }); scene.updateMatrixWorld(true);
      const faces = new Projector().projectScene(scene, camera, true, true).elements;
      const checked = {}, origin = new THREE.Vector3(...MYTH_LAYOUTS[id].position);
      for (const { kind, point: local } of samplesFor(id)) {
        const point = new THREE.Vector3(...local).add(origin), projected = point.clone().project(camera);
        if (Math.abs(projected.x) > .98 || Math.abs(projected.y) > .98 || projected.z < -1 || projected.z > 1) continue;
        const pixelY = (1 - projected.y) * height / 2;
        if (width < height && (pixelY < Math.min(140, height * .175) || pixelY > height * .535)) continue;
        const ray = new THREE.Raycaster(camera.position, point.clone().sub(camera.position).normalize());
        const actual = ray.intersectObjects(physicalRoots, true)[0];
        if (!actual || actual.point.distanceTo(point) > .001) continue;
        checked[kind] = (checked[kind] || 0) + 1;
        const painted = lastFace(faces, projected);
        // Screen containment already selects the triangle. Intersect its plane
        // to retain samples exactly on a shared diagonal despite round-off.
        const hit = painted && ray.ray.intersectPlane(new THREE.Plane().setFromCoplanarPoints(painted.v1.positionWorld, painted.v2.positionWorld, painted.v3.positionWorld), new THREE.Vector3());
        const normal = actual.face.normal.clone().transformDirection(actual.object.matrixWorld);
        if (!hit || hit.distanceTo(actual.point) > .01 || painted.normalModel.dot(normal) < .999 || painted.material.color.getHex() !== actual.object.material.color.getHex()) {
          failures.push({ shot, width, kind, point: local, painted: painted?.material.color.getHexString(), normal: painted?.normalModel.toArray(), order: painted?.renderOrder, surface: hit?.clone().sub(origin).toArray() });
        }
      }
      // Raising a stage above the host court must not paint through a genuinely
      // nearer palace column. Sample the full projected floor envelope against
      // the actual retained architecture, not an isolated tableau fixture.
      const stage = myths.staticRoot.getObjectByName('stage-' + id), stageIds = new Set();
      stage.traverse(object => { if (object.isMesh) stageIds.add(object.id); });
      const [floorWidth, floorDepth] = MYTH_LAYOUTS[id].footprint;
      const envelope = new THREE.Box2();
      for (const x of [-floorWidth / 2, floorWidth / 2]) for (const y of [-.6, .5]) for (const z of [-floorDepth / 2, floorDepth / 2 + 1]) {
        const p = new THREE.Vector3(x, y, z).add(origin).project(camera);
        envelope.expandByPoint(new THREE.Vector2((p.x + 1) * width / 2, (1 - p.y) * height / 2));
      }
      for (let x = Math.max(12, envelope.min.x); x < Math.min(width - 12, envelope.max.x); x += 16) {
        for (let y = Math.max(width < height ? Math.min(140, height * .175) : 12, envelope.min.y); y < Math.min(width < height ? height * .535 : height - 12, envelope.max.y); y += 16) {
          const point = new THREE.Vector2(x / width * 2 - 1, 1 - y / height * 2), ray = new THREE.Raycaster();
          ray.setFromCamera(point, camera);
          const actual = ray.intersectObjects(physicalRoots, true)[0];
          if (!actual) continue;
          let object = actual.object;
          while (object && object !== architecture.root) object = object.parent;
          if (!object) continue;
          checked.host = (checked.host || 0) + 1;
          const painted = lastFace(faces, point);
          if (painted && stageIds.has(painted.id)) failures.push({ shot, width, kind: 'nearer-palace', pixel: [x, y], painted: painted.material.color.getHexString(), order: painted.renderOrder });
        }
      }
      assert.ok(checked.floor >= 5, `${id} shot ${shot} ${width}px must exercise visible floor; ${JSON.stringify(checked)}`);
      assert.ok(checked[id === 'persephone' ? 'altar' : 'throne'] >= 10, `${id} shot ${shot} ${width}px must exercise its altar/thrones; ${JSON.stringify(checked)}`);
      counts[`${shot}/${width}`] = checked;
    }
    assert.equal(failures.length, 0, `${id}: ${failures.length} wrong visible surfaces; ${JSON.stringify(failures.slice(0, 8))}; counts=${JSON.stringify(counts)}`);
  } finally {
    myths.dispose();
    const geometries = new Set(), materials = new Set();
    architecture.root.traverse(object => { if (object.isMesh) { geometries.add(object.geometry); materials.add(object.material); } });
    geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); architecture.root.removeFromParent();
  }
});
