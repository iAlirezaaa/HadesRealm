import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Projector } from 'three/addons/renderers/Projector.js';
import { createCosmicMythScenes } from '../src/cosmic-myth-scenes.js';
import { createMythScenes } from '../src/myth-scenes.js';
import { COSMIC_MYTH_LAYOUTS } from '../src/cosmic-myth-episodes.js';
import { fitAuthoredMythShot } from '../src/myth-framing.js';
import { worldCameraFov } from '../src/world-camera.js';
import { mythHudRects } from './fixtures/myth-hud-rects.mjs';

test('Alcestis starts and replays with an opaque Heracles while the story clock is held', () => {
  for (const webgl of [true, false]) {
    const myths = createMythScenes({ parent: new THREE.Group(), webgl });
    try {
      const hero = myths.root.getObjectByName('Alcestis-Heracles');
      const check = label => {
        assert.equal(hero.visible, true, label);
        hero.traverse(object => {
          if (object.isMesh) assert.equal(object.material.opacity, 1, `${label}: ${object.parent.name}`);
        });
      };
      check(`${webgl ? 'WebGL' : 'SVG'} first paused frame`);
      myths.update(143.5);
      assert.equal(myths.replay('alcestis-return'), true);
      assert.equal(myths.getNarrativeState('alcestis-return').time, 0);
      check('replayed frame');
      myths.update(143.5);
      check('replay stays opaque on a held caller clock');
    } finally { myths.dispose(); }
  }
});

const cross = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
function covers(face, point) {
  if (!face.v1) return false;
  const vertices = [face.v1.positionScreen, face.v2.positionScreen, face.v3.positionScreen];
  const sides = vertices.map((vertex, i) => cross(vertex, vertices[(i + 1) % 3], point));
  return sides.every(value => value >= -1e-8) || sides.every(value => value <= 1e-8);
}

test('both halves of all six Alcestis return slabs paint above their supporting floor in SVG', () => {
  const scene = new THREE.Scene(), stories = createCosmicMythScenes({ parent: scene, webgl: false });
  const projector = new Projector(), origin = new THREE.Vector3(...COSMIC_MYTH_LAYOUTS['alcestis-return'].position);
  const meshes = [], failures = [];
  scene.updateMatrixWorld(true);
  scene.traverse(object => { if (object.isMesh) meshes.push(object); });
  let probes = 0;
  try {
    for (const [width, height] of [[1280, 800], [390, 844], [320, 568]]) for (const language of ['fa', 'en']) for (const shotIndex of [0, 1, 2]) {
      const fit = fitAuthoredMythShot({ id: 'alcestis-return', shotIndex, width, height, occluders: mythHudRects(width, height, language) });
      const camera = new THREE.PerspectiveCamera(worldCameraFov(width / height), width / height, .2, 2800);
      camera.position.copy(fit.position); camera.lookAt(fit.target);
      camera.setViewOffset(width, height, fit.offsetX, fit.offsetY, width, height); camera.updateMatrixWorld(true);
      const faces = projector.projectScene(scene, camera, true, true).elements;
      for (let slab = 0; slab < 6; slab++) for (const dx of [-.45, .45]) for (const dz of [-.5, .5]) {
        // Interior points on both triangular halves avoid the shared edges of
        // adjacent slabs. The target is the actual unchanged .235 top surface.
        const point = origin.clone().add(new THREE.Vector3(-1 + slab * 1.65 + dx, .235, 3.8 + dz));
        const ray = new THREE.Raycaster(camera.position, point.clone().sub(camera.position).normalize(), .01, camera.position.distanceTo(point) + .05);
        const physical = ray.intersectObjects(meshes, false).find(hit => hit.object.material.opacity > .04);
        assert.ok(physical, 'the visible path retains a physical top surface');
        assert.ok(Math.abs(physical.point.y - point.y) < 1e-5, 'the slab top remains at the supported authored height');
        assert.equal(physical.object.material.color.getHexString(), slab % 2 ? 'd5cab3' : 'aaa998');
        const projected = point.clone().project(camera);
        let painted;
        for (let i = faces.length - 1; i >= 0; i--) if (faces[i].material.opacity > .04 && covers(faces[i], projected)) { painted = faces[i]; break; }
        probes++;
        if (painted?.material !== physical.object.material) failures.push(`${width}x${height}/${language}/camera${shotIndex}/slab${slab}/${dx},${dz}: ${painted?.material.color.getHexString()} over ${physical.object.material.color.getHexString()}`);
      }
    }
    assert.equal(probes, 432);
    assert.equal(failures.length, 0, failures.slice(0, 18).join('\n') + `\n${failures.length} of ${probes} slab surface probes overpainted`);
  } finally { stories.dispose(); }
});
